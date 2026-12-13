# Constant Folding Benchmarks

This was copied from [another repository](https://github.com/KvanTTT/AntlrBenchmarks/tree/master/ConstantFoldingBenchmark) and adjusted for use here. It's a very simple grammar with 64 tokens, all as alts in a single parser rule, that executes very quickly in the original implementation. Since execution times in the microseconds range are not reliable, the input has been adjusted (runtime generated) to increase the overall execution time.

## Results

All times are given in milliseconds. The 3 values in a table cell are: lexing⧸parsing⧸sum of both.

This table contains the results of a cold run of each runtime. Although all files are parsed in the same loop, a cold run is achieved by resetting both the lexer and the parser DFA for each file.

|❄️|input|Total|
|:---:|---:|---:|
|antlr4-cpp|113⧸23⧸136|113⧸23⧸136|
|antlr4ng|111⧸39⧸150|111⧸39⧸150|
|antlr4|0⧸164⧸164|0⧸164⧸164|
|antlr4wasm|118⧸46⧸164|118⧸46⧸164|
|antlr4ts|111⧸197⧸308|111⧸197⧸308|

This table contains the results of a warm run of each runtime. For this each parse run is executed 5 times. The two slowest runs are then removed and an average calculated for the rest.

|🔥|input|Total|
|:---:|---:|---:|
|antlr4wasm|100⧸28⧸128|100⧸28⧸128|
|antlr4ng|99⧸34⧸133|99⧸34⧸133|
|antlr4-cpp|115⧸26⧸141|115⧸26⧸141|
|antlr4|0⧸171⧸171|0⧸171⧸171|
|antlr4ts|100⧸197⧸297|100⧸197⧸297|

Both tables are sorted by the total execution time, with the fastest at the top. However, because of the simple grammar used for these benchmarks the results are very close to each other (including C++) so that the order can easily change on the next run of the benchmarks.

### Notes on the Benchmarks

The numbers were taken on the machine, OS and date listed in the environment line of the [benchmark summary](../../readme.md#benchmark-summary). There's currently no way to separate out the lexer execution time for the `antlr4` TypeScript target. For this reason, the tables only list the total times for this target. Additionally, this runtime has a slight advantage in that it is not possible to clear the DFA.

The runtime versions used for the benchmarks are:

    antlr4-cpp: 4.13.2
    antlr4: 4.13.2
    antlr4ng: 3.1.0
    antlr4ts: 0.5.0-alpha.4
    antlr4wasm: 4.13.2 (the C++ parser, compiled to WebAssembly)

## Running the Benchmarks

### Installing Dependencies

You first have to install all dependencies needed for building and running the benchmarks.

- C++ Runtime: you need `clang` and `cmake` installed on your box. The runtime itself is built from source by this
  repository. Use your package manager or similar to install the toolchain if necessary.
- JS and TS runtimes: you need `Node.js` installed on your box (download it from https://nodejs.org). Then run `npm i` in the root of the project, which will install the antlr4, antlr4ts and antlr4ng packages.
- WebAssembly: you need `emscripten` (`em++`) installed on your box, see its [Getting Started](https://emscripten.org/docs/getting_started/downloads.html) page. The target compiles the C++ recognizers of this family into a module, so there is no separate JavaScript package to install.

> Note: it is **not** necessary to install all dependencies, if you are only interested in a particular runtime. Each benchmark comes with an own build script (where necessary) and a run script.

### Building

The next step is to generate the benchmark parsers. Each runtime has an own copy of the grammars and uses an individual lexer/parser pair, because the MySQL grammar contains target specific code and the imports in the generated files differ for each runtime. Run

```bash
npm run generate-benchmark-parsers
```

which will run a script that does the actual work.

> Note: there's no Windows batch file yet.

Then build the C++ runtime and the benchmark app, by executing:

```bash
npm run build-cpp
```

This builds the runtime into `build/antlr4-cpp-runtime` and the benchmark binary into `benchmarks/ConstantFolding/antlr4-cpp`. Read the [main readme](../../readme.md) file for more details.

The WebAssembly target needs one more step, which compiles this family's C++ recognizers into a module:

```bash
npm run build-antlr4wasm
```

See the [main readme](../../readme.md#webassembly) for what that module contains and how it is used.

Once all this has succeeded you are ready to run the benchmarks.

### Benchmarks Execution

There are two ways here to run the benchmarks:

1. Execute the main script, which not only collects all numbers, but also updates this readme file (by using the readme-template.md file and filling the values there).
2. By running the individual scripts for each target.

To run the main script open a terminal with the folder where this readme is in. Then run

```bash
npm run run-all-benchmarks
```

You will see progress messages for each target, but no actual numbers, as they are captured and collected to generate the result tables from them.

Once the script is done you can check this readme for the last taken numbers.

To run a benchmark for one runtime only, use its associated NPM script. They follow the pattern `run-xyz-benchmark` where `xyz` is either `antlr4ng`, `antlr4`, `antlr4ts` or `antlr4wasm`, respectively. For example, to run the `antlr4ng` benchmark execute:

```bash
npm run run-antlr4ng-benchmark
```

This will print a number of easy to parse results:

```text
begin benchmark: antlr4ng
    input: 230 ms, 56 ms
    input: 201 ms, 55 ms
    input: 202 ms, 50 ms
    input: 216 ms, 50 ms
    input: 194 ms, 51 ms
    input: 214 ms, 50 ms
end benchmark: antlr4ng
```

Alternatively, you can open the project in VS Code, open the NPM Scripts sidebar section and click the play button for each entry.
