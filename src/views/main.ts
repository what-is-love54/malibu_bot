import { InlineKeyboard } from "grammy";
import { callbackData } from "../callback-data.js";
import { type Menu, visibleCategories } from "../menu/index.js";
import { texts } from "../texts.js";
import { chunk } from "../utils/array.js";
import { escapeHtml } from "../utils/html.js";
import type { View } from "./view.js";

const CATEGORIES_PER_ROW = 2;

/** Main menu screen: venue title and a grid of category buttons. */
export function mainView(menu: Menu): View {
  const buttons = visibleCategories(menu).map((category) =>
    InlineKeyboard.text(category.title, callbackData.category(category.id)),
  );
  const keyboard = InlineKeyboard.from(chunk(buttons, CATEGORIES_PER_ROW));

  const lines = [`<b>${escapeHtml(menu.title)}</b>`];
  if (menu.subtitle) lines.push("", escapeHtml(menu.subtitle));
  lines.push("", texts.chooseCategory);

  return { text: lines.join("\n"), keyboard };
}
