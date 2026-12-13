# ANTLR4 Benchmarks

This repository consists of various benchmarks that can be used to measure the performance of certain ANTLR4 runtimes in conjunction with a selected grammar. 

## Benchmark Summary

This overview collects one row per runtime as it gets finished. The family readmes hold the full methodology,
the lexing⧸parsing splits and the cold runs; the tables below only list the sum of lexing and parsing.

All times are milliseconds. The listed values are warm runs (five passes over the fixtures, the two slowest passes
dropped) and cover lexing plus parsing.

<!-- summary:start -->
Environment of this measurement: Apple M4 Max, 36 GB RAM, macOS 27.2.1, commit `68927b7`, 2026-12-13.

### MySQL parser

| Runtime | Version | statements.txt | bitrix_queries_cut.sql | sakila-data.sql | Total |
|:---|---:|---:|---:|---:|---:|
| antlr4-cpp | 4.13.2 | 53 | 29 | 2124 | **2206** |
| antlr4wasm | 4.13.2 \* | 72 | 36 | 2338 | **2446** |
| antlr4ng | 3.1.0 | 120 | 63 | 4610 | **4793** |
| antlr4 | 4.13.2 | 154 | 74 | 7211 | **7439** |
| antlr4ts | 0.5.0-alpha.4 | 175 | 87 | 7188 | **7450** |
| antlr-rust | 0.12.0 \* | 82 | 63 | 1848 | **1993** |

![MySQL parser benchmarks](docs/charts/mysql.svg)

### Constant folding

| Runtime | Version | input |
|:---|---:|---:|
| antlr4-cpp | 4.13.2 | 146 |
| antlr4wasm | 4.13.2 \* | 131 |
| antlr4ng | 3.1.0 | 132 |
| antlr4 | 4.13.2 | 166 |
| antlr4ts | 0.5.0-alpha.4 | 144 |
| antlr-rust | 0.12.0 \* | 49 |

![Constant folding benchmarks](docs/charts/constant-folding.svg)

\* antlr4wasm: Not a separate runtime implementation: the C++ target compiled to WebAssembly with emscripten. The grammar, including its semantic predicates and lexer actions, runs inside the module, which is why this is the only target that depends on the toolchain of another runtime.

\* antlr-rust: Not the current release (0.34.0). The runtime moved to a new semantic hook API with a TOML pattern file; this target still uses the 0.12.0 generator and its manifest-based hooks, so the upgrade is still pending.
<!-- summary:end -->

## Running the Benchmarks

Building and measuring are separate steps. A complete measurement is:

```bash
npm ci             # packages of the JS/TS runtimes and of the scripts
npm run build-all  # builds every target once
npm run run-all    # measures every runtime, refreshes results, readmes and charts
```

`npm run build-all` is only needed after a target or a runtime version changed. It builds all four kinds of target:

