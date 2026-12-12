---
name: fix-all
description: >-
  Use when: the user says "fix all errors", "make everything green", "run all checks",
  "fix everything", or "green build". Runs the local check pipeline — TypeScript check and
  ESLint — fixing errors at each stage before moving to the next.
---

# Fix All — Local Check Pipeline

Run each stage in order. Do not proceed to the next stage until the current one is fully green.
Fix errors at each stage — do not skip, ignore, or work around them.

## Stage 1: TypeScript (`npm run check`)

- Run `npm run check` from the repository root and collect all errors.
- Fix every TS error across `src/` and `target-src/`. Common patterns: missing `.js` suffix on relative ESM imports,
  wrong runtime type imports, unused variables, strict null checks.
- Do not edit generated recognizers or vendored runtime code to silence an error; fix the
  hand-written target code instead. If the error originates in generated code, regenerate the
  recognizers (ask first — that needs Java or the ANTLR CLIs).
- Re-run until zero errors.

## Stage 2: ESLint (`npm run lint`)

- Run `npm run lint` and collect all errors and warnings.
- Fix every lint issue. Do not disable rules with inline comments unless the rule is genuinely
  wrong for that line and the user approves.
- `npm run lint:fix` applies the safe fixes; review its diff before continuing.
- Re-run until zero errors and zero warnings.

## Stage 3: Report

- Report the number of errors fixed per stage.
- Name any files that needed non-obvious changes and explain why.
- Do not run benchmarks as part of this skill. A benchmark run rewrites `readme.md` and needs the
  user's explicit request (see `AGENTS.md`).
- Do not commit. The user handles commits.
