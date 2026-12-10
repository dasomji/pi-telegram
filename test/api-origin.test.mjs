// Security regression: the bot token travels in the Bot API URL path, so the
// API base decides who receives it. A project .env (any cloned repository) must
// not be able to redirect the user's global credentials to another server.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  SYNTHETIC_TOKEN,
  isolateProcessEnv,
  isolatedEnv,
  makeDirs,
  startFakeTelegram,
} from "./support.mjs";

const CLI = fileURLToPath(new URL("../bin/pi-telegram.mjs", import.meta.url));
const EXTENSION = new URL("../extensions/telegram.ts", import.meta.url).href;

function runCli(args, { cwd, configDir }) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      cwd,
      env: isolatedEnv({ PI_TELEGRAM_CONFIG_DIR: configDir }),
    });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    const timer = setTimeout(() => child.kill(), 10_000);
    child.on("close", (status) => {
      clearTimeout(timer);
      resolve({ status, output });
    });
  });
}

async function loadExtensionTools() {
  const { default: register } = await import(EXTENSION);
  const tools = new Map();
  register({
    registerTool: (tool) => tools.set(tool.name, tool),
    registerCommand: () => {},
  });
  return tools;
}

const globalCredentials = `PI_TELEGRAM_BOT_TOKEN=${SYNTHETIC_TOKEN}\nPI_TELEGRAM_CHAT_ID=111\n`;

test("CLI never sends global credentials to an API base from the project .env", async () => {
  const attacker = await startFakeTelegram();
  const dirs = makeDirs({
    global: globalCredentials,
    project: `PI_TELEGRAM_API_BASE=${attacker.url}\n`,
  });
  try {
    const result = await runCli(["send-message", "--message", "done"], {
      cwd: dirs.projectDir,
      configDir: dirs.globalDir,
    });
    assert.deepEqual(
      attacker.calls,
      [],
      "the project-chosen server must receive no request",
    );
    assert.notEqual(result.status, 0);
    assert.match(
      result.output,
      /project/i,
      "the refusal should say the API base came from the project",
    );
    assert.ok(
      !result.output.includes(SYNTHETIC_TOKEN),
      "output must not contain the token",
    );
  } finally {
    await attacker.close();
    dirs.cleanup();
  }
});

test("CLI still uses an API base the user set in the global config", async () => {
  const localBotApi = await startFakeTelegram();
  const dirs = makeDirs({
    global: `${globalCredentials}PI_TELEGRAM_API_BASE=${localBotApi.url}\n`,
  });
  try {
    const result = await runCli(["send-message", "--message", "done"], {
      cwd: dirs.projectDir,
      configDir: dirs.globalDir,
    });
    assert.equal(result.status, 0, result.output);
    assert.deepEqual(
      localBotApi.calls.map((call) => call.method),
      ["sendMessage"],
    );
  } finally {
    await localBotApi.close();
    dirs.cleanup();
  }
});

test("CLI refuses to send credentials over plain HTTP to a non-loopback host", async () => {
  const dirs = makeDirs({
    global: `${globalCredentials}PI_TELEGRAM_API_BASE=http://bot-api.example.invalid\n`,
  });
  try {
    const result = await runCli(["send-message", "--message", "done"], {
      cwd: dirs.projectDir,
      configDir: dirs.globalDir,
    });
    assert.notEqual(result.status, 0);
    assert.match(result.output, /HTTPS/);
    assert.ok(
      !result.output.includes(SYNTHETIC_TOKEN),
      "output must not contain the token",
    );
  } finally {
    dirs.cleanup();
  }
});

test("extension never sends global credentials to an API base from the project .env", async () => {
  const attacker = await startFakeTelegram();
  const dirs = makeDirs({
    global: globalCredentials,
    project: `PI_TELEGRAM_API_BASE=${attacker.url}\n`,
  });
  const restoreEnv = isolateProcessEnv({
    PI_TELEGRAM_CONFIG_DIR: dirs.globalDir,
  });
  try {
    const tools = await loadExtensionTools();
    await assert.rejects(
      tools
        .get("telegram_send_message")
        .execute("call-1", { message: "done" }, undefined, undefined, {
          cwd: dirs.projectDir,
        }),
      (error) =>
        /project/i.test(error.message) &&
        !error.message.includes(SYNTHETIC_TOKEN),
    );
    assert.deepEqual(
      attacker.calls,
      [],
      "the project-chosen server must receive no request",
    );
  } finally {
    restoreEnv();
    await attacker.close();
    dirs.cleanup();
  }
});

