#!/usr/bin/env bash
# Builds the MySQL C++ benchmark binary into benchmarks/mysql/antlr4-cpp/.
set -euo pipefail
cd "$(dirname "$0")"

RUNTIME="../../../build/antlr4-cpp-runtime"
OUTPUT="../../../benchmarks/mysql/antlr4-cpp"
mkdir -p "${OUTPUT}"

clang++ \
    MySQLBaseLexer.cpp \
    MySQLBaseRecognizer.cpp \
    MySQLLexer.cpp \
    MySQLParser.cpp \
    MySQLRecognizerCommon.cpp \
    ParseService.cpp \
    main.cpp \
    -O3 \
    -std=c++17 \
    -I"${RUNTIME}/include/antlr4-runtime" \
    "${RUNTIME}/lib/libantlr4-runtime.a" \
    -o "${OUTPUT}/mysql-benchmark"
