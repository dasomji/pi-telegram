# pi-telegram

One-way Telegram notifications for Pi agents.

This package gives Pi Telegram tools and a `telegram-notify` skill so you can say things like:

> When you're done with the job, send me a report via Telegram.

The integration is intentionally **agent → Telegram only**. It does not listen for Telegram replies, run a webhook, or turn Telegram into a second Pi chat thread.

## Install

Install from npm:

```bash
pi install npm:@wienerberliner/pi-telegram
```

Or try the local checkout while developing:

```bash
pi install /path/to/pi-telegram
```

For local development in this repository, `.pi/settings.json` loads the package root (`..`) after the project is trusted. Run `/trust` and `/reload` if Pi is already open.

## Setup

1. In Telegram, open [@BotFather](https://t.me/BotFather) and create a bot with `/newbot`.
2. Copy the bot token.
3. In Pi, run:

   ```text
   /setup-telegram-token
   ```

4. Paste the BotFather token into the secure Pi input prompt. This keeps the token out of the LLM chat transcript.
5. The command validates the token, saves it to a global Pi Telegram config file, and shows a one-time code: send `/start <code>` to the bot (or open the `t.me` link it shows, which sends the same message).
6. After you send the code, press Enter in Pi. The command reads Telegram `getUpdates`, saves the chat that sent this code globally, and sends a confirmation message to Telegram. Messages without the code are ignored, so a stranger who messages your bot at the same time cannot become the recipient (`chatWithSetupCode` in `extensions/telegram.ts`, tested in `test/setup-recipient.test.mjs`). If no chat sent the code, nothing is saved; run the command again.

The generated global config lives at:

```text
~/.pi/agent/pi-telegram/.env
```

It uses:

```env
PI_TELEGRAM_BOT_TOKEN=123456:your-bot-token
PI_TELEGRAM_CHAT_ID=123456789
```

The extension automatically reads the global config from `~/.pi/agent/pi-telegram/.env`, so all Pi sessions can use the same Telegram setup. A project-local `.env` in Pi's current working directory can override the global config for that project. Real environment variables override both, and the unprefixed names `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are supported. The API base is the exception: see [Configuration](#configuration).

## Upgrading to 0.1.9

Version 0.1.9 closes a security hole: the bot token is part of every Telegram request URL, so whoever runs the server behind the API base (`PI_TELEGRAM_API_BASE`) receives it. Up to 0.1.8, a project `.env` could set that API base, so opening a prepared repository in Pi could send your token to someone else's server. Each user's own token was at risk; the package itself never contained one.

**Most users need to do nothing.** If you never set `PI_TELEGRAM_API_BASE` or `TELEGRAM_API_BASE`, your token and chat id keep working and you do not need to run setup again.

If Telegram stops working after the update, find your error message below:

| Error message starts with | Why | What to do |
| --- | --- | --- |
| `Refusing to use PI_TELEGRAM_API_BASE/TELEGRAM_API_BASE from the project .env` | The `.env` of the project you opened sets an API base. That file comes with the repository, so it is no longer trusted with your token. | Delete the `PI_TELEGRAM_API_BASE` / `TELEGRAM_API_BASE` line from that project's `.env`; the default `https://api.telegram.org` is then used. If you really run your own Bot API server, set it once globally instead: `pi-telegram setup --api-base <url>`, or add the line to `~/.pi/agent/pi-telegram/.env`, or export it as an environment variable. If you did not put that line there yourself, treat the repository as suspicious. |
| `Telegram API base must use HTTPS` | Your API base uses plain `http://` on a host other than localhost, which would send the token unencrypted. | Change it to `https://…`. Plain `http://` is only accepted for `localhost`, `127.x.x.x` and `[::1]` (a local Bot API server). |
| `Telegram API … answered with a redirect` | The server behind your API base redirected the request. Following it would hand the token to the redirect target. | Set the API base to the final address directly. |
| `No Telegram chat sent /start <code>` (during `/setup-telegram-token`) | Setup now saves only the chat that sends the one-time code it shows, so a stranger messaging your bot cannot become the recipient. A plain `hello` is no longer enough. | Run `/setup-telegram-token` again and send exactly `/start <code>` to your bot, or tap the `t.me` link it shows. |

A project `.env` can still set `PI_TELEGRAM_BOT_TOKEN` and `PI_TELEGRAM_CHAT_ID`; only the API base moved to global-only.

## Usage

Ask Pi naturally:

```text
Run the test suite. When you're done, send me a report via Telegram.
```

```text
Send screenshots/final.png to me via Telegram with caption "Final screenshot".
```

```text
Send output/demo.m4a to Telegram as the demo audio.
```

```text
Build the Android debug APK and send it to me via Telegram.
```

## CLI

The package also installs a `pi-telegram` command for shell scripts, other agents, or contexts where loading Pi tools is not desirable.

```bash
pi-telegram send-message --message "Build finished" --silent
pi-telegram send-message --message-file ./report.txt --json
pi-telegram send-file --source ./app-release.apk --caption "Release APK" --json
pi-telegram send-image --source ./screenshot.png --caption "Final screenshot"
pi-telegram send-audio --source ./demo.m4a --title "Demo audio"
pi-telegram setup --bot-token-file ~/.secrets/pi-telegram-token --chat-id 123456789
printf '%s' "$BOT_TOKEN" | pi-telegram setup --bot-token-stdin --chat-id 123456789
pi-telegram config-path
```

CLI commands read the same configuration as the Pi extension:

1. Real environment variables.
2. Project-local `.env` in the current working directory.
3. Global `~/.pi/agent/pi-telegram/.env`.

Run `pi-telegram --help` for the full command list and options. The CLI also supports `--dry-run` for validation without sending.

When installed from npm, the package tries to create a convenience symlink at `~/.local/bin/pi-telegram`. It will not overwrite an existing non-`pi-telegram` command at that path. If `~/.local/bin` is not on your shell `PATH`, either add it or call the installed CLI directly with `node ~/.pi/agent/npm/node_modules/@wienerberliner/pi-telegram/bin/pi-telegram.mjs ...`.

## Tools

### `telegram_send_message`

Sends text to Telegram using the Bot API `sendMessage` method.

Parameters:

- `message` — text to send. Long messages are split into Telegram-sized chunks.
- `chat_id` — optional override for the configured chat id or `@channelusername`.
- `parse_mode` — optional `HTML`, `MarkdownV2`, or `Markdown`; omit for plain text.
- `disable_notification` — optional silent delivery.

### `telegram_send_image`

Sends an image/photo using the Bot API `sendPhoto` method.

Parameters:

- `source` — local image path, absolute image path, HTTP(S) URL, or Telegram `file_id`.
- `caption` — optional caption, max 1024 characters.
- `chat_id`, `parse_mode`, `disable_notification` — same as text messages.

Local image files are uploaded with `multipart/form-data`. Telegram's `sendPhoto` limit is 10 MB.

### `telegram_send_file`

Sends a general file/document using the Bot API `sendDocument` method. This is useful for Android APKs/AABs, logs, test reports, ZIPs, PDFs, and other build artifacts.

Parameters:

- `source` — local file path, absolute file path, HTTP(S) URL, or Telegram `file_id`.
- `caption` — optional caption, max 1024 characters.
- `filename` — optional display filename for local file uploads.
- `disable_content_type_detection` — optional; disables Telegram's server-side content type detection for uploaded files.
- `chat_id`, `parse_mode`, `disable_notification` — same as text messages.

Local files are uploaded with `multipart/form-data`. Telegram's public Bot API currently allows documents up to 50 MB. Sending documents by HTTP URL is more limited; prefer local file paths for arbitrary artifacts.

### `telegram_send_audio`

Sends an audio file using the Bot API `sendAudio` method.

Parameters:

- `source` — local audio path, absolute audio path, HTTP(S) URL, or Telegram `file_id`.
- `caption` — optional caption, max 1024 characters.
- `title` — optional track title.
- `performer` — optional performer/artist.
- `duration` — optional duration in seconds.
- `chat_id`, `parse_mode`, `disable_notification` — same as text messages.

Local audio files are uploaded with `multipart/form-data`. Telegram documents `sendAudio` for MP3/M4A music-player audio and currently allows files up to 50 MB.

## Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `PI_TELEGRAM_BOT_TOKEN` / `TELEGRAM_BOT_TOKEN` | yes | Bot token from BotFather. |
| `PI_TELEGRAM_CHAT_ID` / `TELEGRAM_CHAT_ID` | yes by default | Target chat id. Can be overridden per tool call with `chat_id`. |
| `PI_TELEGRAM_API_BASE` / `TELEGRAM_API_BASE` | no | Defaults to `https://api.telegram.org`. Only accepted from the environment or the global config, never from a project `.env`. Must use HTTPS; plain HTTP only on localhost (for a local Bot API server). |
| `PI_TELEGRAM_CONFIG_DIR` | no | Directory for the global Telegram `.env`. Defaults to `~/.pi/agent/pi-telegram`. |

Configuration precedence is: real environment variables, then project-local `.env`, then global `~/.pi/agent/pi-telegram/.env`. The `PI_TELEGRAM_*` name is looked up in all three places before the unprefixed `TELEGRAM_*` name, so for example a project `PI_TELEGRAM_API_BASE` wins over an environment `TELEGRAM_API_BASE` (`firstConfigEntry` in `extensions/telegram.ts` and `bin/pi-telegram.mjs`).

The bot token is part of every Bot API request URL, so whoever serves the API base receives it. A repository you open in Pi could otherwise point `PI_TELEGRAM_API_BASE` at its own server and collect your global token. Both the extension and the CLI therefore refuse to send any request when the effective API base comes from a project `.env`, and refuse non-HTTPS API bases outside localhost (`trustedApiBase` in `extensions/telegram.ts` and `bin/pi-telegram.mjs`, tested in `test/api-origin.test.mjs`). A project `.env` can still set the bot token and chat id.

## npm

Package page: <https://www.npmjs.com/package/@wienerberliner/pi-telegram>
