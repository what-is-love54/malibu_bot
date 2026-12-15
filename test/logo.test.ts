import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { type Api, InputFile } from "grammy";
import { syncBotLogo } from "../src/logo.js";

describe("syncBotLogo", () => {
  let dir: string;
  let logoPath: string;
  let statePath: string;
  let uploads: unknown[];
  let failWith: Error | undefined;

  const api = {
    setMyProfilePhoto: async (photo: unknown) => {
      if (failWith) throw failWith;
      uploads.push(photo);
      return true;
    },
  } as unknown as Api;

  const sync = (botId = 1) => syncBotLogo(api, { logoPath, statePath, botId });

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "menu-bot-logo-"));
    logoPath = join(dir, "logo.jpeg");
    statePath = join(dir, ".logo-uploaded");
    uploads = [];
    failWith = undefined;
    mock.method(console, "log", () => {});
    mock.method(console, "error", () => {});
  });

  afterEach(() => mock.restoreAll());

  it("does nothing when there is no logo file", async () => {
    assert.equal(await sync(), false);
    assert.equal(uploads.length, 0);
  });

  it("uploads the logo as a static profile photo", async () => {
    writeFileSync(logoPath, "logo v1");
    assert.equal(await sync(), true);

    const [upload] = uploads as { type: string; photo: unknown }[];
    assert.equal(upload.type, "static");
    assert.ok(upload.photo instanceof InputFile);
  });

  it("does not upload the same logo again on restart", async () => {
    writeFileSync(logoPath, "logo v1");
    await sync();
    assert.equal(await sync(), false);
    assert.equal(uploads.length, 1);
  });

  it("uploads again when the logo or the bot changes", async () => {
    writeFileSync(logoPath, "logo v1");
    await sync();

    writeFileSync(logoPath, "logo v2");
    assert.equal(await sync(), true);
    assert.equal(await sync(2), true);
    assert.equal(uploads.length, 3);
  });

  it("does not throw or remember the logo when the upload fails", async () => {
    writeFileSync(logoPath, "logo v1");
    failWith = new Error("network down");

    assert.equal(await sync(), false);
    assert.equal(existsSync(statePath), false);

    failWith = undefined;
    assert.equal(await sync(), true);
  });
});
