# 0001: Keep extension and CLI surfaces

## Context and decision

Retain both surfaces: semantic extension tools suit Pi sessions in which those tools are already loaded; the CLI serves scripts and clients where they are intentionally absent (`package.json#pi`, `package.json#bin`, `extensions/telegram.ts`, `bin/pi-telegram.mjs#main`). Eliminating either surface would discard a useful entry point. Shared implementation extraction remains a separate refactor, not part of this migration.

Documentation extraction decided by agent: gpt-6.1-sol, high, Codex in T3 Code, 2026-12-10. Original experiment author is not separately attributed. Source: [2026-07-09 experiment](https://github.com/dasomji/pi-telegram/blob/e23f6ef12cae43257dce8f35e28d11321b943a29/docs/cli-vs-extension-experiment.md).

## Historical findings and limits

The July 9 experiment's first run was invalid: an explicit child-tool allowlist omitted the Telegram tools, while the CLI child had a direct executable path. The rerun verified both surfaces were available; both succeeded. The direct-tool child used one semantic call plus an artifact write. The CLI child needed help/discovery, a shell send, an artifact write and validation.

| Child transcript metric | Tool path | CLI path |
| ----------------------- | --------: | -------: |
| Transcript bytes        |    26,260 |   39,749 |
| Assistant messages      |         3 |        5 |
| Tool calls              |         2 |        4 |
| Tool results            |         2 |        4 |
| Usage input tokens      |    14,262 |   29,815 |
| Usage output tokens     |     1,122 |    1,409 |
| Usage cache-read tokens |    26,112 |   39,936 |
| Reported child cost     |  0.118026 | 0.211313 |

Limitation: historical child usage excludes the parent session's baseline schema cost. It is not a present-day price, cross-model comparison or general token-efficiency guarantee. Raw transient transcripts/artifact paths are not retained; the original experiment remains accessible in git history above. The CLI may still save baseline context when extension schemas are not loaded.

## Availability gotchas

Historically, global delegate/worker allowlists in the Pi agent settings prevented otherwise installed extension tools from reaching a child. Adding the message/image/audio tools to those lists and inspecting the resulting child tool list resolved availability. Limitation: those old host settings and inspection commands are historical observations, not repository-enforced host setup instructions. Fair comparisons must first establish both paths are available.

The npm binary initially existed only in Pi's private npm installation. A local-bin symlink exposed an entrypoint bug: a real-path equality guard silently skipped the CLI when called through a symlink. Version 0.1.7 invoked main unconditionally. The retained installer is `scripts/link-cli.mjs#linkCli`; the regression is covered by `test/cli-entrypoint.test.mjs`.

## Reconciled follow-ups

1. PATH setup is implemented/documented by `scripts/link-cli.mjs#linkCli` and README CLI guidance; no manual host symlink is installed by this migration.
2. A generic child-tool opt-in convention belongs to the host/subagent package. Limitation: no such convention is implemented here; keep this as an open host-level design idea, not a local setup requirement.
3. The repository has an automated harness; this migration adds the previously suggested symlink invocation regression (`test/cli-entrypoint.test.mjs`).
4. Config/send duplication still exists (`extensions/telegram.ts#resolveConfig`, `bin/pi-telegram.mjs#resolveConfig`). Shared extraction remains open; it would need to preserve API-origin, redaction, permissions and recipient tests.
