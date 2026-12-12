---
name: run-benchmarks
description: >-
  Use when: the user asks to run benchmarks, measure a runtime, update the result tables, or
  reproduce a measurement. Covers preparation, environment capture, single-target smoke runs,
  the full run, and sanity checks of the generated tables.
---

# Run Benchmarks

A benchmark run is an experiment, not a build step. It takes minutes, overwrites the result table
in `readme.md`, and its numbers are only meaningful together with their environment.

## 1. Get explicit permission

Ask before running anything. `AGENTS.md` forbids starting a benchmark without the user's request.

## 2. Capture the environment

Record, and later report, all of:

- Machine/CPU and RAM, operating system and version.
- `node --version` (V8 version is what matters for the TypeScript targets).
- Runtime versions: root `package.json` (`antlr4`, `antlr4ng`, `antlr4ts`), `Cargo.toml` for the
  Rust target, C++ runtime version for the compiled targets, WASM build state.
- Git commit and whether the working tree is clean.
- Date of the run.

Never combine numbers from different environments in one table.

## 3. Prepare the target

Working directory `src/mysql` or `src/ConstantFolding`.

- TypeScript targets need no build.
- C++: `npm run build-cpp` (needs `clang++`, `cmake` and builds the runtime into `build/`).
- WASM: `npm run build-antlr4wasm` in the repository root (needs `em++` and the runtime sources in `build/src/`).
  The module compiles the C++ recognizers, so it has to be rebuilt after a change to the grammar or the C++ target.
- Rust: `cd target-src/mysql/antlr-rust && ./build.sh`.
- Only regenerate recognizers (`npm run generate-benchmark-parsers`) when the grammar or the
  target-specific generated code changed — that needs Java and the ANTLR CLIs.

## 4. Smoke-test one target

Run a single target first, for example:

```bash
cd src/mysql
npm run run-antlr4ng-benchmark
```

Check that:

- the block starts with `begin benchmark: <name>` and ends with `end benchmark: <name>`,
- every fixture appears once per pass, with exactly two numbers,
- no parse error is thrown (a failing statement aborts the run),
- the numbers are in a plausible range compared with the existing table (same order of magnitude).

## 5. Run the full suite

From the family folder:

```bash
npm run run-all-benchmarks
```

This captures each target's output, computes cold and warm results, and rewrites `readme.md` from
`readme-template.md`. The WASM target may crash Node.js; when it does, the table update is
incomplete and must not be committed.

The Rust target is not part of this run; execute its binary separately if requested.

## 6. Sanity-check the table

- Cold and warm tables are sorted by total time, fastest first.
- Every expected file appears in every target row (otherwise the collector printed
  `Missing result for …`).
- No `NaN`, no empty cells, no numbers carried over from a previous run.
- The runtime version list and machine note in the template still match the environment.
- The diff touches only `readme.md` (and, if intended, `readme-template.md`).

## 7. Report

Summarize the environment, which targets ran, which were skipped and why (for example no
emscripten or no Rust toolchain), and whether any target aborted. Do not commit unless the user asks.
