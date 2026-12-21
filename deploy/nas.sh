#!/usr/bin/env bash
# Deploy one verified production JAR. Requires the NAS SSH alias and Compose v2.
set -euo pipefail
cd "$(dirname "$0")/.."
jar=target/leaflet4vaadin-demo.jar
remote=${NAS_SSH:-nas}
root=/volume2/docker/leaflet4vaadin
url=https://leaflet4vaadin.gaborkokeny.com
case "${1:-}" in
    ""|--check-jar|--check-public) ;;
    *) echo "Usage: $0 [--check-jar|--check-public]" >&2; exit 2 ;;
esac
if [[ ${1:-} == --check-public ]]; then
    test "$(curl --max-time 12 -fsS "$url/healthz")" = leaflet4vaadin-ok
    curl -fsS --max-time 15 "$url/" | grep 'data-product="leaflet4vaadin"' >/dev/null
    echo "Verified $url"
    exit
fi
[[ -s $jar ]]
# A development JAR must never be copied to the NAS.
unzip -Z1 "$jar" > target/archive-files.txt
grep -Eq 'META-INF/VAADIN/(webapp/)?VAADIN/build/.*\.js$|META-INF/VAADIN/build/.*\.js$' target/archive-files.txt || {
    echo 'Missing Vaadin production bundle. Build with bash deploy/build.sh.' >&2; exit 1;
}
grep -Fxq 'BOOT-INF/classes/marketing/index.html' target/archive-files.txt
grep -Fxq 'BOOT-INF/lib/leaflet4vaadin-1.0.0.jar' target/archive-files.txt
if [[ ${1:-} == --check-jar ]]; then exit 0; fi
docker compose -f deploy/compose.yaml config --quiet
digest=$(shasum -a 256 "$jar" | cut -d' ' -f1)
release="$(date -u +%Y%m%dT%H%M%SZ)-${digest:0:12}"
opts=(-o BatchMode=yes -o ConnectTimeout=8)
ssh "${opts[@]}" "$remote" "set -eu; export PATH=/usr/local/bin:\$PATH; docker compose version; mkdir -p '$root/releases'; mkdir '$root/releases/$release'"
scp "${opts[@]}" "$jar" "$remote:$root/releases/$release/app.jar"
scp "${opts[@]}" deploy/compose.yaml "$remote:$root/releases/$release/compose.yaml"
ssh "${opts[@]}" "$remote" "sh -s -- '$root' '$release' '$digest'" <<'REMOTE'
set -eu
export PATH=/usr/local/bin:$PATH
cd "$1"
mkdir .deploy-lock || { echo 'Another deployment is in progress.' >&2; exit 1; }
trap 'rmdir .deploy-lock' EXIT
next="releases/$2"
test "$(sha256sum "$next/app.jar" | cut -d' ' -f1)" = "$3"
chmod 644 "$next/app.jar"
previous=$(readlink current || true)
if [ -z "$previous" ] && [ -n "$(docker ps -aq --filter label=com.docker.compose.project=leaflet4vaadin)" ]; then
    echo 'Refusing to replace an unmanaged installation.' >&2
    exit 1
fi
start() {
    docker compose -p leaflet4vaadin -f "$1/compose.yaml" up --detach --wait --wait-timeout 160
}
docker compose -p leaflet4vaadin -f "$next/compose.yaml" config --quiet
if start "$next" && [ "$(curl -fsS --max-time 8 http://127.0.0.1:8917/healthz)" = leaflet4vaadin-ok ] &&
   curl -fsS --max-time 12 http://127.0.0.1:8917/ | grep 'data-product="leaflet4vaadin"' >/dev/null; then
    ln -sfn "$next" current
    echo "Healthy origin: $2"
else
    echo 'Origin failed validation.' >&2
    if [ -n "$previous" ]; then start "$previous"; else docker compose -p leaflet4vaadin -f "$next/compose.yaml" down; fi
    exit 1
fi
REMOTE
bash deploy/nas.sh --check-public
