import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findCategory,
  findItem,
  formatPrice,
  visibleCategories,
  visibleSubcategories,
  visibleItems,
} from "../src/menu/index.js";
import { makeCategory, makeItem, makeMenu } from "./helpers.js";

const soldOut = makeItem({ id: "raf", available: false });
const coffee = makeCategory({ items: [makeItem(), soldOut] });
const empty = makeCategory({ id: "empty", items: [soldOut] });
const menu = makeMenu({ categories: [coffee, empty] });

describe("menu queries", () => {
  it("hides unavailable items", () => {
    assert.deepEqual(
      visibleItems(coffee).map((item) => item.id),
      ["latte"],
    );
    assert.equal(findItem(coffee, "raf"), undefined);
    assert.equal(findItem(coffee, "latte")?.name, "Лате");
  });

  it("hides categories without visible items", () => {
    assert.deepEqual(
      visibleCategories(menu).map((category) => category.id),
      ["coffee"],
    );
    assert.equal(findCategory(menu, "empty"), undefined);
    assert.equal(findCategory(menu, "missing"), undefined);
  });

  it("shows a text-only page even without items", () => {
    const contacts = makeCategory({ id: "contacts", text: "Телефон: 123", items: [] });
    const withPage = makeMenu({ categories: [contacts, empty] });

    assert.deepEqual(
      visibleCategories(withPage).map((category) => category.id),
      ["contacts"],
    );
    assert.deepEqual(findCategory(withPage, "contacts"), { category: contacts, parent: undefined });
  });

  it("finds nested sections with their parent and hides empty ones", () => {
    const shots = makeCategory({ id: "shots" });
    const emptySection = makeCategory({ id: "empty-section", items: [soldOut] });
    const bar = makeCategory({ id: "bar", items: [], categories: [shots, emptySection] });
    const nested = makeMenu({ categories: [bar] });

    assert.deepEqual(visibleCategories(nested), [bar]);
    assert.deepEqual(visibleSubcategories(bar), [shots]);
    assert.deepEqual(findCategory(nested, "shots"), { category: shots, parent: bar });
    assert.equal(findCategory(nested, "empty-section"), undefined);
  });

  it("hides a parent whose sections are all empty", () => {
    const bar = makeCategory({ id: "bar", items: [], categories: [empty] });
    assert.deepEqual(visibleCategories(makeMenu({ categories: [bar] })), []);
  });

  it("formats prices with Ukrainian digit grouping", () => {
    assert.equal(formatPrice(menu, 70), "70 грн");
    assert.match(formatPrice(menu, 1200), /^1\s200 грн$/);
  });
});
