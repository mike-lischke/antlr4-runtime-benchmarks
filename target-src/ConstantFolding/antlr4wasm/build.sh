#!/usr/bin/env bash
# Builds the constant folding parser into a WebAssembly module into benchmarks/ConstantFolding/antlr4wasm/.
# The recognizers are the ones of the C++ target, so the grammar is compiled into the module and the
# JavaScript side only calls into it.
set -euo pipefail
cd "$(dirname "$0")"

ROOT="$(cd ../../.. && pwd)"
. "${ROOT}/scripts/cpp-runtime.env"

RUNTIME_SRC="${ROOT}/build/src/antlr4-${CPP_RUNTIME_VERSION}/runtime/Cpp/runtime/src"
CPP_TARGET="${ROOT}/target-src/ConstantFolding/antlr4-cpp"
OUTPUT="${ROOT}/benchmarks/ConstantFolding/antlr4wasm"

mkdir -p "${OUTPUT}" "${ROOT}/tmp"

# Keep emscripten's cache, its temporary files and the node it uses inside this checkout.
export EM_CACHE="${ROOT}/build/emscripten-cache"
export TMPDIR="${ROOT}/tmp"

if command -v node > /dev/null; then
    export EM_NODE_JS="$(command -v node)"
fi

em++ \
    bindings.cpp \
    "${CPP_TARGET}"/PLexer.cpp \
    "${CPP_TARGET}"/PParser.cpp \
    "${CPP_TARGET}"/ParseServiceCpp.cpp \
    "${RUNTIME_SRC}"/*.cpp \
    "${RUNTIME_SRC}"/atn/*.cpp \
    "${RUNTIME_SRC}"/dfa/*.cpp \
    "${RUNTIME_SRC}"/internal/*.cpp \
    "${RUNTIME_SRC}"/misc/*.cpp \
    "${RUNTIME_SRC}"/support/*.cpp \
    "${RUNTIME_SRC}"/tree/*.cpp \
    "${RUNTIME_SRC}"/tree/pattern/*.cpp \
    "${RUNTIME_SRC}"/tree/xpath/*.cpp \
    -O3 \
    -std=c++17 \
    -lembind \
    -I"${CPP_TARGET}" \
    -I"${RUNTIME_SRC}" \
    -o "${OUTPUT}/constant-folding-wasm.js" \
    -s EXPORT_ES6=1 \
    -s MODULARIZE \
    -s WASM=1 \
    -s ALLOW_MEMORY_GROWTH=1 \
    -s STACK_SIZE=33554432 \
    -fwasm-exceptions

echo "built: benchmarks/ConstantFolding/antlr4wasm/constant-folding-wasm.{js,wasm}"

