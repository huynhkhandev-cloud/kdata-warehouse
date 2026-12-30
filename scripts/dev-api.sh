#!/usr/bin/env bash
# Local backend: starts the Compose database, applies migrations, then serves the API.
# Usage: scripts/dev-api.sh [serve|work|migrate]   (default: serve)
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.blood/bin:$PATH"
export KDATA_DATABASE_URL="${KDATA_DATABASE_URL:-postgres://postgres:kdata_local_only@127.0.0.1:54330/kdata_ops}"
export KDATA_HTTP_PORT="${KDATA_HTTP_PORT:-8080}"

# A stable local key so credentials sealed in one run can be opened in the next.
key_file="$root/.local/master.key"
if [ -z "${KDATA_MASTER_KEY:-}" ]; then
  mkdir -p "$root/.local"
  [ -f "$key_file" ] || openssl rand -hex 32 > "$key_file"
  KDATA_MASTER_KEY="$(cat "$key_file")"
  export KDATA_MASTER_KEY
fi

docker compose -f "$root/docker-compose.yml" up -d --wait db
cd "$root/api/cmd/kdata"
blood run -- migrate
exec blood run -- "${1:-serve}"
