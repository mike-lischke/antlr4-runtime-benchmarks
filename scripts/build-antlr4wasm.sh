#!/usr/bin/env bash
# Builds the WebAssembly modules of both families into benchmarks/<family>/antlr4wasm/.
# Requires emscripten (em++) and the C++ runtime sources in build/src; if the runtime has not been built yet, this
# builds it first (see build-cpp-runtime.sh), so the script also works on a fresh checkout.
set -euo pipefail
cd "$(dirname "$0")/.."

. ./scripts/cpp-runtime.env
RUNTIME_SRC="build/src/antlr4-${CPP_RUNTIME_VERSION}/runtime/Cpp/runtime/src"

if ! command -v em++ > /dev/null; then
    printf "em++ not found. Install emscripten first (for example: brew install emscripten).\n" >&2
    exit 1
fi

if [ ! -d "${RUNTIME_SRC}" ]; then
    echo "C++ runtime sources are missing, building them first."
    ./scripts/build-cpp-runtime.sh
fi

./target-src/mysql/antlr4wasm/build.sh
./target-src/ConstantFolding/antlr4wasm/build.sh
