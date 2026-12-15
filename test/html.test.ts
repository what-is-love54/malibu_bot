import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { callbackData, callbackPattern } from "../src/callback-data.js";
import { chunk } from "../src/utils/array.js";
import { escapeHtml, truncate, visibleLength } from "../src/utils/html.js";

describe("escapeHtml", () => {
  it("escapes the characters Telegram HTML treats specially", () => {
    assert.equal(escapeHtml("<b>Tom & Jerry</b>"), "&lt;b&gt;Tom &amp; Jerry&lt;/b&gt;");
  });
});

describe("visibleLength", () => {
  it("ignores tags and counts entities as one character", () => {
    assert.equal(visibleLength("<b>A &amp; B</b> <i>&lt;3</i>"), "A & B <3".length);
  });
});

describe("truncate", () => {
  it("leaves short text alone", () => {
    assert.equal(truncate("abc", 3), "abc");
  });

  it("cuts to the limit including the ellipsis", () => {
    const result = truncate("hello world", 7);
    assert.equal(result, "hello…");
    assert.ok(result.length <= 7);
  });

  it("does not split an emoji", () => {
    // "ab" + 😀 (2 UTF-16 units) + "cd"; cutting at 3 units would split the emoji
    assert.equal(truncate("ab😀cd", 4), "ab…");
  });

  it("returns an empty string when nothing fits", () => {
    assert.equal(truncate("abc", 0), "");
  });
});

describe("chunk", () => {
  it("splits into rows", () => {
    assert.deepEqual(chunk([1, 2, 3], 2), [[1, 2], [3]]);
    assert.deepEqual(chunk([], 2), []);
  });
});

describe("callback data", () => {
  it("round-trips through the patterns", () => {
    assert.deepEqual(callbackPattern.category.exec(callbackData.category("coffee"))?.[1], "coffee");
    const match = callbackPattern.item.exec(callbackData.item("coffee", "latte"));
    assert.deepEqual([match?.[1], match?.[2]], ["coffee", "latte"]);
  });

  it("fits Telegram's 64-byte limit with the longest allowed ids", () => {
    const longest = callbackData.item("a".repeat(24), "b".repeat(24));
    assert.ok(Buffer.byteLength(longest) <= 64);
  });
});
