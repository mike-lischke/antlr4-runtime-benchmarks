# ANTLR4 Benchmarks

This repository consists of various benchmarks that can be used to measure the performance of certain ANTLR4 runtimes in conjunction with a selected grammar. 

## Benchmark Summary

This overview collects one row per runtime as it gets finished. The family readmes hold the full methodology,
the lexing⧸parsing splits and the cold runs; the tables below only list the sum of lexing and parsing.

All times are milliseconds. The listed values are warm runs (five passes over the fixtures, the two slowest passes
dropped) and cover lexing plus parsing.

Environment of this measurement: Apple M4 Max, 36 GB RAM, macOS 27.2.1, commit `ce07319`, 2026-12-12.

### MySQL parser

| Runtime | Version | statements.txt | bitrix\_queries\_cut.sql | sakila-data.sql | Total |
|:---|---:|---:|---:|---:|---:|
| antlr4-cpp | 4.13.2 | 51 | 28 | 2104 | **2183** |
| antlr4ng | 3.0.16 | 114 | 61 | 4350 | **4525** |
| antlr4 | 4.13.2 | 148 | 71 | 7081 | **7300** |

```mermaid
xychart-beta
    title "MySQL parser benchmarks, warm time in ms"
    x-axis ["antlr4-cpp", "antlr4ng", "antlr4"]
    y-axis "milliseconds" 0 --> 7500
    bar "antlr4-cpp" [2183, 0, 0]
    bar "antlr4ng" [0, 4525, 0]
    bar "antlr4" [0, 0, 7300]
```

### Constant folding

| Runtime | Version | input |
|:---|---:|---:|
| antlr4-cpp | 4.13.2 | 140 |
| antlr4ng | 3.0.16 | 151 |
| antlr4 | 4.13.2 | 160 |

```mermaid
xychart-beta
    title "Constant folding benchmarks, warm time in ms"
    x-axis ["antlr4-cpp", "antlr4ng", "antlr4"]
    y-axis "milliseconds" 0 --> 200
    bar "antlr4-cpp" [140, 0, 0]
    bar "antlr4ng" [0, 151, 0]
    bar "antlr4" [0, 0, 160]
```

To add a runtime to this overview, measure it (compiled runtimes: `npm run build-<runtime>` first, npm-based runtimes:
`npm ci`) with `npm run run-<runtime>` and append its warm averages to both tables and the charts.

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

### ANTLR tool

The recognizers are generated with the ANTLR 4.13.2 jar in `antlr/`. Regenerate with `npm run generate-benchmark-parsers`
(needs Java) in a family folder; the output goes to `target-src/`.

## Development Checks

There is no unit-test suite — the benchmarks themselves are the functional test. For code changes, install the root dependencies once with `npm ci` and run:

```bash
npm run check   # TypeScript check for all targets
npm run lint    # ESLint (generated parsers and vendored runtime code are excluded)
```

The type check uses the native TypeScript 7 compiler. ESLint and `ts-node` use the TypeScript 6 API.

Agents must read [AGENTS.md](AGENTS.md) before making changes and follow the conventions in [.github/copilot-instructions.md](.github/copilot-instructions.md). Benchmark runs are measurements, not tests: they need an explicit request and must not be mixed across machines, Node.js versions or runtime versions.
