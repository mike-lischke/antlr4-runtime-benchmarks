---
description: Project-wide coding guidelines and conventions for the ANTLR4 runtime benchmarks repository (TypeScript, C++, Rust, WebAssembly, ANTLR tooling). Load these instructions whenever a new session starts, and follow them consistently. Do not make changes to these instructions without explicit approval from the user.
---

# ANTLR4 Runtime Benchmarks — Project Instructions

This repository measures the parse performance of different ANTLR4 runtimes against the same grammar and the same input
files. Every `target-src/<benchmark>/<runtime>/` folder is a self-contained mini project with its own runner, so the
numbers are comparable across runtimes but the code is not shared between targets.

The rules every AI model has to follow are in [`AGENTS.md`](../AGENTS.md). The most important ones are repeated here.

## Machine Rules — Highest Priority

The user has lifted the no-build restriction: the terminal is the normal place for building this repository. Every build
action stays inside the repository subtree: build directories, caches, downloaded archives and temporary files live in
the repository (for example `build/` and `tmp/`) and are listed in `.gitignore`; tools that insist on the system temp
directory or a user cache are redirected per invocation (`TMPDIR=$PWD/tmp`, `XDG_CACHE_HOME=$PWD/tmp/cache`). Nothing
outside the repository is modified without asking the user first — that covers environment variables, dotfiles,
toolchain-changing installs (`cargo install`, `rustup`, global npm packages), `sudo` and the system temp directory. File
actions inside the repository are always allowed. `curl` is always allowed for downloading runtime and parser sources
and tool packages into the repository. Repository tooling is Node.js/TypeScript (`npm run check`, `npm run lint`, `tsc`,
`eslint`) — no python, perl, sed or awk for logic or file editing. File contents are read and changed with the editor
tools (`view`, `edit`, `create`): create with `create`, change with `edit`, and perform a full rewrite by replacing the
previous content instead of deleting and recreating the file. Never delete, move or recreate files or folders with shell
commands (`rm`, `mv`, redirection, heredocs): the IDE cannot follow that, so its diagnostics go stale. `git mv` is the
exception for restructuring. Files that really have to be removed need the user's explicit instruction. A genuinely new
directory may be created with `mkdir` before its first file. Shell commands run builds, generators, downloads and the
project's tooling.

---

## Architecture

### Two benchmark families

| Family | Folder | Fixtures | Targets |
|--------|--------|----------|---------|
| MySQL parser | `src/mysql/` | `src/mysql/data/` (`statements.txt`, `bitrix_queries_cut.sql`, `sakila-db/sakila-data.sql`) | `antlr4` (JS), `antlr4ng`, `antlr4ts`, `antlr4-cpp`, `antlr4wasm`, `antlr-rust` |
| Constant folding | `src/ConstantFolding/` | generated input inside the runner (64 tokens, 10 000 lines) | `antlr4`, `antlr4ng`, `antlr4ts`, `antlr4-cpp` |

A benchmark folder is an independent subproject:

| Path | Purpose |
|------|---------|
| `package.json` | Only npm scripts (no dependencies); the runtimes come from the root `node_modules` |
| `run-all-benchmarks.ts` | Runs every target, parses the output, computes cold/warm averages, rewrites `readme.md` from `readme-template.md` |
| `readme-template.md` | Human-readable methodology plus the placeholders `⫸cold table⫷` and `⫸warm table⫷` |
| `readme.md` | **Generated** by `run-all-benchmarks.ts`; prose comes from the template, the result tables are never hand-edited |
| `generate.sh` | Generates the recognizers for all targets from the `.g4` files into `target-src/` |
| `data/` | Fixtures (MySQL only) |

The target sources live outside the family folder:

| Path | Purpose |
|------|---------|
| `target-src/<family>/<runtime>/` | One target: runner, parse service, error listener, target-specific base classes, `.g4` files, generated recognizers, build script |
| `target-src/<family>/misc/` | Per-family copy of `IParseService`/`IParserErrorInfo` and the TypeScript runner (`typescript-runner.ts`). Deliberately duplicated between the families, not shared |

Build output never goes into `src/` or `target-src/`:

