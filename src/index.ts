import { autoRetry } from "@grammyjs/auto-retry";
import { Bot } from "grammy";
import { config } from "./config.js";
import { botCommands, registerHandlers } from "./handlers/index.js";
import { syncBotLogo } from "./logo.js";
import { getMenu } from "./menu/index.js";

// Fail fast on a missing or invalid menu.json instead of on the first user request
getMenu();

const bot = new Bot(config.botToken);
// Retry API calls on 429 (flood wait) and Telegram 5xx errors instead of failing the request.
// Waits longer than 30s are not retried, so a handler never hangs for minutes.
bot.api.config.use(autoRetry({ maxRetryAttempts: 3, maxDelaySeconds: 30 }));
registerHandlers(bot);

await bot.api.setMyCommands(botCommands);
await syncBotLogo(bot.api, {
  logoPath: config.logoPath,
  statePath: config.logoStatePath,
  // The numeric part of the token is the bot's id
  botId: Number(config.botToken.split(":")[0]),
});

const shutdown = () => bot.stop();
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

await bot.start({
  drop_pending_updates: config.dropPendingUpdates,
  onStart: (me) => console.log(`[bot] @${me.username} is running`),
});
