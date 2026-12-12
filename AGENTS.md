# Rules for All AI Agents

These rules apply to every AI model or automation working in this repository, independent of the tool. Read them before the first command.

## The machine belongs to its owner

- Work exclusively inside this repository's folder. Every file an agent reads, creates, changes or deletes lives there — temporary files, backups and scratch data included. Paths outside the repository, the system temp directory among them, need the user's explicit permission for that case; a task alone is not such a permission.
- Change nothing on this computer without explicit permission from the user. That includes environment variables of a running shell (`export`, assigning `PATH`), dotfiles such as `~/.zshrc`, global tool configuration, installs that change a toolchain (`cargo install`, `rustup`, global npm packages), `sudo` and anything outside this repository.
- Reading files and printing information is always allowed. Writing files inside the repository is the normal case; everything beyond that needs a request from the user.
- All build actions happen inside the repository subtree: build directories, caches, downloaded archives and temporary files live in the repository (for example `build/` and `tmp/`) and are listed in `.gitignore`. Tools that insist on writing to the system temp directory or a user cache are redirected per invocation (`TMPDIR=$PWD/tmp`, `XDG_CACHE_HOME=$PWD/tmp/cache`). Nothing outside the repository is modified without asking the user first; file actions inside the repository are always allowed.
- Building is the normal case here: the terminal may be used at any time for parser generation (`generate.sh`), compiler and build-tool invocations (C++, Rust, WebAssembly, CMake, npm scripts), creating runtime libraries and benchmark binaries, and for downloading runtime and parser sources or tool packages with `curl` into the repository. Only benchmark runs stay request-bound (see "Benchmarks are measurements" below).
- Pass environment variables per invocation (`VAR=… command`) instead of exporting them for the session.
- Never name a variable `path` or `PATH` in zsh. Both are bound to the `PATH` array, so `for path in …` empties `PATH` for the rest of the shell session.
- Use Node.js and TypeScript for repository tooling: the `npm` scripts, `tsc` and `eslint`. Do not use python, perl, sed or awk for logic or file editing. The benchmark targets themselves are written in TypeScript, C++, Rust and Java; build and run them only through their checked-in scripts.
- Read and change file contents with the editor tools (`view`, `edit`, `create`). Create a file with `create` and change it with `edit`, including a full rewrite: replace the whole previous content with `edit` instead of deleting and recreating the file. Never delete, move or recreate a file or folder with a shell command (`rm`, `mv`, redirection, heredocs): the IDE's language services cannot follow such changes, so diagnostics go stale. `git mv` is the exception for repository restructuring — it is git-aware, so the IDE follows the rename. A file that really has to be removed needs the user's explicit instruction. A genuinely new directory may be created with `mkdir` before its first file. Shell commands run builds, generators, downloads and the project's tooling.

## Benchmarks are measurements, not tests

- Run a benchmark only when the user asks for it. A finished change, a green type check or a green lint run is no reason to start one — a full run takes minutes and rewrites `readme.md`.
- Never copy numbers from another machine, another Node.js/V8 version, another runtime version or another run into a table. One table = one machine, one OS, one Node.js version, one runtime version set, one commit and one date.
- The `run-all-benchmarks.ts` scripts rewrite `readme.md` from `readme-template.md`. That is their job. Never hand-edit the result tables in `src/*/readme.md`; change the template or re-run instead.
- The summary in the root `readme.md` is generated from `benchmark-results.json` by `npm run render-summary`, together with the charts in `docs/charts/`. Never hand-edit that block; change the data file and re-render.
- Fixtures under `src/mysql/data/` are frozen: no reformatting, no re-splitting on `$$$`, no added or removed statements. They are what makes results comparable.
- One result is intentional and must stay that way: the `antlr4` JavaScript target reports `0 ms` lexing (the runtime cannot separate lexing from parsing or clear its DFA).

## Generated and vendored code

- Never edit generated recognizers by hand. Patterns: `target-src/**/*Lexer.ts`, `target-src/**/*Parser.ts`, `target-src/**/*ParserListener.ts`, `target-src/**/*ParserVisitor.ts` and `target-src/mysql/antlr-rust/src/generated/**`. Regenerate them instead (`generate.sh`, or the command in the Rust target's readme).
- There are no vendored runtime copies. Compiled runtimes (C++, WebAssembly, Rust) are downloaded into `build/` and built there; the JavaScript/TypeScript runtimes are pinned npm packages from the registry. Treat everything in `build/` and the WebAssembly modules in `benchmarks/<family>/antlr4wasm/` as regenerable output.
- `target-src/<family>/antlr4wasm/bindings.cpp` is the only hand-written C++ of the WebAssembly targets; everything else it compiles comes from the C++ target and the C++ runtime. Changes there only mean something after `npm run build-antlr4wasm` and a run.
- The `.g4` files are per-target copies of upstream grammars. Do not change grammar semantics to make a benchmark look better or to avoid target-specific code.

## Checks

- `npm run check` — TypeScript check over all targets (`tsc --noEmit`).
- `npm run lint` — ESLint over `src/**/*.ts` and `target-src/**/*.ts`; generated files are excluded in `eslint.config.js`.
- There is no unit-test suite. The only functional verification of a target is a benchmark run, which needs the user's go-ahead.
- Fix the cause, not the symptom. Never add a suppression (`@ts-ignore`, `// eslint-disable…`, `// spell-checker: disable`) without asking the user first.

## Commits

- Commit only when the user asks for it. A finished task or a green check run is no reason to commit.
- Show the commit message and wait for approval before committing, even when the user did not ask to review it.
- Never commit a partially updated `readme.md` result table, anything from `build/`, `benchmarks/` or `tmp/` (they are gitignored), `target-src/mysql/antlr-rust/target/` or files that only affect your machine.

## Project conventions

The coding conventions of this repository live in [.github/copilot-instructions.md](.github/copilot-instructions.md). They bind every agent, not only GitHub Copilot.
