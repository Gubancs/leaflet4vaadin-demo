#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash deploy/nas.sh --check-jar
port=${PORT:-8080}
java -jar target/leaflet4vaadin-demo.jar --server.port="$port" >target/server.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
export DEMO_URL="http://127.0.0.1:$port"
for i in {1..90}; do
  kill -0 "$pid" || { tail -n 60 target/server.log; exit 1; }
  if [[ "$(curl -fsS --max-time 2 "$DEMO_URL/healthz" 2>/dev/null || true)" = leaflet4vaadin-ok ]]; then
    node e2e/live.cjs
    exit
  fi
  sleep 2
done
tail -n 60 target/server.log
exit 1
