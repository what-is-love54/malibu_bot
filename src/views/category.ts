import { InlineKeyboard } from "grammy";
import { callbackData } from "../callback-data.js";
import {
  type Category,
  type Menu,
  type MenuItem,
  formatPrice,
  visibleItems,
  visibleSubcategories,
} from "../menu/index.js";
import { texts } from "../texts.js";
import { chunk } from "../utils/array.js";
import { escapeHtml, truncate, visibleLength } from "../utils/html.js";
import { MESSAGE_TEXT_LIMIT, type View } from "./view.js";

const SUBCATEGORIES_PER_ROW = 2;

function itemButtonLabel(menu: Menu, item: MenuItem): string {
  return item.price === undefined ? item.name : `${item.name} — ${formatPrice(menu, item.price)}`;
}

function buildKeyboard(
  menu: Menu,
  category: Category,
  parent: Category | undefined,
): InlineKeyboard {
  const sectionButtons = visibleSubcategories(category).map((section) =>
    InlineKeyboard.text(section.title, callbackData.category(section.id)),
  );
  const itemButtons = visibleItems(category).map((item) => [
    InlineKeyboard.text(itemButtonLabel(menu, item), callbackData.item(category.id, item.id)),
  ]);
  // A nested section leads back to its parent, with a shortcut home; a top-level one leads home
  const navigation = parent
    ? [
        InlineKeyboard.text(`⬅️ ${parent.title}`, callbackData.category(parent.id)),
        InlineKeyboard.text(texts.home, callbackData.menu),
      ]
    : [InlineKeyboard.text(texts.backToMenu, callbackData.menu)];

  return InlineKeyboard.from([
    ...chunk(sectionButtons, SUBCATEGORIES_PER_ROW),
    ...itemButtons,
    navigation,
  ]);
}

/** The prompt under the title when the category has no text of its own. */
function defaultIntro(category: Category): string | undefined {
  if (visibleItems(category).length > 0) return texts.chooseItem;
  if (visibleSubcategories(category).length > 0) return texts.chooseSection;
  return undefined;
}

/**
 * Category screen: the title, its free text (an info page such as contacts or rules)
 * or a prompt, and buttons for nested sections and items. Items are listed only as
 * buttons — name and price are on the button, the rest is on the item card.
 * `parent` is the category this one is nested in, if any.
 */
export function categoryView(menu: Menu, category: Category, parent?: Category): View {
  const keyboard = buildKeyboard(menu, category, parent);
  const title = `<b>${escapeHtml(category.title)}</b>`;
  const intro = category.text ?? defaultIntro(category);
  if (!intro) return { text: title, keyboard };

  // Telegram's message limit; only a very long free text can reach it
  const overflow = visibleLength(`${title}\n\n${escapeHtml(intro)}`) - MESSAGE_TEXT_LIMIT;
  const body = overflow > 0 ? truncate(intro, intro.length - overflow) : intro;

  return { text: `${title}\n\n${escapeHtml(body)}`, keyboard };
}
