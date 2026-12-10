# Verification toolbox

Wrappers use `scripts/check.mjs`: one result line, full diagnostic output under ignored `.kitchen/logs/`. Failures print logs in CI and upload artifacts (`.github/workflows/check.yml#check`). Underlying checks print ordinary diagnostics into that log.

| Command              | Coverage                                                                                                  | Rough warm runtime / output | Recommended                                           |
| -------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------- |
| `npm run check:fast` | Changed-file Prettier and JavaScript ESLint, full TypeScript, all retained assertions, all doc references | 5–30 s / one line plus log  | Each commit; full-suite fallback for this small suite |
| `npm run check:full` | Whole-repository formatting/lint, all fast coverage and package dry run                                   | 10–60 s / one line plus log | Handoff and Ubuntu CI                                 |
| `npm run typecheck`  | TypeScript project (`tsconfig.json#compilerOptions`)                                                      | 2–10 s / diagnostics        | Extension changes                                     |
| `npm test`           | API-origin/redirect/error redaction, config permissions, setup recipient and symlink invocation (`test/`) | 1–10 s / test assertions    | Config/send/entrypoint changes                        |
| `npm pack --dry-run` | Published allowlist (`package.json#files`)                                                                | 1–5 s / file list           | Release preparation; full wrapper                     |

Selection and commands: `scripts/check.mjs`; lint rules: `eslint.config.mjs#rules`. References: byte-identical kitchen `scripts/check_refs.py#main`, including README explicitly. No separate journey placeholder is declared. TypeScript uses the existing compiler checks; adding a parser that requires downgrading that compiler is out of scope (see [ADR 0002](../adr/0002-preserve-typescript-compiler.md)).

Install with `npm run hooks:install` (`scripts/install_hooks.py#main`). `scripts/hook.py#snapshot` checks staged bytes in a disposable shared Git clone, preserving history for reference checks, and chains both default and previously configured hooks. Reconcile partially staged dependency manifests before testing; installed dependencies belong to the worktree. The user's index/worktree are not stashed or rewritten, and hook logs are copied back before cleanup.

## Runtime storage and Phase applicability

Daniel, 2026-12-10: “Nutzer-Sache, n.a.” Bot tokens in user dotenv files, user configuration and runtime files belong to the user, so S1/D2 do not apply to them (`extensions/telegram.ts#writeDotEnvValues`, `bin/pi-telegram.mjs#writeDotEnvValues`). Public setup behavior remains unchanged. No developer/CI secret names were returned by the repository's Actions inventory; publication uses a workflow identity permission rather than a stored npm token (`.github/workflows/publish.yml#permissions`). S1 is therefore n.a.; no Phase app or linkage is needed for this migration. A future maintainer-owned secret must use Phase. Original user config and runtime stores were not inspected, moved or deleted.

## Coverage limits and release boundary

The fake Telegram API and synthetic config isolate tests from real accounts (`test/support.mjs#startFakeTelegram`, `test/support.mjs#isolatedEnv`). No automated live Pi host or real Telegram delivery is declared: a live send reaches an external recipient and needs explicit sending authorization. A CLI dry run establishes validation only, not delivery. A manual Pi load/reload check remains a coverage limit. Web/device journeys, database migrations, app-account seeds and web-service boot checks are inapplicable to this in-process extension/CLI.

S2 is n.a. for the user-hosted package. The existing npm workflow publishes only on version tags (`.github/workflows/publish.yml#on`); merging this PR does not publish. A future tag/public release needs Daniel's per-release approval. No tag or npm publish is performed by this migration.
