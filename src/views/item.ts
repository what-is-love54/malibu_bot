import { InlineKeyboard } from "grammy";
import { callbackData } from "../callback-data.js";
import { type Category, type Menu, type MenuItem, formatPrice } from "../menu/index.js";
import { texts } from "../texts.js";
import { escapeHtml, truncate, visibleLength } from "../utils/html.js";
import { resolvePhoto } from "../utils/photo.js";
import { MESSAGE_TEXT_LIMIT, PHOTO_CAPTION_LIMIT, type View } from "./view.js";

function itemText(menu: Menu, item: MenuItem, description: string | undefined): string {
  const details: string[] = [];
  if (item.weight) details.push(`⚖️ ${escapeHtml(item.weight)}`);
  if (item.price !== undefined) details.push(`💰 <b>${formatPrice(menu, item.price)}</b>`);

  const blocks = [`<b>${escapeHtml(item.name)}</b>`];
  if (description) blocks.push(escapeHtml(description));
  if (details.length > 0) blocks.push(details.join("\n"));
  return blocks.join("\n\n");
}

/** Item card: name, description, weight, price and an optional photo. */
export function itemView(menu: Menu, category: Category, item: MenuItem): View {
  const photo = resolvePhoto(item.photo);
  const limit = photo ? PHOTO_CAPTION_LIMIT : MESSAGE_TEXT_LIMIT;

  let text = itemText(menu, item, item.description);
  const overflow = visibleLength(text) - limit;
  if (overflow > 0 && item.description) {
    // Shorten the description so the card fits; the rest of the card is short and fixed
    text = itemText(menu, item, truncate(item.description, item.description.length - overflow));
  }

  const keyboard = new InlineKeyboard()
    .text(`⬅️ ${category.title}`, callbackData.category(category.id))
    .text(texts.home, callbackData.menu);

  return { text, keyboard, photo };
}
