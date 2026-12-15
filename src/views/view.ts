import type { InlineKeyboard, InputFile } from "grammy";

/** Telegram limits, counted on the visible text (see visibleLength). */
export const MESSAGE_TEXT_LIMIT = 4096;
export const PHOTO_CAPTION_LIMIT = 1024;

/** A single bot screen: message text, its buttons and an optional photo. */
export interface View {
  text: string;
  keyboard: InlineKeyboard;
  photo?: string | InputFile;
}
