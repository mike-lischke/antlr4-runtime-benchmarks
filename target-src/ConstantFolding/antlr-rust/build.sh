#!/usr/bin/env bash
# Builds the pure-Rust ANTLR runtime constant folding target into benchmarks/ConstantFolding/antlr-rust/.
# Requires a Rust toolchain (cargo). Uses the published `antlr-rust-runtime` crate (see Cargo.toml).
set -euo pipefail
cd "$(dirname "$0")"

ROOT="$(cd ../../.. && pwd)"

# Keep cargo's registry cache, build tree and temp files inside the repository.
export CARGO_HOME="${ROOT}/build/cargo-home"
export CARGO_TARGET_DIR="${ROOT}/build/antlr-rust-constant-folding"
export TMPDIR="${ROOT}/tmp"

mkdir -p "${ROOT}/benchmarks/ConstantFolding/antlr-rust"

cargo build --release
cp "${CARGO_TARGET_DIR}/release/constant-folding-benchmark" \
    "${ROOT}/benchmarks/ConstantFolding/antlr-rust/constant-folding-benchmark"
echo "built: benchmarks/ConstantFolding/antlr-rust/constant-folding-benchmark"
