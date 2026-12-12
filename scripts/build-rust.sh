#!/usr/bin/env bash
# Builds the Rust benchmark binaries of both families.
set -euo pipefail
cd "$(dirname "$0")/.."

./target-src/mysql/antlr-rust/build.sh
./target-src/ConstantFolding/antlr-rust/build.sh