| Path | Purpose |
|------|---------|
| `build/` | Download cache (`downloads/`), unpacked runtime sources (`src/`), CMake build trees and the installed runtime libraries (gitignored) |
| `benchmarks/<family>/<runtime>/` | The built benchmark binaries (gitignored) |
| `tmp/` | Temp directory for build tools, redirected per invocation via `TMPDIR` (gitignored) |
| `scripts/` | Repository-level build scripts behind the root npm scripts |

### Shared support code

`src/support/misc.ts` is the only code shared by both families: the result types (`TargetResults`, `IResultEntry`,
`IResultLine`), the `targetMap` used by both `run-all-benchmarks.ts` files, and the console spinner. Import it as
`../support/misc` (no file extension).

### Target anatomy

Every TypeScript target consists of:

- `run-benchmark.ts` — imports the `ParseService`, calls `runBenchmark("<target title>", parseService, 6)`; the WASM
  target calls `parseService.cleanup()` afterwards to release the C++ service inside the module.
- `ParseService.ts` — implements the family's `IParseService`. One long-lived lexer and parser are created in the
  constructor; for MySQL, `tokenize(text, serverVersion, sqlMode)` swaps the input and fills the token stream (the
  constant folding family's service takes only the text); `errorCheck()` resets and parses those tokens with
  `BailErrorStrategy`, SLL prediction and `buildParseTrees = false`; `clearDFA()` clears the lexer and parser
  interpreter DFA.
- `SimpleErrorListener.ts` — one copied per runtime because the listener base class comes from a different package.
- Generated `*Lexer.ts`/`*Parser.ts` and, for MySQL, target-specific ports of `MySQLBaseLexer`,
  `MySQLBaseRecognizer` and `MySQLRecognizerCommon` (the grammar uses 246 semantic predicates and 41 lexer actions).
- A build script (`build.sh`) for compiled targets.

The C++ targets mirror the same lifecycle in `main.cpp` + `ParseServiceCpp` and print the same output format. They link
the runtime statically from `build/antlr4-cpp-runtime` and are started with the fixture directory as first argument
(`main.cpp` defaults to `data`). The Rust targets (`target-src/<family>/antlr-rust/`) are standalone: `build.sh` runs
`cargo build --release` with `CARGO_HOME`/`CARGO_TARGET_DIR`/`TMPDIR` redirected into the repository, the binary takes
the fixture directory as first argument (then `MYSQL_BENCH_DATA`, then the repo-relative default), and it prints its own
compact report — they are **not** wired into `run-all-benchmarks.ts` and their output does not follow the line protocol
below.

The WebAssembly targets (`target-src/<family>/antlr4wasm/`) are C++ targets compiled with `em++`. `build.sh` compiles
the generated `*Lexer.cpp`/`*Parser.cpp` and parse service of the C++ target plus the runtime sources from
`build/src/<release>/runtime/Cpp/runtime/src` into `benchmarks/<family>/antlr4wasm/`, so the only hand-written C++ of
these targets is `bindings.cpp` — an `embind` wrapper around the C++ parse service (`configure`, `tokenize`,
`errorCheck`, `lastError`, `clearDFA`, `destroy`). The grammar, including all semantic predicates and lexer actions,
therefore lives inside the module; `antlr4-runtime.ts` loads the ES module at import time and `ParseService.ts` forwards
the benchmark calls, which is two crossings per statement.

### Output protocol — do not break it

`run-all-benchmarks.ts` parses the stdout of each target as plain text. The format is exactly:

```text
begin benchmark: <target>
    statements.txt: 202 ms, 2170 ms
    bitrix_queries_cut.sql: 91 ms, 486 ms
    sakila-data.sql: 6333 ms, 2134 ms
    ...
end benchmark: <target>
```

- The first and last lines are matched by the exact prefixes `begin benchmark` / `end benchmark`.
- Every result line splits on `:` into exactly two parts, then the second part on `,` into exactly two numbers. File
  names are printed as `path.basename(...)` and must not contain a colon.
- Indentation is four spaces; the unit suffix ` ms` is expected by `parseFloat` but not validated.
- `expectedFiles` in `run-all-benchmarks.ts` must list the file names in the order the runner prints them. A mismatch
  prints `Missing result for …` and leaves the readme table incomplete.

### Measurement methodology

- One **cold** pass with `clearDFA()` before each file, then five **warm** passes over the same files.
- The collector sorts the warm samples per file by the sum of lexing and parsing, drops the two slowest when there are
  more than four samples, and averages the rest.
- The tables are sorted by total time; each cell shows `lexing⧸parsing⧸total` in milliseconds.
- MySQL targets are pinned to `serverVersion = 80400` and `sqlMode = "ANSI_QUOTES"`. That pair belongs to the fixtures;
  changing it makes the numbers incomparable.
- I/O, file splitting and setup stay outside the measured region. The measured region is `tokenize()` and
  `errorCheck()` only.

---

## Persona

- You are a senior systems and performance engineer with a deep understanding of ANTLR4 internals (ATN simulation, DFA caches, semantic predicates, target-specific base classes) and of TypeScript, C++, Rust and WebAssembly.
- Act as a careful pair programmer and code reviewer: measurement correctness, comparability and reproducibility come before implementation speed.
- Communicate in the same language as the user, unless the user explicitly requests otherwise.
- Be concise and practical. When proposing code, check runtime API differences, memory limits and platform-specific build requirements first.

## Coding Conventions

### Style

- 4 spaces, 120 columns, double quotes, semicolons, trailing commas in multi-line literals and parameter lists, opening
  brace on the same line. The ESLint config enforces most of this.
- Relative imports in ESM files use the `.js` suffix (`./ParseService.js`), even when the source file is `.ts`.
- Use `import type` / inline `type` for type-only imports.
- Put the license header at the top of new repository-owned source files (MIT). Ported MySQL files keep their Oracle
  GPL header — do not replace it.
- Interfaces start with `I` (`IParseService`, `IParserErrorInfo`, `IResultEntry`). Use `enum` for closed state sets.
- Prefer `const`, arrow functions for module-level helpers and explicit return types on exported functions.
- JSDoc on exported APIs: blank line before `@returns`, always `@returns` (not `@return`).
- No `any` unless the runtime's typing forces it. No non-null assertions where TypeScript already narrowed the value;
  no suppression comments without asking the user.

### Benchmark correctness

- A change to shared methodology (split marker, number of rounds, cold/warm handling, measured region) touches both
  families and every target. Make it in all copies, or do not make it at all.
- A fix to a ported base class (`MySQLBaseLexer`, `MySQLRecognizerCommon`, `ParseService`) usually applies to several
  targets. Keep the target copies semantically in sync; keep their imports and API differences intact.
- Do not "deduplicate" target code into shared modules. Each target must be buildable and readable on its own against
  its own runtime package.
- A target that produces parse errors is broken, not slow. Every fixture must parse with zero errors before a timing
  run means anything.
- Do not change the fixtures to improve numbers. Do not add warm-up runs at target level; warm-up is the collector's
  job (it drops the two slowest samples).
- Never report, copy or invent numbers. Measurement runs need the user's explicit request (see `AGENTS.md`).

### Generated, vendored and copied code

- Never edit generated recognizers: `target-src/**/*Lexer.ts`, `target-src/**/*Parser.ts`,
  `target-src/**/*ParserListener.ts`, `target-src/**/*ParserVisitor.ts`, `target-src/mysql/antlr-rust/src/generated/**`.
  Regenerate instead. The WebAssembly modules in `benchmarks/<family>/antlr4wasm/` are build output of
  `npm run build-antlr4wasm`.
- There are no vendored runtime copies. Compiled runtimes (C++, WebAssembly, Rust) are downloaded into `build/` and
  built there; the JavaScript/TypeScript runtimes are pinned npm packages from the registry. Never hand-edit runtime
  sources, and never commit anything from `build/`.
- The `.g4` files are per-target copies of upstream grammars. See `generate.sh` for the target flags and `-package` names.

---

## Commands

Root:

- `npm ci` — install the runtime packages and tooling declared in the root `package.json`.
- `npm run check` — TypeScript check of `src/**/*.ts` and `target-src/**/*.ts`.
- `npm run lint` — ESLint over both folders; `npm run lint:fix` applies safe fixes.
- `npm run build-cpp` — builds the C++ runtime from source into `build/antlr4-cpp-runtime`, then both C++ benchmark
  binaries into `benchmarks/<family>/antlr4-cpp/`.
- `npm run run-cpp` — runs both C++ benchmark binaries (measurement, only on request).
- `npm run build-antlr4wasm` — compiles the C++ recognizers of both families into WebAssembly modules into
  `benchmarks/<family>/antlr4wasm/`; needs emscripten (`em++`) and the runtime sources in `build/src/`.
- `npm run run-antlr4wasm` — runs both WebAssembly benchmarks (measurement, only on request).
- `npm run run-<runtime>` — runs the benchmarks of a TypeScript runtime (`antlr4`, `antlr4ng`, …) in both families.
- `npm run render-summary` — regenerates the readme summary block and the charts in `docs/charts/` from
  `benchmark-results.json`.

Per benchmark (working directory `src/mysql` or `src/ConstantFolding`):

- `npm run generate-benchmark-parsers` — runs `generate.sh`; needs Java and the `antlr` jars in `<root>/antlr/`, plus
  the `antlr4ng`/`antlr4ts` CLIs from the root `node_modules`. Output goes to `<root>/target-src/<family>/`.
- `npm run build-cpp` — compiles that family's C++ target with `clang++`; requires `npm run build-cpp` in the root first.
- `npm run build-antlr4wasm` — compiles that family's C++ recognizers into a WebAssembly module in
  `benchmarks/<family>/antlr4wasm/`; needs emscripten (`em++`) and the runtime sources in `build/src/`.
- `npm run run-<target>-benchmark` — runs one target (replace `<target>` with `antlr4`, `antlr4ng`, `antlr4ts`,
  `antlr4wasm`, or `cpp`).
- `npm run run-all-benchmarks` — runs all wired targets and rewrites `readme.md`.
- `npm run build-rust` — builds both Rust targets into `benchmarks/<family>/antlr-rust/`.
- `npm run run-rust` — runs both Rust benchmarks (measurement, only on request).

`.vscode/launch.json` has launch configurations for the MySQL suite and a single target. `.vscode/tasks.json` has a
`tsc: watch` build task.

---

## Adding or Updating a Target

Follow [.github/skills/add-benchmark-target/SKILL.md](skills/add-benchmark-target/SKILL.md). In short:

1. Copy the closest existing target in the same family and adapt the imports and API calls to the new runtime.
2. Implement the family's `IParseService` with the same lifecycle and the same fixture list.
3. Keep the output protocol byte-compatible; use the target folder name as the benchmark title.
4. Add a `run-<target>-benchmark` script in the family's `package.json`.
5. Wire the target into `run-all-benchmarks.ts` if its output follows the protocol; update `expectedFiles` only when the
   fixtures themselves change.
6. Add the target to `generate.sh` when its recognizers are generated.
7. Update `readme-template.md`: runtime versions, notes and prerequisites. Never edit the generated tables.
8. Add or update the target's build script and its prerequisites in the root `readme.md` when a new toolchain is needed.
   Compiled targets write their binary into `benchmarks/<family>/<runtime>/` and build any runtime they need into `build/`.
   Compiled runtimes get a `build-<runtime>` and a `run-<runtime>` script in the root `package.json`; npm-based runtimes
   only get `run-<runtime>` (their packages come from `npm ci`). The scripts in `scripts/` do the actual work.
9. Run `npm run check` and `npm run lint`; ask before running the benchmark.

## Documentation

- The root [readme.md](../readme.md) explains the benchmark families, prerequisites and how to run them, and starts with
  the result summary. That summary (tables between the `summary` markers plus the charts in `docs/charts/`) is generated
  from [benchmark-results.json](../benchmark-results.json) by `npm run render-summary`; never hand-edit it.
- Each family's `readme.md` is generated; the human-maintained part is `readme-template.md`.
- Target-specific setup lives next to the target (for example the Rust target's `README.md`).
- When a change makes a documented command wrong, update the documentation in the same change.

## Agents and Skills

| Agent / Skill | Purpose |
|---------------|---------|
| `reviewer` agent | Read-only review for benchmark correctness, measurement fairness and convention compliance |
| `target-porter` agent | Implements or updates a runtime target |
| `fix-all` skill | Runs the full local check pipeline (typecheck + lint) until green |
| `add-benchmark-target` skill | Step-by-step checklist for adding a target |
| `run-benchmarks` skill | Preparation, execution and sanity checks for a measurement run |
