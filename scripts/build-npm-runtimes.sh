#!/usr/bin/env bash
# Transpiles the TypeScript benchmark targets into lib/, so they are measured as plain JavaScript.
#
# Usage: build-npm-runtimes.sh [runtime ...]
# Without arguments every npm runtime of both families is transpiled. Pass runtime names (antlr4ng, antlr4, antlr4ts)
# to build only those, which is what a single-runtime run needs.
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

FAMILIES=(mysql ConstantFolding)

if [ "$#" -gt 0 ]; then
    RUNTIMES=("$@")
else
    RUNTIMES=(antlr4ng antlr4 antlr4ts)
fi

FILES=()
for family in "${FAMILIES[@]}"; do
    for runtime in "${RUNTIMES[@]}"; do
        if [ ! -d "target-src/${family}/${runtime}" ]; then
            printf "Unknown runtime '%s' (no target-src/%s/%s).\n" "${runtime}" "${family}" "${runtime}" >&2
            exit 1
        fi
        FILES+=("target-src/${family}/${runtime}"/*.ts)
    done
    FILES+=("target-src/${family}/misc"/*.ts)
done

./node_modules/.bin/esbuild "${FILES[@]}" \
    --outbase=target-src \
    --outdir=lib \
    --format=esm \
    --target="node${NODE_VERSION:-$(node -p 'process.versions.node')}" \
    --log-level=warning

printf "Transpiled %s files of %s into lib/\n" "${#FILES[@]}" "${RUNTIMES[*]}"