- `build-npm-runtimes` transpiles `antlr4ng`, `antlr4` and `antlr4ts` for both families into `lib/` with esbuild (see
  [TypeScript](#typescript) for why the `tsx` loader must not be used for measurements). It accepts runtime names as
  arguments to build only those.
- `build-cpp` builds the C++ runtime from source plus the benchmark binaries of both families.
- `build-antlr4wasm` compiles the WebAssembly module of both families.
- `build-rust` builds the Rust benchmark binaries of both families.

Prerequisites for the native targets are `clang++`, `cmake`, `curl`, a JDK, `emscripten` and `cargo`; see
[Runtime Prerequisites](#runtime-prerequisites).

`npm run run-all` only measures and does not build anything:

1. The family runner `run-all-benchmarks` of each family parses all fixtures with C++, `antlr4ng`, `antlr4`, `antlr4ts`
   and `antlr4wasm`, and writes the cold and warm tables into the family readme (`src/mysql/readme.md`,
   `src/ConstantFolding/readme.md`).
2. The Rust binaries run separately; their output is captured in `build/rust-benchmark.txt`.
3. `collect-results` copies the warm sums of both families and of the Rust run into `benchmark-results.json`.
4. `render-summary` rewrites everything between the summary markers in this file and the SVG files in `docs/charts/`.

One block stays manual: the `environment` entry in `benchmark-results.json` (machine, OS, date, commit). It describes
the measurement, so update it when one of those changed and run `npm run render-summary` again. Never mix numbers from
different machines, Node.js versions or runtime versions in one run.

A single runtime is measured with `npm run run-<runtime>`, which runs that runtime in both families and writes nothing
but the console output, so it is only useful for a quick look (and it needs a previous `build-all`, or at least
`build-<runtime>`). `build-<runtime>` builds one target on its own.

The generated summary, the family readmes and the charts are committed, so a measurement ends with a commit of
`benchmark-results.json`, the family readmes and the charts.

## Benchmarks Structure

The repository is split by concern:

| Folder | Content |
|--------|---------|
| `src/<family>/` | Fixtures (`data/`), parser generation (`generate.sh`), benchmark runner and readmes |
| `target-src/<family>/<runtime>/` | Target sources: runner, parse service, grammar files, generated recognizers |
| `build/` | Everything we build ourselves: downloaded runtime sources, runtime libraries, CMake trees, caches (gitignored) |
| `benchmarks/` | The built benchmark binaries (gitignored) |
| `tmp/` | Scratch space for build tools that insist on a temp directory (gitignored) |
| `scripts/` | Repository-level build scripts used by the npm scripts |

The benchmark families are MySQL (the official MySQL grammar from Oracle) and constant folding (a small artificial grammar). The plan is to add more over time.

There's an own readme file for each grammar, explaining the installation details and listing the latest results. The general idea for all benchmarks is to do only the absolute minimum to measure the time a script or binary needs to parse specific input for a given grammar. No third party (test/benchmark) libraries or anything not directly related to building a runnable parser should be involved, to maintain a low entry point for everyone interested in running the benchmarks on their own boxes.

It's not needed to measure times in micro seconds or even smaller time units, for a comparison. Instead the input should be complex enough to make a parser run more than just a few milliseconds.

Here's the list of the existing grammar benchmarks:

- MySQL: [readme](src/mysql/readme.md)
- ConstantFolding: [readme](src/ConstantFolding/readme.md)

## Runtime Prerequisites

Runtimes that need compiling — C++, WebAssembly and Rust — are built from source inside this repository into `build/`;
nothing prebuilt is vendored. The JavaScript and TypeScript runtimes are pinned npm packages that come from the registry
via `package-lock.json`. Each runtime has one npm script to build (or prepare) it and one to run its benchmarks. All
build output stays inside the repository (`build/`, `benchmarks/`, `tmp/`).

### TypeScript

Use Node.js 22.22.2 or later in the 22.x series, or Node.js 24.15.0 or later. Run `npm ci` in the repository root
before running the TypeScript benchmarks.

These runtimes ship as npm packages pinned by `package-lock.json`, so there is nothing to build: `npm ci` installs the
exact versions and `npm run run-<runtime>` runs the benchmarks of that runtime in both families. Recognizers are
generated once with the tooling in `antlr/` and `node_modules` and are checked in.

The runners measure transpiled JavaScript, not the TypeScript sources through a loader. `npm run build-npm-runtimes`
transpiles the targets into `lib/` with esbuild as part of `build-all`. The loader cannot be used for
measurements: `tsx` always enables esbuild's `keepNames`, which emits a `static { __name(this, "…") }` block per class.
That defines the class name with `Object.defineProperty`, which moves the constructor into dictionary mode, so every
read of a static token constant (`PParser.T0`, …) becomes a hash lookup. The generated recognizers read those constants
in their innermost loops: with `keepNames` the `antlr4ts` constant-folding parse time grew from 43 ms to 195 ms, and
`antlr4` became 7–15 % slower. Scripts that are not measured (`render-summary`, `collect-results`, the
`run-all-benchmarks` entry points) still run through `tsx`.

### C++

```bash
npm run build-cpp   # builds the runtime from source, then both C++ benchmark binaries
npm run run-cpp     # runs both C++ benchmark binaries
```

`scripts/build-cpp-runtime.sh` downloads the pinned ANTLR4 release (`scripts/cpp-runtime.env`) into
`build/downloads/`, verifies its SHA-256, unpacks it to `build/src/`, and builds the static runtime library with CMake.
Headers and library end up in `build/antlr4-cpp-runtime/{include,lib}`; the benchmark binaries land in
`benchmarks/<family>/antlr4-cpp/`. The WASM target compiles the same runtime sources, so there is only one C++ runtime
source in the repository.

Requirements: `clang++` (C++17), `cmake` (3.10 or later), `curl` and a JDK for parser generation.

### WebAssembly

```bash
npm run build-antlr4wasm   # compiles the C++ recognizers of both families with emscripten
npm run run-antlr4wasm     # runs both WebAssembly benchmarks
```

The WebAssembly target is not a separate runtime implementation — it is the C++ target, compiled to WebAssembly.
`target-src/<family>/antlr4wasm/build.sh` takes the generated `MySQLLexer.cpp`/`MySQLParser.cpp` (respectively
`PLexer.cpp`/`PParser.cpp`), the C++ parse service and the C++ runtime sources, and compiles them with
`em++ -O3 -lembind -fwasm-exceptions` into one ES module plus `.wasm` file in `benchmarks/<family>/antlr4wasm/`. The
grammar therefore runs inside the module — including the 246 semantic predicates and 41 lexer actions of the MySQL
grammar, which are ordinary C++ statements there instead of a TypeScript re-implementation.

`bindings.cpp` is the only hand-written C++ of the target. It wraps the C++ parse service with `embind` and exposes
exactly what the benchmark needs:

| Call | Purpose |
|:-----|:--------|
| `configure(serverVersion, sqlMode)` | sets server version and SQL mode (the lexer keeps its charset table) |
| `tokenize(text)` | measured: lexical analysis |
| `errorCheck()` | measured: SLL parse with `BailErrorStrategy` and `buildParseTree = false` |
| `lastError()` | error text of the last run, only read when a statement fails |
| `clearDFA()` | drops the cached DFA states, used for the cold run |
| `destroy()` | releases the service inside the module |

That is two crossings per statement — one string in, one boolean out, measured at 2–3 µs for the statements of the
MySQL fixtures. `antlr4-runtime.ts` imports the module once at load time (the ES module fetches the `.wasm`), and
`ParseService.ts` implements the family's `IParseService` on top of it, so runner, output protocol and measurement are
identical to every other runtime.

The trade-off is the reason this target is interesting as a benchmark: the module is grammar specific. Each grammar
needs its own emscripten build, on a machine that has the C++ toolchain, and the module cannot be reconfigured in
JavaScript beyond the calls above. The table shows what such a build achieves (roughly native C++ speed); the
TypeScript runtimes show what is possible without that toolchain.

Requirements: emscripten (`em++`) and `node` on the `PATH` (emscripten uses it internally). The runtime sources are
compiled from `build/src/`, so run `npm run build-cpp` once to fetch and unpack them. Emscripten's cache and temp files
are redirected into `build/emscripten-cache` and `tmp/`.

### Rust

```bash
npm run build-rust   # builds both Rust targets into benchmarks/<family>/antlr-rust/
npm run run-rust     # runs both against src/mysql/data and the generated constant folding input
```

Requirements: a Rust toolchain with Rust 1.95 or later (edition 2024), for example `brew install rust` or rustup.
Cargo's registry cache, build tree and temp files are redirected into `build/cargo-home`, `build/antlr-rust*` and
`tmp/`, so nothing is written outside the repository.

### ANTLR tool

The recognizers are generated with the ANTLR 4.13.2 jar in `antlr/`. Regenerate with `npm run generate-benchmark-parsers`
(needs Java) in a family folder; the output goes to `target-src/`.

## Development Checks

There is no unit-test suite — the benchmarks themselves are the functional test. For code changes, install the root dependencies once with `npm ci` and run:

```bash
npm run check   # TypeScript check for all targets
npm run lint    # ESLint (generated parsers and vendored runtime code are excluded)
```

The type check uses the native TypeScript 7 compiler. ESLint uses the TypeScript 6 API, and the TypeScript entry points
are executed with `tsx`, which strips the types with esbuild and does not type-check.

Agents must read [AGENTS.md](AGENTS.md) before making changes and follow the conventions in [.github/copilot-instructions.md](.github/copilot-instructions.md). Benchmark runs are measurements, not tests: they need an explicit request and must not be mixed across machines, Node.js versions or runtime versions.
