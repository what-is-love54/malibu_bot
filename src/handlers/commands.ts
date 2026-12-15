import { type Bot, Keyboard } from "grammy";
import { render } from "../render.js";
import { getMenu } from "../menu/index.js";
import { MENU_BUTTON, texts } from "../texts.js";
import { escapeHtml } from "../utils/html.js";
import { mainView } from "../views/index.js";

export const botCommands = [
  { command: "menu", description: texts.commands.menu },
  { command: "start", description: texts.commands.start },
];

export function registerCommands(bot: Bot): void {
  bot.command("start", async (ctx) => {
    const firstName = ctx.from?.first_name ? escapeHtml(ctx.from.first_name) : undefined;
    // Persistent reply keyboard, so the menu is always one tap away
    const replyKeyboard = new Keyboard().text(MENU_BUTTON).resized().persistent();

    await ctx.reply(texts.greeting(firstName), { parse_mode: "HTML", reply_markup: replyKeyboard });
    await render(ctx, mainView(getMenu()));
  });

  bot.command("menu", (ctx) => render(ctx, mainView(getMenu())));
  bot.hears(MENU_BUTTON, (ctx) => render(ctx, mainView(getMenu())));
}
