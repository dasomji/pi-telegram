// Shared fixtures for the regression tests. Everything here is synthetic:
// no real bot token, chat id or Telegram server is ever used.
import { createServer } from "node:http";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const SYNTHETIC_TOKEN = "123456:synthetic-test-credential";

const CONFIG_ENV_NAMES = [
  "PI_TELEGRAM_BOT_TOKEN",
  "TELEGRAM_BOT_TOKEN",
  "PI_TELEGRAM_CHAT_ID",
  "TELEGRAM_CHAT_ID",
  "PI_TELEGRAM_API_BASE",
  "TELEGRAM_API_BASE",
  "PI_TELEGRAM_CONFIG_DIR",
];

/** The developer's own Telegram variables must never reach a test. */
export function isolatedEnv(overrides = {}) {
  const env = { ...process.env };
  for (const name of CONFIG_ENV_NAMES) delete env[name];
  return { ...env, ...overrides };
}

/** Applies isolatedEnv to this process (for in-process extension tests) and returns a restore function. */
export function isolateProcessEnv(overrides = {}) {
  const saved = Object.fromEntries(
    CONFIG_ENV_NAMES.map((name) => [name, process.env[name]]),
  );
  for (const name of CONFIG_ENV_NAMES) delete process.env[name];
  Object.assign(process.env, overrides);
  return () => {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
}

/** A global config directory and a separate project directory, each with an optional .env. */
export function makeDirs({ global = "", project = "" } = {}) {
  const root = mkdtempSync(join(tmpdir(), "pi-telegram-test-"));
  const globalDir = join(root, "global");
  const projectDir = join(root, "project");
  writeDotEnv(globalDir, global);
  writeDotEnv(projectDir, project);
  return {
    root,
    globalDir,
    projectDir,
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}

function writeDotEnv(dir, content) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, ".env"), content, { mode: 0o600 });
}

/**
 * A loopback stand-in for the Telegram Bot API. Records each call's method
 * and JSON body (never the token in the path). `updates` feeds getUpdates.
 */
export async function startFakeTelegram() {
  const calls = [];
  // `respond(req, res)` may answer a request itself (redirects, error pages) by returning true.
  const state = { updates: [], respond: undefined };
  const server = createServer((req, res) => {
    if (state.respond?.(req, res)) {
      calls.push({ method: req.url.split("/").pop(), body: {} });
      return;
    }
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      const method = req.url.split("/").pop();
      let body;
      try {
        body = JSON.parse(raw || "{}");
      } catch {
        body = {};
      }
      calls.push({ method, body });
      let result;
      if (method === "getMe")
        result = {
          id: 42,
          is_bot: true,
          first_name: "Test Bot",
          username: "test_bot",
        };
      else if (method === "getUpdates") result = state.updates;
      else
        result = {
          message_id: calls.length,
          chat: { id: body.chat_id, type: "private" },
        };
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ ok: true, result }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}`,
    calls,
    state,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
