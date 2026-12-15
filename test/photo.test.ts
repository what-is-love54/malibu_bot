import assert from "node:assert/strict";
import { mkdirSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { InputFile } from "grammy";
import type { Message } from "grammy/types";
import { rememberUploadedPhoto, resolvePhoto } from "../src/utils/photo.js";

const photosDir = process.env.PHOTOS_DIR!;

function addPhoto(name: string): string {
  const path = join(photosDir, name);
  writeFileSync(path, "fake image");
  return path;
}

function sentPhoto(...fileIds: string[]): Message {
  return { photo: fileIds.map((file_id) => ({ file_id })) } as unknown as Message;
}

describe("resolvePhoto", () => {
  it("returns nothing for an empty value", () => {
    assert.equal(resolvePhoto(undefined), undefined);
    assert.equal(resolvePhoto(""), undefined);
  });

  it("passes URLs and file_ids through", () => {
    assert.equal(resolvePhoto("https://example.com/a.jpg"), "https://example.com/a.jpg");
    assert.equal(resolvePhoto("AgACAgIAAxkBAAI"), "AgACAgIAAxkBAAI");
  });

  it("uploads an existing local file", () => {
    addPhoto("local.jpg");
    assert.ok(resolvePhoto("local.jpg") instanceof InputFile);
  });

  it("does not treat a folder as a photo", () => {
    mkdirSync(join(photosDir, "folder"));
    assert.equal(resolvePhoto("folder"), "folder");
  });
});

describe("rememberUploadedPhoto", () => {
  it("reuses the file_id of the largest size after the first upload", () => {
    addPhoto("cached.jpg");
    const upload = resolvePhoto("cached.jpg");
    assert.ok(upload instanceof InputFile);

    rememberUploadedPhoto(upload, sentPhoto("small-id", "large-id"));
    assert.equal(resolvePhoto("cached.jpg"), "large-id");
  });

  it("uploads again after the file on disk is replaced", () => {
    const path = addPhoto("replaced.jpg");
    const upload = resolvePhoto("replaced.jpg") as InputFile;
    rememberUploadedPhoto(upload, sentPhoto("old-id"));

    const later = new Date(Date.now() + 60_000);
    utimesSync(path, later, later);
    assert.ok(resolvePhoto("replaced.jpg") instanceof InputFile);
  });

  it("ignores edits that returned no message and photos that were not uploaded from disk", () => {
    addPhoto("edited.jpg");
    const upload = resolvePhoto("edited.jpg") as InputFile;
    rememberUploadedPhoto(upload, true);
    rememberUploadedPhoto("https://example.com/a.jpg", sentPhoto("url-id"));

    assert.ok(resolvePhoto("edited.jpg") instanceof InputFile);
  });
});
