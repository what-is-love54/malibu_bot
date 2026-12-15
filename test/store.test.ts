import assert from "node:assert/strict";
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { createMenuStore } from "../src/menu/store.js";
import { makeMenu } from "./helpers.js";

describe("createMenuStore", () => {
  let path: string;
  let mtime: number;
  let logError: ReturnType<typeof mock.method>;

  /** Writes the file with a strictly increasing mtime, so every write counts as a change. */
  function write(content: unknown): void {
    writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content));
    mtime += 10;
    utimesSync(path, mtime, mtime);
  }

  beforeEach(() => {
    path = join(mkdtempSync(join(tmpdir(), "menu-bot-store-")), "menu.json");
    mtime = Math.floor(Date.now() / 1000);
    mock.method(console, "log", () => {});
    logError = mock.method(console, "error", () => {});
  });

  afterEach(() => mock.restoreAll());

  it("loads the menu and caches it while the file is unchanged", () => {
    write(makeMenu({ title: "A" }));
    const getMenu = createMenuStore(path);

    const first = getMenu();
    assert.equal(first.title, "A");
    assert.equal(getMenu(), first);
  });

  it("reloads after the file changes", () => {
    write(makeMenu({ title: "A" }));
    const getMenu = createMenuStore(path);
    getMenu();

    write(makeMenu({ title: "B" }));
    assert.equal(getMenu().title, "B");
  });

  it("keeps the previous menu when the file becomes broken, and logs it once", () => {
    write(makeMenu({ title: "A" }));
    const getMenu = createMenuStore(path);
    getMenu();

    write("{ half-saved");
    assert.equal(getMenu().title, "A");
    assert.equal(getMenu().title, "A");
    assert.equal(logError.mock.callCount(), 1);

    write(makeMenu({ title: "C" }));
    assert.equal(getMenu().title, "C");
  });

  it("keeps the previous menu when the new version is invalid", () => {
    write(makeMenu({ title: "A" }));
    const getMenu = createMenuStore(path);
    getMenu();

    write({ ...makeMenu(), categories: "oops" });
    assert.equal(getMenu().title, "A");
  });

  it("keeps the previous menu while the file is briefly missing", () => {
    write(makeMenu({ title: "A" }));
    const getMenu = createMenuStore(path);
    getMenu();

    rmSync(path);
    assert.equal(getMenu().title, "A");

    write(makeMenu({ title: "B" }));
    assert.equal(getMenu().title, "B");
  });

  it("reads a file saved with a BOM by Windows Notepad", () => {
    write(`\uFEFF${JSON.stringify(makeMenu({ title: "BOM" }))}`);
    assert.equal(createMenuStore(path)().title, "BOM");
  });

  it("reads a file with Windows line endings", () => {
    write(JSON.stringify(makeMenu({ title: "CRLF" }), null, 2).replace(/\n/g, "\r\n"));
    assert.equal(createMenuStore(path)().title, "CRLF");
  });

  it("throws when there is no good version to fall back to", () => {
    assert.throws(() => createMenuStore(path)(), { code: "ENOENT" });

    write("not json");
    assert.throws(() => createMenuStore(path)(), SyntaxError);
  });
});
