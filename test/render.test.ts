import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { type Context, GrammyError, InlineKeyboard, InputFile } from "grammy";
import { render } from "../src/render.js";
import { resolvePhoto } from "../src/utils/photo.js";
import type { View } from "../src/views/index.js";

type Method = "editMessageText" | "editMessageMedia" | "reply" | "replyWithPhoto" | "deleteMessage";

function telegramError(description: string): GrammyError {
  return new GrammyError(
    `Call failed (${description})`,
    { ok: false, error_code: 400, description },
    "test",
    {},
  );
}

/**
 * A minimal stand-in for a grammY context that records which Bot API calls were made.
 * `message` is the message the pressed button belongs to; omit it for a typed command.
 */
function fakeContext(options: {
  message?: object;
  failures?: Partial<Record<Method, Error>>;
  replies?: Partial<Record<Method, unknown>>;
}) {
  const calls: Method[] = [];
  const method = (name: Method) => async () => {
    calls.push(name);
    const failure = options.failures?.[name];
    if (failure) throw failure;
    return options.replies?.[name] ?? true;
  };

  const ctx = {
    callbackQuery: options.message ? { message: options.message } : undefined,
    editMessageText: method("editMessageText"),
    editMessageMedia: method("editMessageMedia"),
    reply: method("reply"),
    replyWithPhoto: method("replyWithPhoto"),
    deleteMessage: method("deleteMessage"),
  };
  return { ctx: ctx as unknown as Context, calls };
}

const textMessage = { message_id: 1, text: "old" };
const photoMessage = { message_id: 1, photo: [{ file_id: "old" }] };
const textView: View = { text: "menu", keyboard: new InlineKeyboard() };
const photoView: View = { ...textView, photo: "photo-id" };

describe("render", () => {
  it("sends a new message for a typed command", async () => {
    const { ctx, calls } = fakeContext({});
    await render(ctx, textView);
    assert.deepEqual(calls, ["reply"]);
  });

  it("edits text in place from a button", async () => {
    const { ctx, calls } = fakeContext({ message: textMessage });
    await render(ctx, textView);
    assert.deepEqual(calls, ["editMessageText"]);
  });

  it("edits a photo in place from a button", async () => {
    const { ctx, calls } = fakeContext({ message: photoMessage });
    await render(ctx, photoView);
    assert.deepEqual(calls, ["editMessageMedia"]);
  });

  it("treats a double tap as done", async () => {
    const { ctx, calls } = fakeContext({
      message: textMessage,
      failures: { editMessageText: telegramError("Bad Request: message is not modified") },
    });
    await render(ctx, textView);
    assert.deepEqual(calls, ["editMessageText"]);
  });

  it("sends the new message before deleting the old one when the type changes", async () => {
    const { ctx, calls } = fakeContext({ message: textMessage });
    await render(ctx, photoView);
    assert.deepEqual(calls, ["replyWithPhoto", "deleteMessage"]);
  });

  it("falls back to text when Telegram rejects the photo", async (t) => {
    t.mock.method(console, "error", () => {});
    const { ctx, calls } = fakeContext({
      message: textMessage,
      failures: { replyWithPhoto: telegramError("Bad Request: wrong file identifier") },
    });
    await render(ctx, photoView);
    assert.deepEqual(calls, ["replyWithPhoto", "reply", "deleteMessage"]);
  });

  it("falls back to text when editing to a broken photo fails", async (t) => {
    t.mock.method(console, "error", () => {});
    const brokenPhoto = telegramError("Bad Request: wrong file identifier");
    const { ctx, calls } = fakeContext({
      message: photoMessage,
      failures: { editMessageMedia: brokenPhoto, replyWithPhoto: brokenPhoto },
    });
    await render(ctx, photoView);
    assert.deepEqual(calls, ["editMessageMedia", "replyWithPhoto", "reply", "deleteMessage"]);
  });

  it("keeps the old message when nothing could be sent", async (t) => {
    t.mock.method(console, "error", () => {});
    const offline = new Error("network down");
    const { ctx, calls } = fakeContext({
      message: textMessage,
      failures: { replyWithPhoto: offline, reply: offline },
    });
    await assert.rejects(render(ctx, photoView), offline);
    assert.ok(!calls.includes("deleteMessage"));
  });

  it("does not fail when the old message is already gone", async () => {
    const { ctx } = fakeContext({
      message: textMessage,
      failures: { deleteMessage: telegramError("Bad Request: message to delete not found") },
    });
    await render(ctx, photoView);
  });

  it("remembers the file_id of a photo uploaded from disk", async () => {
    writeFileSync(join(process.env.PHOTOS_DIR!, "render.jpg"), "fake image");
    const upload = resolvePhoto("render.jpg");
    assert.ok(upload instanceof InputFile);

    const { ctx } = fakeContext({
      replies: { replyWithPhoto: { message_id: 2, photo: [{ file_id: "uploaded-id" }] } },
    });
    await render(ctx, { ...textView, photo: upload });

    assert.equal(resolvePhoto("render.jpg"), "uploaded-id");
  });
});
