#!/usr/bin/env bash
# Builds the WebAssembly modules of both families into benchmarks/<family>/antlr4wasm/.
# Requires emscripten (em++) and the C++ runtime sources in build/src (see build-cpp-runtime.sh).
set -euo pipefail
cd "$(dirname "$0")/.."

./target-src/mysql/antlr4wasm/build.sh
./target-src/ConstantFolding/antlr4wasm/build.sh
