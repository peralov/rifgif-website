#!/usr/bin/env sh
set -eu

website_root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
app_root=${RIFGIF_APP_ROOT:-"$(CDPATH='' cd -- "$website_root/../rifgif" && pwd)"}
website_artifact="$website_root/dist"
app_artifact="$app_root/dist"
test -f "$website_artifact/features/index.html"
test -f "$website_artifact/about/index.html"
test -f "$app_artifact/studio/index.html"

temporary=$(mktemp -d)
container=
cleanup() {
	if [ -n "$container" ]; then
		docker rm -f "$container" >/dev/null 2>&1 || true
	fi
	rm -rf "$temporary"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

root="$temporary/rifgif"
mkdir -p "$root/website/releases" "$root/website/shared/_site" "$root/app/releases" "$root/app/shared"
cp -R "$website_artifact" "$root/website/releases/original"
cp -R "$app_artifact" "$root/app/releases/original"
cp -R "$website_artifact/_site/assets" "$root/website/shared/_site/assets"
cp -R "$app_artifact/assets" "$root/app/shared/assets"
chmod a+rx "$temporary" "$root"

switch_release() {
	product="$1"
	release="$2"
	ln -s "releases/$release" "$root/$product/next"
	node -e 'require("node:fs").renameSync(process.argv[1], process.argv[2])' \
		"$root/$product/next" "$root/$product/current"
}

switch_release website original
switch_release app original
cp -R "$root/website/releases/original" "$root/website/releases/candidate"
cp -R "$root/app/releases/original" "$root/app/releases/candidate"
printf '\n<!-- Website staging revision -->\n' >> "$root/website/releases/candidate/features/index.html"
printf '\n<!-- App staging revision -->\n' >> "$root/app/releases/candidate/studio/index.html"

cat > "$temporary/nginx.conf" <<'NGINX'
server {
    listen 80 default_server;
    include /etc/nginx/rifgif-routes.conf;
}
NGINX
container=$(docker run --rm -d -p 127.0.0.1::80 \
	-v "$root:/srv/rifgif:ro" \
	-v "$temporary/nginx.conf:/etc/nginx/conf.d/default.conf:ro" \
	-v "$website_root/deployment/routes.conf:/etc/nginx/rifgif-routes.conf:ro" \
	nginx:stable-alpine)
base="http://$(docker port "$container" 80/tcp)"
curl -fsS --retry 5 --retry-connrefused "$base/" -o /dev/null

check() {
	expected="$1"
	path="$2"
	actual=$(curl -sS -o /dev/null -w '%{http_code}' "$base$path")
	if [ "$actual" != "$expected" ]; then
		printf '%s returned %s, expected %s\n' "$path" "$actual" "$expected" >&2
		exit 1
	fi
}

entry_asset() {
	node -e '
		const html = require("node:fs").readFileSync(process.argv[1], "utf8");
		const asset = html.match(/<script[^>]*src="([^"]+\.js)"/)?.[1];
		if (!asset) process.exit(1);
		process.stdout.write(asset);
	' "$1"
}

website_chunk=$(entry_asset "$website_artifact/features/index.html")
studio_chunk=$(entry_asset "$app_artifact/studio/index.html")
viewer_chunk=$(entry_asset "$app_artifact/viewer/index.html")
for path in / /features/ /about/ /studio/ /viewer/ /LICENSE /landing/share.png /robots.txt /sitemap.xml \
	"$website_chunk" "$studio_chunk" "$viewer_chunk"; do
	check 200 "$path"
done
for path in /features /about /studio /viewer; do
	check 308 "$path"
done
for path in /unknown/ /_site/assets/missing.js /assets/missing.js /_site/media/missing.webp; do
	check 404 "$path"
done
for chunk in "$website_chunk" "$studio_chunk"; do
	case "$(curl -fsSI "$base$chunk")" in
		*"max-age=31536000, immutable"*) ;;
		*) printf 'Immutable cache header missing for %s\n' "$chunk" >&2; exit 1 ;;
	esac
done

check_release() {
	curl -fsS "$base$1" -o "$temporary/response"
	cmp "$temporary/response" "$root/$2"
}

switch_release website candidate
check_release /features/ website/releases/candidate/features/index.html
check_release /studio/ app/releases/original/studio/index.html
switch_release website original
check_release /features/ website/releases/original/features/index.html
check_release /studio/ app/releases/original/studio/index.html

switch_release app candidate
check_release /studio/ app/releases/candidate/studio/index.html
check_release /features/ website/releases/original/features/index.html
switch_release app original
check_release /studio/ app/releases/original/studio/index.html
check_release /features/ website/releases/original/features/index.html

mv "$root/website" "$root/website-offline"
check 404 /features/
check 404 /about/
check 404 "$website_chunk"
check 200 /studio/
check 200 /viewer/
check 200 "$studio_chunk"
mv "$root/website-offline" "$root/website"

mv "$root/app" "$root/app-offline"
check 404 /studio/
check 404 /viewer/
check 404 "$studio_chunk"
check 200 /
check 200 /features/
check 200 /about/
check 200 "$website_chunk"

printf 'Independent website and application staging checks passed.\n'
