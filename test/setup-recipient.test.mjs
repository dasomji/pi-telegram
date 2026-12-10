// Security regression: /setup-telegram-token must save the chat of the person
// running setup, not whoever messaged the bot last. Anyone who knows the bot's
// username can message it, so the setup binds discovery to a one-time code.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  SYNTHETIC_TOKEN,
  isolateProcessEnv,
  makeDirs,
  startFakeTelegram,
} from "./support.mjs";

const EXTENSION = new URL("../extensions/telegram.ts", import.meta.url).href;
const OWNER_CHAT = 111;
const STRANGER_CHAT = 999;

async function loadSetupCommand() {
  const { default: register } = await import(EXTENSION);
  const commands = new Map();
  register({
    registerTool: () => {},
    registerCommand: (name, command) => commands.set(name, command),
  });
  return commands.get("setup-telegram-token");
}

function message(updateId, chatId, text) {
  return {
    update_id: updateId,
    message: {
      message_id: updateId,
      text,
      chat: { id: chatId, type: "private" },
    },
  };
}

/**
 * Runs setup with a fake Pi UI. `updatesFor(code)` builds what getUpdates returns,
 * given the one-time code the setup prompt showed (or undefined if it showed none).
 */
async function runSetup(updatesFor) {
  const telegram = await startFakeTelegram();
  const dirs = makeDirs({ global: `PI_TELEGRAM_API_BASE=${telegram.url}\n` });
  const restoreEnv = isolateProcessEnv({
    PI_TELEGRAM_CONFIG_DIR: dirs.globalDir,
  });
  try {
    const setup = await loadSetupCommand();
    let inputs = 0;
    const ui = {
      notify: () => {},
      input: async (prompt) => {
        inputs += 1;
        if (inputs === 1) return SYNTHETIC_TOKEN;
        const code = prompt.match(/\/start ([A-Za-z0-9_-]+)/)?.[1];
        telegram.state.updates = updatesFor(code);
        return "";
      },
    };
    await setup.handler("", { hasUI: true, cwd: dirs.projectDir, ui });
    const savedConfig = readFileSync(join(dirs.globalDir, ".env"), "utf8");
    const savedChatId =
      savedConfig.match(/^PI_TELEGRAM_CHAT_ID=(.*)$/m)?.[1] ?? "";
    const sentTo = telegram.calls
      .filter((call) => call.method === "sendMessage")
      .map((call) => String(call.body.chat_id));
    return { savedChatId, sentTo };
  } finally {
    restoreEnv();
    await telegram.close();
    dirs.cleanup();
  }
}

test("setup saves the chat that sent the one-time code, not the newest chat", async () => {
  const result = await runSetup((code) => [
    message(1, OWNER_CHAT, `/start ${code ?? "no-code-shown"}`),
    message(2, STRANGER_CHAT, "/start"),
  ]);
  assert.equal(result.savedChatId, String(OWNER_CHAT));
  assert.deepEqual(result.sentTo, [String(OWNER_CHAT)]);
});

test("setup saves no chat and sends nothing when no chat sent the one-time code", async () => {
  const result = await runSetup(() => [
    message(1, STRANGER_CHAT, "hello world"),
  ]);
  assert.equal(result.savedChatId, "");
  assert.deepEqual(result.sentTo, []);
});
