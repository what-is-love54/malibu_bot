import { type Context, GrammyError } from "grammy";
import { rememberUploadedPhoto } from "./utils/photo.js";
import type { View } from "./views/index.js";

function isNotModifiedError(error: unknown): boolean {
  return error instanceof GrammyError && error.description.includes("message is not modified");
}

function describeError(error: unknown): string {
  if (error instanceof GrammyError) return error.description;
  return error instanceof Error ? error.message : String(error);
}

/**
 * Tries to update the message the button belongs to. Telegram can only edit
 * text→text and photo→photo, so returns false when the message type has to change.
 */
async function tryEdit(ctx: Context, view: View): Promise<boolean> {
  const message = ctx.callbackQuery?.message;
  if (!message) return false;

  const isPhotoMessage = "photo" in message && Array.isArray(message.photo);

  try {
    if (view.photo && isPhotoMessage) {
      const edited = await ctx.editMessageMedia(
        { type: "photo", media: view.photo, caption: view.text, parse_mode: "HTML" },
        { reply_markup: view.keyboard },
      );
      rememberUploadedPhoto(view.photo, edited);
      return true;
    }
    if (!view.photo && !isPhotoMessage) {
      await ctx.editMessageText(view.text, { parse_mode: "HTML", reply_markup: view.keyboard });
      return true;
    }
  } catch (error) {
    // Double tap on the same button — nothing to change
    if (isNotModifiedError(error)) return true;
    // Any other edit failure (e.g. a very old message or a broken photo): fall back to sending a new one
  }
  return false;
}

/** Sends the view as a new message. A photo that Telegram rejects is dropped in favour of plain text. */
async function send(ctx: Context, view: View): Promise<void> {
  if (view.photo) {
    try {
      const sent = await ctx.replyWithPhoto(view.photo, {
        caption: view.text,
        parse_mode: "HTML",
        reply_markup: view.keyboard,
      });
      rememberUploadedPhoto(view.photo, sent);
      return;
    } catch (error) {
      console.error(`[render] could not send photo, showing text only: ${describeError(error)}`);
    }
  }
  await ctx.reply(view.text, { parse_mode: "HTML", reply_markup: view.keyboard });
}

/**
 * Shows a view. From a button press it edits the current message in place,
 * or replaces it when that is impossible, so the chat never fills up with old menus.
 */
export async function render(ctx: Context, view: View): Promise<void> {
  if (await tryEdit(ctx, view)) return;
  await send(ctx, view);
  // Delete the old message only once its replacement is on screen, so a failed send never leaves the chat empty
  if (ctx.callbackQuery?.message) await ctx.deleteMessage().catch(() => {});
}
