#!/usr/bin/env bash
# Builds every measured target once: the transpiled npm runtimes, C++, WebAssembly and Rust.
#
# Run this after changing a target or the runtime versions. A complete measurement is:
#
#     npm ci && npm run build-all && npm run run-all
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build-npm-runtimes
npm run build-cpp
npm run build-antlr4wasm
npm run build-rust

printf "\nAll targets built.\n"
