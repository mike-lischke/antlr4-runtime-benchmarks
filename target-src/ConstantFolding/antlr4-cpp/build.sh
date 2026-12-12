#!/usr/bin/env bash
# Builds the constant folding C++ benchmark binary into benchmarks/ConstantFolding/antlr4-cpp/.
set -euo pipefail
cd "$(dirname "$0")"

RUNTIME="../../../build/antlr4-cpp-runtime"
OUTPUT="../../../benchmarks/ConstantFolding/antlr4-cpp"
mkdir -p "${OUTPUT}"

clang++ \
    PLexer.cpp \
    PParser.cpp \
    ParseServiceCpp.cpp \
    main.cpp \
    -O3 \
    -std=c++17 \
    -I"${RUNTIME}/include/antlr4-runtime" \
    "${RUNTIME}/lib/libantlr4-runtime.a" \
    -o "${OUTPUT}/constant-folding-benchmark"
