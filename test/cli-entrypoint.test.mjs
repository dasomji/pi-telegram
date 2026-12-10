import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { isolatedEnv, makeDirs, SYNTHETIC_TOKEN } from "./support.mjs";

test(
  "CLI symlink exposes help and validates a dry run without credentials in output",
  { skip: process.platform === "win32" },
  () => {
    const dirs = makeDirs();
    try {
      const link = join(dirs.root, "pi-telegram");
      symlinkSync(
        fileURLToPath(new URL("../bin/pi-telegram.mjs", import.meta.url)),
        link,
      );
      const env = isolatedEnv({
        PI_TELEGRAM_CONFIG_DIR: dirs.globalDir,
        PI_TELEGRAM_BOT_TOKEN: SYNTHETIC_TOKEN,
        PI_TELEGRAM_CHAT_ID: "123",
        // A call would fail locally; dry-run must not contact a real recipient.
        PI_TELEGRAM_API_BASE: "http://127.0.0.1:1",
      });
      const options = {
        cwd: dirs.projectDir,
        env,
        encoding: "utf8",
        timeout: 5000,
      };
      const help = spawnSync(process.execPath, [link, "--help"], options);
      assert.equal(help.status, 0, help.stderr);
      assert.match(help.stdout, /send-message/);
      const dryRun = spawnSync(
        process.execPath,
        [link, "send-message", "--message", "fixture", "--dry-run", "--json"],
        options,
      );
      assert.equal(dryRun.status, 0, dryRun.stderr);
      assert.deepEqual(JSON.parse(dryRun.stdout), {
        ok: true,
        dry_run: true,
        command: "send-message",
        chunks: 1,
        chars: 7,
        chat_configured: true,
      });
      assert.ok(
        !(help.stdout + help.stderr + dryRun.stdout + dryRun.stderr).includes(
          SYNTHETIC_TOKEN,
        ),
      );
    } finally {
      dirs.cleanup();
    }
  },
);
