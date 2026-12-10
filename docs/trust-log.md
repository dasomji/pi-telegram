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

## 2026-12-10 · Kitchen contract v5 migration

- Case: bring the repo to kitchen contract v5 (agent docs, verification toolbox, trust log); no deployment.
- Proposal: the agent's migration gap list and the verification toolbox listed in the PR.
- Decision: Daniel, "Alle aktiven jetzt" (migrate all active repos now), "Pauschal, Abweichungen im PR" (accept each proposed toolbox, objections in the PR) and "Du, nach CI + Review" (the orchestrating agent merges after green CI and a clean cross-family review); T3 thread of 2026-12-10.
- Scope: this migration PR; merged by the orchestrating agent after green CI on the head, a clean cross-family review with nothing weakened, and the deploy check afterwards.
- Rule: none.
- Link: https://github.com/dasomji/pi-telegram/pull/4

## 2026-12-10 · User runtime storage

- Case: preserve runtime bot credentials and user output behavior without making public CLI users depend on maintainer infrastructure.
- Proposal: agent; apply S1 only to Daniel-owned developer/CI secrets and D2 only to owned product storage.
- Decision: Daniel, "Nutzer-Sache, n.a."; DECISIONS.md items 10+11 in the migration T3 thread of 2026-12-10.
- Scope: this migration PR; runtime inputs and outputs belong to the user.
- Rule: none.
- Link: https://github.com/dasomji/pi-telegram/pull/4
