#!/usr/bin/env bash
# Builds the MySQL parser into a WebAssembly module into benchmarks/mysql/antlr4wasm/.
# The recognizers are the ones of the C++ target, so the grammar (including all actions and predicates) is
# compiled into the module and the JavaScript side only calls into it.
set -euo pipefail
cd "$(dirname "$0")"

ROOT="$(cd ../../.. && pwd)"
. "${ROOT}/scripts/cpp-runtime.env"

RUNTIME_SRC="${ROOT}/build/src/antlr4-${CPP_RUNTIME_VERSION}/runtime/Cpp/runtime/src"
CPP_TARGET="${ROOT}/target-src/mysql/antlr4-cpp"
OUTPUT="${ROOT}/benchmarks/mysql/antlr4wasm"

mkdir -p "${OUTPUT}" "${ROOT}/tmp"

# Keep emscripten's cache, its temporary files and the node it uses inside this checkout.
export EM_CACHE="${ROOT}/build/emscripten-cache"
export TMPDIR="${ROOT}/tmp"

if command -v node > /dev/null; then
    export EM_NODE_JS="$(command -v node)"
fi

em++ \
    bindings.cpp \
    "${CPP_TARGET}"/MySQLLexer.cpp \
    "${CPP_TARGET}"/MySQLParser.cpp \
    "${CPP_TARGET}"/MySQLBaseLexer.cpp \
    "${CPP_TARGET}"/MySQLBaseRecognizer.cpp \
    "${CPP_TARGET}"/MySQLRecognizerCommon.cpp \
    "${CPP_TARGET}"/ParseService.cpp \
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
    -o "${OUTPUT}/mysql-parser-wasm.js" \
    -s EXPORT_ES6=1 \
    -s MODULARIZE \
    -s WASM=1 \
    -s ALLOW_MEMORY_GROWTH=1 \
    -s STACK_SIZE=33554432 \
    -fwasm-exceptions

echo "built: benchmarks/mysql/antlr4wasm/mysql-parser-wasm.{js,wasm}"
