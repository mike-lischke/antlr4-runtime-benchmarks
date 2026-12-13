#!/usr/bin/env bash
# Transpiles the TypeScript benchmark targets into lib/, so they are measured as plain JavaScript.
#
# This exists because the tsx loader cannot be used for measurements: tsx always sets esbuild's
# keepNames option, which emits a `static { __name(this, "...") }` block per class. That block
# defines the class name with Object.defineProperty, which puts the constructor into dictionary
# mode, so every read of a static token constant (PParser.T0, ...) turns into a hash lookup. The
# generated recognizers read those constants in their innermost loops, which doubled the parse
# time of antlr4ts and slowed antlr4 down measurably. Without keepNames the output behaves like
# the tsc build.
set -euo pipefail
cd "$(dirname "$0")/.."

TARGETS=(
    target-src/mysql/misc
    target-src/mysql/antlr4ng
    target-src/mysql/antlr4
    target-src/mysql/antlr4ts
    target-src/ConstantFolding/misc
    target-src/ConstantFolding/antlr4ng
    target-src/ConstantFolding/antlr4
    target-src/ConstantFolding/antlr4ts
)

FILES=()
for dir in "${TARGETS[@]}"; do
    for file in "${dir}"/*.ts; do
        FILES+=("${file}")
    done
done

./node_modules/.bin/esbuild "${FILES[@]}" \
    --outbase=target-src \
    --outdir=lib \
    --format=esm \
    --target="node${NODE_VERSION:-$(node -p 'process.versions.node')}" \
    --log-level=warning

printf "Transpiled %s files into lib/\n" "${#FILES[@]}"
