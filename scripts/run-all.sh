#!/usr/bin/env bash
# Measures every runtime in both families and refreshes benchmark-results.json, the family readmes and the charts.
#
# This only measures. Build the targets first (npm run build-all), otherwise the runners execute stale code.
set -euo pipefail
cd "$(dirname "$0")/.."

mkdir -p build

# The family runners cover C++, the npm runtimes and WebAssembly and write the cold and warm tables into the family
# readmes.
(cd src/mysql && npm run run-all-benchmarks)
(cd src/ConstantFolding && npm run run-all-benchmarks)

# The Rust target has no family runner, so its output is captured for collect-results.
./scripts/run-rust.sh > build/rust-benchmark.txt

npm run collect-results
npm run render-summary

printf "\nAll benchmarks measured. Review the environment block in benchmark-results.json if the machine, OS, date or\n"
printf "commit changed, and re-run npm run render-summary afterwards.\n"
