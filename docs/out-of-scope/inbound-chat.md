# Inbound Telegram chat

The existing README declares notifications one-way from Pi to Telegram: no reply listener, webhook server or second Pi conversation. Keep that boundary so notifications do not become an independent chat host; the existing surfaces register sends and setup (`extensions/telegram.ts`, `bin/pi-telegram.mjs#main`).

Extraction decided by agent: gpt-6.1-sol, high, Codex in T3 Code, 2026-12-10. Limitation: the original author's separate decision record is unavailable; this documents the existing README boundary rather than inventing a historical approval.
