#!/usr/bin/env bash
# TypeScript runtimes ship as npm packages, so "building" one means making the locked version available.
set -euo pipefail
cd "$(dirname "$0")/.."

PACKAGE="${1:?usage: build-npm-runtime.sh <npm-package>}"

if [ ! -d node_modules ]; then
    npm ci
fi

VERSION="$(node --input-type=commonjs -p "require('./node_modules/${PACKAGE}/package.json').version")"
echo "${PACKAGE} ${VERSION} ready"
