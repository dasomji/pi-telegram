# Glossary

- **Configuration layer:** environment, project dotenv or global dotenv used by `extensions/telegram.ts#loadConfigLayers` and `bin/pi-telegram.mjs#loadConfigLayers`.
- **Trusted API base:** destination accepted by `extensions/telegram.ts#trustedApiBase` and `bin/pi-telegram.mjs#trustedApiBase` before a credential-bearing request.
- **Setup code:** one-time value matching a Telegram chat to the interactive setup (`extensions/telegram.ts#chatWithSetupCode`).
- **Recipient:** chat selected by setup or explicitly configured for a send (`extensions/telegram.ts#validateChatAndParseMode`).
- **Extension tool / CLI:** Pi-hosted tools versus the shell entrypoint (`extensions/telegram.ts`, `bin/pi-telegram.mjs#main`).
