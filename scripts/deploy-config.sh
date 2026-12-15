# Shared configuration for the local deployment commands.
deploy_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)

load_deploy_config() {
  local config
  config=$(node --input-type=module - "$deploy_root/.env" <<'NODE'
import { readFileSync } from "node:fs";
import { isIPv4 } from "node:net";
import { parseEnv } from "node:util";

let file = {};
try {
  file = parseEnv(readFileSync(process.argv[2], "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") {
    console.error("Could not read the deployment settings in .env.");
    process.exit(1);
  }
}

const ip = process.env.RIFGIF_DEPLOY_IP ?? file.RIFGIF_DEPLOY_IP;
const domain = (process.env.RIFGIF_DEPLOY_DOMAIN ?? file.RIFGIF_DEPLOY_DOMAIN) || "rifgif.com";
if (!isIPv4(ip ?? "")) {
  console.error("Set RIFGIF_DEPLOY_IP to the server's IPv4 address in .env or the environment.");
  process.exit(1);
}
if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(domain)) {
  console.error("RIFGIF_DEPLOY_DOMAIN must be a hostname.");
  process.exit(1);
}
console.log(ip + " " + domain);
NODE
  ) || return 1
  IFS=' ' read -r deploy_ip deploy_domain <<< "$config"
  host="root@$deploy_ip"
  ssh_options=(-o StrictHostKeyChecking=yes -o ConnectTimeout=10)
  rsync_ssh="ssh ${ssh_options[*]}"
}

deploy_shell_command() {
  local arg separator=""
  for arg in "$@"; do
    printf "%s'%s'" "$separator" "${arg//\'/\'\\\'\'}"
    separator=' '
  done
}
