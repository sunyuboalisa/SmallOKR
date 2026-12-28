#!/bin/bash
# Local desktop integration only. Run from a terminal and stop with Ctrl-C.
set -eu
cd "$(dirname "$0")"
server=$PWD
cloud="$server/../../alisa-cloud"
account="$cloud/alisa-user/.env"
business="$server/targetservice/.env"
read_setting() { sed -n "s/^$1=//p" "$2"; }
export SERVER_ADDRESS=127.0.0.1 SPRING_CLOUD_NACOS_DISCOVERY_ENABLED=false
export SPRING_CLOUD_DISCOVERY_ENABLED=false SMALLOKR_TENANCY_ENABLED=true
export OAUTH_ALLOW_LOOPBACK=true OAUTH_ISSUER=http://localhost:8080
export OAUTH_AUTHORIZATION_URI=http://127.0.0.1:8084/api/v1/authorization/check
JWT_SECRET=$(read_setting JWT_SECRET "$business")
export JWT_SECRET
: "${JWT_SECRET:?Missing local JWT_SECRET}"
# Use dedicated account settings first. Shared credentials require an explicit opt-in.
for key in MYSQL_USERNAME MYSQL_PASSWORD; do
  value=$(read_setting "$key" "$account")
  if [[ -z "$value" && "${USE_SHARED_LOCAL_MYSQL:-0}" == 1 ]]; then
    [[ $(read_setting MYSQL_URL "$account" | cut -d/ -f3) == $(read_setting MYSQL_URL "$business" | cut -d/ -f3) ]] || exit 1
    value=$(read_setting "$key" "$business")
  fi
  [[ -n "$value" ]] || { echo "Missing alisa-user $key" >&2; exit 1; }
  printf -v "account_$key" '%s' "$value"
done
pids=()
stop_services() {
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
}
trap stop_services EXIT
trap 'exit 130' INT TERM
cd "$cloud"
java -jar packages/alisa-gateway-*.jar --server.port=8080 \
  "--spring.config.additional-location=file:$server/routes-loopback.yml" &
pids+=($!)
MYSQL_USERNAME="$account_MYSQL_USERNAME" MYSQL_PASSWORD="$account_MYSQL_PASSWORD" \
  TENANCY_ENABLED=true AUTHORIZATION_ENABLED=true OAUTH_ENABLED=true \
  java -jar packages/alisa-user-*.jar \
  --spring.config.additional-location=file:./examples/multitenant-smallokr.yml \
  --alisa.authorization.applications.smallokr=tenant &
pids+=($!)
cd "$server"
for service in targetservice todoservice traceservice; do
  java -jar target/package/"$service"-*.jar &
  pids+=($!)
done
while sleep 3; do
  for pid in "${pids[@]}"; do kill -0 "$pid" || exit 1; done
done
