---
name: add-benchmark-target
description: >-
  Use when: adding a runtime target to a benchmark family, "add a target", "support runtime X",
  or updating a target for a new runtime version. Walk through the target anatomy, output
  protocol, registration and documentation.
---

# Add a Benchmark Target

A target is one runtime implementation of an existing benchmark family. It must produce numbers that
are directly comparable to the other targets of that family.

## 1. Choose the closest existing target

Pick the target in the same family that most resembles the new runtime (JVM-based, JavaScript,
native code, WebAssembly, …) and copy its structure into a new
`target-src/<benchmark>/<runtime>/` folder. Keep the file names and the general shape:

- `run-benchmark.ts` — constructs the parse service and calls the family's `runBenchmark`.
- `ParseService.ts` — implements `IParseService` from `../misc/types.ts`.
- `SimpleErrorListener.ts` — adapts the runtime's listener base class.
- Generated recognizers, plus target-specific base classes if the grammar needs them.
- `build.sh` for compiled targets, `README.md` for target-specific prerequisites.

## 2. Implement the parse lifecycle

- Create the lexer and parser once in the constructor and reuse them.
- `tokenize(...)`: replace the input, fill the token stream and — in the MySQL family — set the server version and
  SQL mode.
- `errorCheck()`: clear the previous errors, reset the parser to the start rule, parse with
  `BailErrorStrategy`, SLL prediction and `buildParseTrees = false`; return whether no error occurred.
- `errorsWithOffset(offset)`: return the collected errors with adjusted character offsets.
- `clearDFA()`: clear the interpreter DFA of both lexer and parser.
- MySQL targets use `serverVersion = 80400` and `sqlMode = "ANSI_QUOTES"` — do not change them.

## 3. Keep the output protocol

```text
begin benchmark: <target title>
    <file base name>: <lexing> ms, <parsing> ms
    ...
end benchmark: <target title>
```

- Use the target folder name as the title.
- One cold pass (`clearDFA()` before each file) and five warm passes; the WASM target uses two warm
  passes and calls `cleanup()`.
- Print file names with `path.basename(...)`, four-space indentation, ` ms` suffixes and exactly two
  comma-separated numbers. `run-all-benchmarks.ts` parses this text literally.
- The fixture list and `$$$` split must match the family's `typescript-runner.ts` / `main.cpp`.

## 4. Register the target

- Add `"run-<target>-benchmark": "…"` to the family's `package.json`.
- If the output follows the protocol, wire the target into `run-all-benchmarks.ts`:
  - TypeScript targets via `runTypeScriptBenchmark("<target>")`, which imports from `target-src/`.
  - Compiled targets via `execAsync` with the absolute binary path under `benchmarks/` and its arguments.
- Compiled targets build their binary into `benchmarks/<family>/<runtime>/` and link the runtime from `build/`.
- Leave `expectedFiles` unchanged unless the fixtures themselves change.
- Add the target's recognizer generation to `generate.sh` with the correct `-Dlanguage`, `-o`,
  `-package` and `-Xexact-output-dir` flags.

## 5. Update documentation

- `readme-template.md`: add the runtime version to the version list and any target-specific note
  (for example "cannot clear the DFA", "cannot separate lexing from parsing", "fewer warm runs").
- Root `readme.md`: add the toolchain to the prerequisites when the target needs a new one.
- Target `README.md`: build and run commands, environment requirements, known limitations.
- Never edit the generated tables in `readme.md`; they are produced by `npm run run-all-benchmarks`.

## 6. Verify

1. `npm run check` and `npm run lint` from the repository root.
2. Build the target (`npm run build-cpp`, `./build.sh`, …).
3. Ask the user before running the benchmark. When allowed, run the single target first and confirm
   every fixture parses with zero errors and the output lines are well formed.
4. Only then run `npm run run-all-benchmarks` if the user wants the table updated.
