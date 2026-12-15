import type { Bot } from "grammy";
import { texts } from "../texts.js";

/** Catch-all handlers. Must be registered after every other handler. */
export function registerFallback(bot: Bot): void {
  // Buttons from outdated messages: stop the loading spinner on the client
  bot.on("callback_query:data", (ctx) => ctx.answerCallbackQuery());

  // Only in private chats: in a group the bot would otherwise answer every message
  bot.chatType("private").on("message", (ctx) => ctx.reply(texts.fallback));
}
