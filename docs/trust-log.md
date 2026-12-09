# Trust log

Precedents (Daniel's decisions on proposals and permissions) and actions taken
under trust-register rules for this repository. Format and rules: the kitchen's
trust skill and ADR 0008.

## 2026-12-09 · Merge and publish security fix 0.1.9 (PR #2)
- Case: Fix for two security-sweep findings (HIGH: project `.env` API base could receive the user's bot token; MEDIUM: setup adopted the newest chat). Public npm package, user circle not in the trust register (unknown). No PR CI, so manual merge only (merge G5). Publishing 0.1.9 is public and cannot be unpublished; a leaked token would need rotation.
- Proposal: agent proposed merge and npm publish of 0.1.9 as Daniel's decision; cross-family reviewer tightened the consequence call ("judge merge and publish separately").
- Decision: Daniel, "ok, merge und publish 0.1.9"; T3 thread of this work, 2026-12-09.
- Scope: this PR (head as approved) and the npm publish of version 0.1.9 via tag `v0.1.9`, including its GitHub release notes.
- Rule: none (R1 covers dependency-only PRs).
- Link: https://github.com/dasomji/pi-telegram/pull/2
