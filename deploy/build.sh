#!/usr/bin/env bash
# Generate the client preview from the same Java sources that the tests run.
set -euo pipefail
cd "$(dirname "$0")/.."
mvn -B -ntp clean test
npm install --prefix e2e --no-audit --no-fund
node e2e/build-site.cjs
node e2e/site-test.cjs
mvn -B -ntp verify -Pproduction
bash deploy/nas.sh --check-jar
