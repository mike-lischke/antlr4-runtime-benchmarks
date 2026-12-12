#!/usr/bin/env bash
# Runs the antlr4wasm benchmarks of both families.
# This is a measurement: run it only on request, after `npm run build-antlr4wasm`.
set -euo pipefail
cd "$(dirname "$0")/.."

for family in src/mysql src/ConstantFolding; do
    echo "=== ${family} ==="
    (cd "${family}" && npm run --silent run-antlr4wasm-benchmark)
done
