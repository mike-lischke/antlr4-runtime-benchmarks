# Constant folding Benchmark — pure-Rust ANTLR runtime (`antlr-rust-runtime`)

This target runs the constant folding benchmark on
[`antlr-rust-runtime`](https://github.com/ophi-dev/antlr-rust-runtime), the same
runtime as the MySQL Rust target. `Cargo.toml` and the checked-in recognizers
under `src/generated/` are **v0.12.0**; see the
[MySQL target's readme](../../mysql/antlr-rust/README.md#L1) for why 0.12.0 is
still in use and what the 0.34.0 upgrade requires.

The grammar has no semantic predicates or actions, so this target needs neither
a `build.rs` nor a hooks implementation — the generated lexer and parser are
used as they are.

## Prerequisites

A Rust toolchain with Rust 1.95 or later (edition 2024).

## Build & run

```bash
npm run build-rust              # repository root; builds into benchmarks/ConstantFolding/antlr-rust/
npm run run-rust                # runs the MySQL and the constant folding Rust benchmarks
```

Or from this folder:

```bash
./build.sh
../../../benchmarks/ConstantFolding/antlr-rust/constant-folding-benchmark
```

Cargo's registry cache, build tree and temp files stay inside the repository
(`build/cargo-home`, `build/antlr-rust-constant-folding`, `tmp/`).

## Methodology (identical to the C++/TS targets)

- Input: one line with the 64 distinct tokens `T0` … `T63` in order, then
  10 000 lines with the same tokens shuffled (Fisher-Yates, time-seeded), joined
  with single spaces — 640 064 tokens.
- Per run: time `tokenize` (re-feed the long-lived lexer and fill its token
  stream), then `errorCheck` (reset the long-lived parser and parse rule `r`
  **without** building the CST).
- 1 cold run (DFA cleared) + 5 warm runs; the warm result drops the 2 slowest of
  the 5 and averages the rest.
- Output per run: `lexing ⧸ parsing ⧸ sum` in milliseconds.

## Regenerating the recognizers (needs `antlr4-rust-gen` from the runtime)

```bash
antlr4-rust-gen --lexer  PLexer.interp --grammar P.g4 --out-dir src/generated
antlr4-rust-gen --parser P.interp     --grammar P.g4 --out-dir src/generated
```

The `.interp` files come from running the ANTLR tool on the shared
`../P.g4`; the generated `p_lexer.rs` / `p.rs` are checked in.
