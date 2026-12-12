# Benchmarking MySQL With Different Runtimes

## Results


All times are given in milliseconds. The 3 values in a table cell are: lexing⧸parsing⧸sum of both.

This table contains the results of a cold run of each runtime. Although all files are parsed in the same loop, a cold run is achieved by resetting both the lexer and the parser DFA for each file.

|❄️|statements.txt|bitrix\_queries\_cut.sql|sakila-data.sql|Total|
|:---:|---:|---:|---:|---:|
|antlr4-cpp|52⧸587⧸639|23⧸120⧸143|1846⧸291⧸2137|1921⧸998⧸2919|
|antlr4wasm|72⧸677⧸749|30⧸137⧸167|2209⧸320⧸2529|2311⧸1134⧸3445|
|antlr4ng|120⧸1346⧸1466|47⧸259⧸306|3813⧸474⧸4287|3980⧸2079⧸6059|
|antlr4ts|206⧸1978⧸2184|83⧸374⧸457|6652⧸288⧸6940|6941⧸2640⧸9581|
|antlr4|0⧸4312⧸4312|0⧸485⧸485|0⧸6690⧸6690|0⧸11487⧸11487|

This table contains the results of a warm run of each runtime. For this each parse run is executed 5 times. The two slowest runs are then removed and an average calculated for the rest.

|🔥|statements.txt|bitrix\_queries\_cut.sql|sakila-data.sql|Total|
|:---:|---:|---:|---:|---:|
|antlr4-cpp|40⧸13⧸53|20⧸9⧸29|1860⧸259⧸2120|1921⧸281⧸2202|
|antlr4wasm|52⧸21⧸72|25⧸12⧸37|2096⧸233⧸2329|2172⧸266⧸2438|
|antlr4ng|82⧸31⧸113|39⧸21⧸60|3863⧸442⧸4304|3983⧸494⧸4477|
|antlr4|0⧸145⧸145|0⧸70⧸70|0⧸6701⧸6701|0⧸6916⧸6916|
|antlr4ts|140⧸26⧸166|69⧸16⧸85|6665⧸251⧸6917|6874⧸293⧸7167|

Both tables are sorted by the total execution time, with the fastest at the top.

### Notes on the Benchmarks

The numbers were taken on the machine, OS and date listed in the environment line of the [benchmark summary](../../readme.md#benchmark-summary). There's currently no way to separate out the lexer execution time for the `antlr4` TypeScript target. For this reason, the tables only list the total times for this target. Additionally, this runtime has a slight advantage in that it is not possible to clear the DFA.

The runtime versions used for the benchmarks are:

    antlr4-cpp: 4.13.2
    antlr4: 4.13.2
    antlr4ng: 3.0.16
    antlr4ts: 0.5.0-alpha.4
    antlr4wasm: 4.13.2 (the C++ parser, compiled to WebAssembly)

All benchmarks use the same [Oracle MySQL grammar](https://github.com/mysql/mysql-shell-plugins/tree/master/gui/frontend/src/parsing/mysql) and the same data files, which are:

- The query collection file (`statements.txt`), which contains more than 900 MySQL queries of all kinds, from very simple comment only statements, to complex stored procedures, including some deeply nested select queries that can easily exhaust the available stack space. The minimum MySQL server version used was 8.4.0.

- A smaller collection of SQL queries taken from a different MySQL grammar (`bitrix_queries_cut.sql`). This example file is a copy of the largest test file in [this repository](https://github.com/antlr/grammars-v4/tree/master/sql/mysql/Positive-Technologies/examples), and is known to be very slow to parse with other MySQL grammars. The one used here, however, is fast.

- The large binary inserts file (`sakila-data.sql`) contains only a few dozen queries, but they are really large with deep recursions, stressing so the prediction engine of the parser. Additionally, one query contains binary (image) data which contains input characters from the whole UTF-8 range.

## Running the Benchmarks

### Installing Dependencies

You first have to install all dependencies needed for building and running the benchmarks.

- C++ Runtime: you need `clang` and `cmake` installed on your box. The runtime itself is built from source by this
  repository. Use your package manager or similar to install the toolchain if necessary.
- JS and TS runtimes: you need `Node.js` installed on your box (download it from https://nodejs.org). Then run `npm i` in the root of the project, which will install the antlr4, antlr4ts and antlr4ng packages.
- C++ WASM Runtime: the WebAssembly target compiles the C++ recognizers with `emscripten`, so install it as described in
  its [Getting Started](https://emscripten.org/docs/getting_started/downloads.html) page. The generated module needs no
  additional JavaScript package.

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

and finally the WebAssembly module:

```bash
npm run build-antlr4wasm
```

> Note: The WebAssembly build compiles the same C++ runtime sources from `build/src` as the native targets, and it
> reuses the recognizers of the C++ target (`target-src/mysql/antlr4-cpp`), so there is only one C++ parser source in
> the repository. The complete grammar, including its semantic predicates and lexer actions, ends up inside the module;
> read the [main readme](../../readme.md#webassembly) for what exactly crosses the JavaScript boundary.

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
    statements.txt: 202 ms, 2170 ms
    bitrix_queries_cut.sql: 91 ms, 486 ms
    sakila-data.sql: 6333 ms, 2134 ms
    statements.txt: 169 ms, 2055 ms
    bitrix_queries_cut.sql: 107 ms, 378 ms
    sakila-data.sql: 6326 ms, 2060 ms
    statements.txt: 339 ms, 368 ms
    bitrix_queries_cut.sql: 246 ms, 320 ms
    sakila-data.sql: 6239 ms, 2020 ms
    statements.txt: 418 ms, 448 ms
    bitrix_queries_cut.sql: 192 ms, 284 ms
    sakila-data.sql: 6281 ms, 1984 ms
    statements.txt: 404 ms, 489 ms
    bitrix_queries_cut.sql: 276 ms, 357 ms
    sakila-data.sql: 6302 ms, 2018 ms
    statements.txt: 419 ms, 424 ms
    bitrix_queries_cut.sql: 281 ms, 368 ms
    sakila-data.sql: 6295 ms, 2046 ms
end benchmark: antlr4ng
```

Alternatively, you can open the project in VS Code, open the NPM Scripts sidebar section and click the play button for each entry.
