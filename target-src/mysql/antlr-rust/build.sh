#!/usr/bin/env bash
# Builds the pure-Rust ANTLR runtime MySQL benchmark target into benchmarks/mysql/antlr-rust/.
# Requires a Rust toolchain (cargo). Uses the published `antlr-rust-runtime` crate (see Cargo.toml).
set -euo pipefail
cd "$(dirname "$0")"

ROOT="$(cd ../../.. && pwd)"

# Keep cargo's registry cache, build tree and temp files inside the repository.
export CARGO_HOME="${ROOT}/build/cargo-home"
export CARGO_TARGET_DIR="${ROOT}/build/antlr-rust"
export TMPDIR="${ROOT}/tmp"

mkdir -p "${ROOT}/benchmarks/mysql/antlr-rust"

cargo build --release
cp "${CARGO_TARGET_DIR}/release/mysql-benchmark" "${ROOT}/benchmarks/mysql/antlr-rust/mysql-benchmark"
echo "built: benchmarks/mysql/antlr-rust/mysql-benchmark"
