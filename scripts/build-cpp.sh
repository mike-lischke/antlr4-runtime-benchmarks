#!/usr/bin/env bash
# Builds the C++ benchmark binaries of both families.
# The runtime itself is built by build-cpp-runtime.sh.
set -euo pipefail
cd "$(dirname "$0")/.."

./scripts/build-cpp-runtime.sh
./target-src/mysql/antlr4-cpp/build.sh
./target-src/ConstantFolding/antlr4-cpp/build.sh
