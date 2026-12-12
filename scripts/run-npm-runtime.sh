#!/usr/bin/env bash
# Runs the benchmark of one TypeScript runtime in every family that has such a target.
set -euo pipefail
cd "$(dirname "$0")/.."

RUNTIME="${1:?usage: run-npm-runtime.sh <runtime>}"
BENCHMARK="run-${RUNTIME}-benchmark"

for family in src/mysql src/ConstantFolding; do
    if node --input-type=commonjs -e "process.exit(require('./${family}/package.json').scripts['${BENCHMARK}'] ? 0 : 1)"; then
        echo "=== ${family} ==="
        (cd "${family}" && npm run --silent "${BENCHMARK}")
    fi
done
