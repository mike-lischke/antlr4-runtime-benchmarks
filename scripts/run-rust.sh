#!/usr/bin/env bash
# Runs the Rust benchmark binaries of both families.
# This is a measurement: run it only on request.
set -euo pipefail
cd "$(dirname "$0")/.."

./benchmarks/mysql/antlr-rust/mysql-benchmark "$PWD/src/mysql/data"
./benchmarks/ConstantFolding/antlr-rust/constant-folding-benchmark
