#!/usr/bin/env bash
# Runs the C++ benchmark binaries of both families.
# This is a measurement: run it only on request.
set -euo pipefail
cd "$(dirname "$0")/.."

./benchmarks/mysql/antlr4-cpp/mysql-benchmark "$PWD/src/mysql/data"
./benchmarks/ConstantFolding/antlr4-cpp/constant-folding-benchmark
