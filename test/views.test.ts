import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { visibleLength } from "../src/utils/html.js";
import { categoryView, itemView, mainView } from "../src/views/index.js";
import { MESSAGE_TEXT_LIMIT, PHOTO_CAPTION_LIMIT, type View } from "../src/views/view.js";
import { makeCategory, makeItem, makeMenu } from "./helpers.js";

function callbacks(view: View): (string | undefined)[][] {
  return view.keyboard.inline_keyboard.map((row) =>
    row.map((button) => ("callback_data" in button ? button.callback_data : undefined)),
  );
}

function buttons(view: { keyboard: { inline_keyboard: { text: string }[][] } }): string[][] {
  return view.keyboard.inline_keyboard.map((row) => row.map((button) => button.text));
}

describe("mainView", () => {
  it("shows the title, subtitle and visible categories two per row", () => {
    const menu = makeMenu({
      title: "Bar & Grill",
      subtitle: "<24/7>",
      categories: ["a", "b", "c"].map((id) => makeCategory({ id, title: id.toUpperCase() })),
    });
    const view = mainView(menu);

    assert.match(view.text, /<b>Bar &amp; Grill<\/b>\n\n&lt;24\/7&gt;/);
    assert.deepEqual(buttons(view), [["A", "B"], ["C"]]);
  });
});

describe("categoryView", () => {
  it("shows every visible item as a button with its price and a prompt", () => {
    const category = makeCategory({
      title: "Fish & Co",
      items: [
        makeItem({ id: "a", name: "Fish & Chips", price: 200, weight: "300 г" }),
        makeItem({ id: "b", name: "Hidden", available: false }),
      ],
    });
    const view = categoryView(makeMenu(), category);

    assert.equal(view.text, "<b>Fish &amp; Co</b>\n\nОберіть позицію:");
    assert.deepEqual(buttons(view), [["Fish & Chips — 200 грн"], ["⬅️ Назад до меню"]]);
    assert.deepEqual(callbacks(view)[0], ["item:coffee:a"]);
  });

  it("shows just the title when there is nothing to prompt for", () => {
    const view = categoryView(makeMenu(), makeCategory({ items: [] }));
    assert.equal(view.text, "<b>☕ Кава</b>");
  });
});

describe("categoryView with text", () => {
  it("shows an info page as escaped text with only a back button", () => {
    const page = makeCategory({ title: "Контакти", text: "Тел: 123\n<Instagram>", items: [] });
    const view = categoryView(makeMenu(), page);

    assert.equal(view.text, "<b>Контакти</b>\n\nТел: 123\n&lt;Instagram&gt;");
    assert.deepEqual(buttons(view), [["⬅️ Назад до меню"]]);
  });

  it("shows its own text instead of the prompt, with item buttons below", () => {
    const view = categoryView(makeMenu(), makeCategory({ text: "Щодня до 5:00" }));
    assert.equal(view.text, "<b>☕ Кава</b>\n\nЩодня до 5:00");
    assert.deepEqual(buttons(view), [["Лате — 70 грн"], ["⬅️ Назад до меню"]]);
  });

  it("shortens text that exceeds the message limit", () => {
    const page = makeCategory({ text: "Правило. ".repeat(1000), items: [] });
    const view = categoryView(makeMenu(), page);

    assert.equal(visibleLength(view.text), MESSAGE_TEXT_LIMIT);
    assert.ok(view.text.endsWith("…"));
  });
});

describe("categoryView with sections", () => {
  const shots = makeCategory({
    id: "shots",
    title: "Шоти",
    items: [{ id: "b-52", name: "B-52" }, makeItem({ id: "sambuca", name: "Самбука", price: 90 })],
  });
  const classic = makeCategory({ id: "classic", title: "Класичні" });
  const signature = makeCategory({ id: "signature", title: "Фірмові" });
  const bar = makeCategory({
    id: "bar",
    title: "Бар",
    items: [],
    categories: [classic, signature, shots],
  });

  it("shows sections two per row with a prompt", () => {
    const view = categoryView(makeMenu(), bar);
    assert.equal(view.text, "<b>Бар</b>\n\nОберіть розділ:");
    assert.deepEqual(buttons(view), [["Класичні", "Фірмові"], ["Шоти"], ["⬅️ Назад до меню"]]);
    assert.deepEqual(callbacks(view)[0], ["cat:classic", "cat:signature"]);
  });

  it("leads a section back to its parent and home", () => {
    const view = categoryView(makeMenu(), shots, bar);
    assert.deepEqual(buttons(view).at(-1), ["⬅️ Бар", "🏠 Меню"]);
    assert.deepEqual(callbacks(view).at(-1), ["cat:bar", "menu"]);
  });

  it("shows items without a price as buttons with just the name", () => {
    const view = categoryView(makeMenu(), shots, bar);
    assert.equal(view.text, "<b>Шоти</b>\n\nОберіть позицію:");
    assert.deepEqual(buttons(view).slice(0, -1), [["B-52"], ["Самбука — 90 грн"]]);
    assert.deepEqual(callbacks(view)[0], ["item:shots:b-52"]);
  });
});

describe("itemView", () => {
  it("shows a card without price or weight", () => {
    const view = itemView(makeMenu(), makeCategory(), {
      id: "x",
      name: "Negroni",
      description: "Gin",
    });
    assert.equal(view.text, "<b>Negroni</b>\n\nGin");
  });

  it("shows description, weight, price and navigation", () => {
    const item = makeItem({ description: "<м'який>", weight: "350 мл" });
    const view = itemView(makeMenu(), makeCategory(), item);

    assert.equal(view.text, "<b>Лате</b>\n\n&lt;м'який&gt;\n\n⚖️ 350 мл\n💰 <b>70 грн</b>");
    assert.equal(view.photo, undefined);
    assert.deepEqual(buttons(view), [["⬅️ ☕ Кава", "🏠 Меню"]]);
  });

  it("shortens a long description to fit a photo caption", () => {
    const description = "Дуже & смачно. ".repeat(200);
    const item = makeItem({ description, photo: "https://example.com/latte.jpg" });
    const view = itemView(makeMenu(), makeCategory(), item);

    assert.equal(view.photo, "https://example.com/latte.jpg");
    assert.equal(visibleLength(view.text), PHOTO_CAPTION_LIMIT);
    assert.match(view.text, /…\n\n💰 <b>70 грн<\/b>$/);
  });

  it("keeps a long description in full when there is no photo", () => {
    const description = "a".repeat(2000);
    const view = itemView(makeMenu(), makeCategory(), makeItem({ description }));
    assert.ok(view.text.includes(description));
  });
});
