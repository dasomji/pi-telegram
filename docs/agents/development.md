# Development

Use the Node release selected by `.github/workflows/check.yml#check` and Python 3 for reference checking and the staged hook.

```sh
npm ci --ignore-scripts
npm run hooks:install
npm run check:fast
```

Skipping installation lifecycle scripts in the development/CI setup avoids writing the checkout's convenience link into the developer's home. The normal public postinstall remains intact (`package.json#postinstall`, `scripts/link-cli.mjs#linkCli`). To exercise it, use a temporary home; never replace the installed global command during checkout verification.

Inside this checkout, `.pi/settings.json#packages` suppresses the installed npm resources and loads the package root. Use project trust and reload to load that configuration. Host credentials and installation state belong to the user; no global Pi configuration is changed by this migration. Limitation: a live Pi TUI reload journey is manual and not established by the automated suite.

For availability diagnosis, first run `node bin/pi-telegram.mjs --help`; `test/cli-entrypoint.test.mjs` exercises the symlink and a synthetic dry run. Verify that a child actually exposes Telegram tools before comparing extension and CLI behavior; the historical allowlist issue and its limits are in [ADR 0001](../adr/0001-extension-and-cli.md#availability-gotchas). Use the host's supported tool-inspection interface; a repository package cannot control a caller's allowlist.

No database, migrations or dev/test account seeds apply to this package (`package.json#pi`). Use local synthetic fixtures from `test/support.mjs#isolatedEnv` for automated work; a real send needs the user's explicit request. Preserve the upgrade/recovery instructions in README.

## Dependency security follow-up

Dated observation, 2026-12-10: the inherited Pi development/peer graph has open dependency advisories, including cross-spawn and the Pi agent package (`package-lock.json#cross-spawn`, `package-lock.json#pi-coding-agent`). No original locked package version is changed by this migration. The baseline/current audit comparison is recorded in the PR evidence; it introduces no newly advised package. Limitation: this migration does not remediate those inherited advisories or claim a clean dependency audit. Updating the host dependency graph remains follow-up work for Daniel; no ticket is created here.
