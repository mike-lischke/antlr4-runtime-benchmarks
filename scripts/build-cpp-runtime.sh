#!/usr/bin/env bash
# Builds the ANTLR4 C++ runtime from the pinned upstream release.
# Download cache, CMake build tree and install prefix all stay inside the repository.
set -euo pipefail
cd "$(dirname "$0")/.."

. ./scripts/cpp-runtime.env
VERSION="${CPP_RUNTIME_VERSION}"
SHA256="${CPP_RUNTIME_SHA256}"

DOWNLOAD="build/downloads/antlr4-${VERSION}.tar.gz"
SOURCE="build/src/antlr4-${VERSION}"
BUILD_DIR="build/antlr4-cpp-runtime-cmake"
PREFIX="build/antlr4-cpp-runtime"

if [ -f "${PREFIX}/lib/libantlr4-runtime.a" ]; then
    echo "C++ runtime ${VERSION} already built: ${PREFIX}"
    exit 0
fi

mkdir -p build/downloads build/src tmp

if [ ! -f "${DOWNLOAD}" ]; then
    curl -fsSL -o "${DOWNLOAD}" "https://github.com/antlr/antlr4/archive/refs/tags/${VERSION}.tar.gz"
fi

echo "${SHA256}  ${DOWNLOAD}" | shasum -a 256 -c -

if [ ! -d "${SOURCE}" ]; then
    tar -xzf "${DOWNLOAD}" -C build/src
fi

TMPDIR="${PWD}/tmp" cmake -S "${SOURCE}/runtime/Cpp" -B "${BUILD_DIR}" \
    -DCMAKE_BUILD_TYPE=Release \
    -DANTLR_BUILD_SHARED=OFF \
    -DANTLR_BUILD_STATIC=ON \
    -DANTLR_BUILD_CPP_TESTS=OFF

TMPDIR="${PWD}/tmp" cmake --build "${BUILD_DIR}" --target antlr4_static --parallel
TMPDIR="${PWD}/tmp" cmake --install "${BUILD_DIR}" --prefix "${PREFIX}"

echo "C++ runtime ${VERSION} built in ${PREFIX}"
