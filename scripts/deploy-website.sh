#!/usr/bin/env bash
set -euo pipefail

skip_media=1
for option in "$@"; do
  case "$option" in
    --with-media) skip_media=0 ;;
    -h|--help)
      echo "Usage: $0 [--with-media]"
      echo "  Read deployment settings from the website checkout's .env."
      echo "  By default, reuse the active release's /_site/media/ files."
      echo "  --with-media  Upload media files with this release."
      exit 0
      ;;
    *)
      echo "Unknown option: $option. Run $0 --help for usage." >&2
      exit 2
      ;;
  esac
done

source "$(dirname "${BASH_SOURCE[0]}")/deploy-config.sh"
load_deploy_config
cd "$deploy_root"

build_dir=$(mktemp -d "${TMPDIR:-/tmp}/rifgif-website.XXXXXX")
trap 'rm -rf "$build_dir"' EXIT
release="$(git rev-parse --short HEAD)-$(date -u +%Y%m%dT%H%M%SZ)"
release_root=/srv/rifgif/website
remote_dir="$release_root/releases/$release"

echo "Building the website"
VITE_WEBSITE_STUDIO_URL=/studio/ \
  npm run build -- --configLoader runner --outDir "$build_dir"
test -s "$build_dir/index.html"
test -s "$build_dir/features/index.html"
test -s "$build_dir/about/index.html"

upload_options=(-rlt --progress -e "$rsync_ssh")
if (( skip_media )); then
  echo "Reusing website media from the active release"
  (cd "$build_dir" && find _site/media -type f -print0) > "$build_dir/_site/.media-files"
  upload_options+=(--exclude='/_site/media/')
fi

echo "Uploading the website to $host"
ssh -n "${ssh_options[@]}" "$host" \
  "$(deploy_shell_command install -d -m 755 "$release_root/releases") && $(deploy_shell_command mkdir -m 755 "$remote_dir")"
rsync "${upload_options[@]}" "$build_dir/" "$host:$remote_dir/"

ssh "${ssh_options[@]}" "$host" "$(deploy_shell_command bash -s -- \
  "$release" "$skip_media" "$release_root" "$deploy_domain" "$deploy_ip")" <<'REMOTE'
set -euo pipefail

release=$1
skip_media=$2
site=$3
domain=$4
verify_ip=$5
target="$site/releases/$release"
link="$site/.current-$release"
scratch=$(mktemp -d)
previous=
switched=0

cleanup() {
  local result=$?
  trap - EXIT
  if (( result != 0 && switched )); then
    if ln -sfn "$previous" "$link" && mv -Tf "$link" "$site/current"; then
      echo "Restored the previous website release." >&2
    else
      echo "Website rollback failed. Restore $site/current to $previous." >&2
    fi
  fi
  rm -f "$link"
  rm -rf "$scratch"
  exit "$result"
}
trap cleanup EXIT

exec 9>"$site/.deploy.lock"
flock -n 9 || { echo "Another website deployment is active." >&2; exit 1; }
if [[ ! -L "$site/current" || ! -s "$site/current/index.html" ]]; then
  echo "An existing website release is required at $site/current." >&2
  exit 1
fi
previous=$(readlink "$site/current")

if (( skip_media )); then
  while IFS= read -r -d '' media_file; do
    if [[ ! -f "$site/current/$media_file" ]]; then
      echo "Missing deployed media: $media_file. Deploy again with npm run deploy:website:with-media." >&2
      exit 1
    fi
  done < "$target/_site/.media-files"
  cp -a --reflink=auto "$site/current/_site/media" "$target/_site/"
  rm "$target/_site/.media-files"
fi

get() {
  curl --noproxy '*' --resolve "$domain:443:$verify_ip" \
    --fail --silent --show-error --max-time 20 "https://$domain$1"
}

get / > "$scratch/page"
cmp "$scratch/page" "$site/current/index.html"
install -d -m 755 "$site/shared/_site/assets"
rsync -rt --ignore-existing "$target/_site/assets/" "$site/shared/_site/assets/"
chmod -R a+rX "$target" "$site/shared"

ln -s "releases/$release" "$link"
mv -Tf "$link" "$site/current"
switched=1

for route in / /features/ /about/; do
  get "$route" > "$scratch/page"
  cmp "$scratch/page" "$target${route}index.html"
done
for path in /robots.txt /sitemap.xml /landing/share.png; do
  get "$path" > "$scratch/file"
  cmp "$scratch/file" "$target$path"
done

grep -Eo '/_site/assets/[a-zA-Z0-9_.-]+\.(js|css)' \
  "$target/index.html" "$target/features/index.html" "$target/about/index.html" |
  sed 's|^.*:/_site/assets/|/_site/assets/|' | sort -u > "$scratch/assets"
while IFS= read -r asset; do
  get "$asset" > "$scratch/chunk"
  cmp "$scratch/chunk" "$target$asset"
done < "$scratch/assets"

echo "Deployed website: $release"
echo "Previous website release: $previous"
REMOTE