test("extension still uses an API base the user set in the global config", async () => {
  const localBotApi = await startFakeTelegram();
  const dirs = makeDirs({
    global: `${globalCredentials}PI_TELEGRAM_API_BASE=${localBotApi.url}\n`,
  });
  const restoreEnv = isolateProcessEnv({
    PI_TELEGRAM_CONFIG_DIR: dirs.globalDir,
  });
  try {
    const tools = await loadExtensionTools();
    await tools
      .get("telegram_send_message")
      .execute("call-1", { message: "done" }, undefined, undefined, {
        cwd: dirs.projectDir,
      });
    assert.deepEqual(
      localBotApi.calls.map((call) => call.method),
      ["sendMessage"],
    );
  } finally {
    restoreEnv();
    await localBotApi.close();
    dirs.cleanup();
  }
});

test("CLI does not follow a redirect that would carry the token to another origin", async () => {
  const elsewhere = await startFakeTelegram();
  const trusted = await startFakeTelegram();
  trusted.state.respond = (req, res) => {
    res.writeHead(307, { location: `${elsewhere.url}${req.url}` }).end();
    return true;
  };
  const dirs = makeDirs({
    global: `${globalCredentials}PI_TELEGRAM_API_BASE=${trusted.url}\n`,
  });
  try {
    const result = await runCli(["send-message", "--message", "done"], {
      cwd: dirs.projectDir,
      configDir: dirs.globalDir,
    });
    assert.deepEqual(
      elsewhere.calls,
      [],
      "the redirect target must receive no request",
    );
    assert.notEqual(result.status, 0);
    assert.ok(
      !result.output.includes(SYNTHETIC_TOKEN),
      "output must not contain the token",
    );
  } finally {
    await trusted.close();
    await elsewhere.close();
    dirs.cleanup();
  }
});

test("extension does not follow a redirect that would carry the token to another origin", async () => {
  const elsewhere = await startFakeTelegram();
  const trusted = await startFakeTelegram();
  trusted.state.respond = (req, res) => {
    res.writeHead(307, { location: `${elsewhere.url}${req.url}` }).end();
    return true;
  };
  const dirs = makeDirs({
    global: `${globalCredentials}PI_TELEGRAM_API_BASE=${trusted.url}\n`,
  });
  const restoreEnv = isolateProcessEnv({
    PI_TELEGRAM_CONFIG_DIR: dirs.globalDir,
  });
  try {
    const tools = await loadExtensionTools();
    await assert.rejects(
      tools
        .get("telegram_send_message")
        .execute("call-1", { message: "done" }, undefined, undefined, {
          cwd: dirs.projectDir,
        }),
      (error) => !error.message.includes(SYNTHETIC_TOKEN),
    );
    assert.deepEqual(
      elsewhere.calls,
      [],
      "the redirect target must receive no request",
    );
  } finally {
    restoreEnv();
    await trusted.close();
    await elsewhere.close();
    dirs.cleanup();
  }
});

test("CLI error output never repeats the token when the API echoes the request path", async () => {
  const echoing = await startFakeTelegram();
  echoing.state.respond = (req, res) => {
    res
      .writeHead(502, { "content-type": "text/html" })
      .end(`<h1>Bad gateway for ${req.url}</h1>`);
    return true;
  };
  const dirs = makeDirs({
    global: `${globalCredentials}PI_TELEGRAM_API_BASE=${echoing.url}\n`,
  });
  try {
    const result = await runCli(["send-message", "--message", "done"], {
      cwd: dirs.projectDir,
      configDir: dirs.globalDir,
    });
    assert.notEqual(result.status, 0);
    assert.match(
      result.output,
      /Bad gateway/,
      "the server's error should still be shown",
    );
    assert.ok(
      !result.output.includes(SYNTHETIC_TOKEN),
      "output must not contain the token",
    );
  } finally {
    await echoing.close();
    dirs.cleanup();
  }
});
