#!/usr/bin/env bash
# Builds a debug WebAssembly runtime bundle from the shared C++ runtime source.
set -euo pipefail
cd "$(dirname "$0")"

. ../../../scripts/cpp-runtime.env
RUNTIME_SRC="../../../build/src/antlr4-${CPP_RUNTIME_VERSION}/runtime/Cpp/runtime/src"

em++ \
    wasm/antlr4-runtime-wrapper.cpp \
    "${RUNTIME_SRC}"/*.cpp\
    "${RUNTIME_SRC}"/atn/*.cpp\
    "${RUNTIME_SRC}"/dfa/*.cpp\
    "${RUNTIME_SRC}"/internal/*.cpp\
    "${RUNTIME_SRC}"/misc/*.cpp\
    "${RUNTIME_SRC}"/support/*.cpp\
    "${RUNTIME_SRC}"/tree/*.cpp\
    "${RUNTIME_SRC}"/tree/pattern/*.cpp\
    "${RUNTIME_SRC}"/tree/xpath/*.cpp\
    -O0\
    -std=c++17 -lembind -I"${RUNTIME_SRC}" \
    -o wasm/antlr4-runtime-wasm.js\
    -s EXPORT_ES6=1\
    -s WASM=1\
    -s ALLOW_MEMORY_GROWTH=1\
    -s ASSERTIONS=2\
    -fwasm-exceptions\
    -g

# -- memoryProfiler
# -s TOTAL_MEMORY=1024MB
# -s BUILD_AS_WORKER=1
# --embind-emit-tsd wasm/test.d.ts\
# -fsanitize=undefined\
# -fsanitize=address\
# -s ASSERTIONS=2\
# -s ERROR_ON_WASM_CHANGES_AFTER_LINK=1\
# -s STACK_SIZE=1000000\
