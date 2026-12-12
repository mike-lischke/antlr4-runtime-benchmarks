# ANTLR4 Benchmarks

This repository consists of various benchmarks that can be used to measure the performance of certain ANTLR4 runtimes in conjunction with a selected grammar. 

## Benchmarks Structure

The benchmarks are organized in folders (located in the `src` directory), whose names correspond to the grammar that is tested in that subtree, or a descriptive name for artificial grammars that deal with specific aspects of ANTLR4 lexers and grammars. Each of these folders contains subfolders for each target. This way we have independent subprojects, each of which can be built and run independently.

Currently there are two sets of benchmarks: the MySQL parser benchmarks (using the official MySQL grammar from Oracle) and the constant folding benchmarks (a small artificial grammar). The plan is to add more over time.

There's an own readme file for each grammar, explaining the installation details and listing the latest results. The general idea for all benchmarks is to do only the absolute minimum to measure the time a script or binary needs to parse specific input for a given grammar. No third party (test/benchmark) libraries or anything not directly related to building a runnable parser should be involved, to maintain a low entry point for everyone interested in running the benchmarks on their own boxes. 

It's not needed to measure times in micro seconds or even smaller time units, for a comparison. Instead the input should be complex enough to make a parser run more than just a few milliseconds.

Here's the list of the existing grammar benchmarks:

- MySQL: [readme](src/mysql/readme.md)
- ConstantFolding: [readme](src/ConstantFolding/readme.md)

## Runtime Prerequisites

Most runtimes must be built first, so that the benchmarks can use them. This section explains details for each of them.

### TypeScript

Use Node.js 22.22.2 or later in the 22.x series, or Node.js 24.15.0 or later. Run `npm ci` in the repository root
before running the TypeScript benchmarks.

### C++

The C++ benchmarks need the C++ runtime as a dynamic library. You can either provide one yourself (e.g. from other projects) and copy that to the <root>/antlr4-cpp-runtime/lib folder. It must be named `antlr4-runtime` (plus the platform dependent extension like `.so` on Linux or `.dylib` on macOS) so that the build scripts can find it for linking.

Or you can use a build script from this project, which I plan to add a bit later.

## Development Checks

There is no unit-test suite — the benchmarks themselves are the functional test. For code changes, install the root dependencies once with `npm ci` and run:

```bash
npm run check   # TypeScript check for all targets
npm run lint    # ESLint (generated parsers and vendored runtime code are excluded)
```

The type check uses the native TypeScript 7 compiler. ESLint and `ts-node` use the TypeScript 6 API.

Agents must read [AGENTS.md](AGENTS.md) before making changes and follow the conventions in [.github/copilot-instructions.md](.github/copilot-instructions.md). Benchmark runs are measurements, not tests: they need an explicit request and must not be mixed across machines, Node.js versions or runtime versions.
