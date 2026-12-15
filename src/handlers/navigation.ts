import type { Bot } from "grammy";
import { callbackData, callbackPattern } from "../callback-data.js";
import { findCategory, findItem, getMenu } from "../menu/index.js";
import { render } from "../render.js";
import { texts } from "../texts.js";
import { categoryView, itemView, mainView } from "../views/index.js";

/** Inline-button navigation: main menu → category (→ nested sections) → item. */
export function registerNavigation(bot: Bot): void {
  bot.callbackQuery(callbackData.menu, async (ctx) => {
    await ctx.answerCallbackQuery();
    await render(ctx, mainView(getMenu()));
  });

  bot.callbackQuery(callbackPattern.category, async (ctx) => {
    const menu = getMenu();
    const match = findCategory(menu, ctx.match[1]);

    // The button may come from an old message and point to something already removed
    if (!match) {
      await ctx.answerCallbackQuery({ text: texts.categoryNotFound });
      return render(ctx, mainView(menu));
    }

    await ctx.answerCallbackQuery();
    await render(ctx, categoryView(menu, match.category, match.parent));
  });

  bot.callbackQuery(callbackPattern.item, async (ctx) => {
    const menu = getMenu();
    const match = findCategory(menu, ctx.match[1]);
    const item = match && findItem(match.category, ctx.match[2]);

    if (!match || !item) {
      await ctx.answerCallbackQuery({ text: texts.itemUnavailable });
      return render(ctx, match ? categoryView(menu, match.category, match.parent) : mainView(menu));
    }

    await ctx.answerCallbackQuery();
    await render(ctx, itemView(menu, match.category, item));
  });
}
