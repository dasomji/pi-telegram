# 0002: Preserve the existing TypeScript compiler

The existing lockfile pins TypeScript 7.0.2 (`package-lock.json#typescript`); preserve that compiler and the existing `typecheck` gate (`package.json#typecheck`). Adding the available TypeScript ESLint parser would require TypeScript below 6.1 according to its declared peer range checked during migration. Do not silently downgrade an existing verification tool to add linting.

Use ESLint for JavaScript (`eslint.config.mjs#rules`), Prettier for supported source formatting and the existing compiler for TypeScript. Limitation: this migration does not add a separate TypeScript ESLint rule set. Reconsider when a parser supports the repository's compiler.

Decision: agent: gpt-6.1-sol, high, Codex in T3 Code, 2026-12-10; preserves existing gates and adds compatible checks without changing product behavior.
