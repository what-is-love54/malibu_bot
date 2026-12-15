import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MenuValidationError, validateMenu } from "../src/menu/validate.js";
import { makeCategory, makeItem, makeMenu } from "./helpers.js";

function expectInvalid(raw: unknown, message: RegExp): void {
  assert.throws(
    () => validateMenu(raw),
    (error: unknown) => error instanceof MenuValidationError && message.test(error.message),
  );
}

describe("validateMenu", () => {
  it("accepts a valid menu with all optional fields", () => {
    const menu = makeMenu({
      subtitle: "8:00–21:00",
      categories: [
        makeCategory({
          items: [
            makeItem({
              description: "М'який смак",
              weight: "350 мл",
              photo: "latte.jpg",
              available: true,
            }),
          ],
        }),
      ],
    });
    assert.equal(validateMenu(menu), menu);
  });

  it("accepts an empty category list and a free item", () => {
    validateMenu(makeMenu({ categories: [] }));
    validateMenu(makeMenu({ categories: [makeCategory({ items: [makeItem({ price: 0 })] })] }));
  });

  it("accepts a text-only page without items and fills in an empty list", () => {
    const menu = validateMenu({
      ...makeMenu(),
      categories: [{ id: "contacts", title: "Контакти", text: "Телефон: 123" }],
    });
    assert.deepEqual(menu.categories[0].items, []);
  });

  it("rejects a non-string category text", () => {
    expectInvalid(
      makeMenu({ categories: [makeCategory({ text: 5 as never })] }),
      /categories\["coffee"\]\.text must be a string/,
    );
  });

  it("accepts items without a price", () => {
    const { price: _, ...noPrice } = makeItem();
    validateMenu(makeMenu({ categories: [makeCategory({ items: [noPrice] })] }));
  });

  it("treats an empty-string price as no price yet", () => {
    const item = { ...makeItem(), price: "" };
    const menu = validateMenu(makeMenu({ categories: [makeCategory({ items: [item as never] })] }));
    assert.equal("price" in menu.categories[0].items[0], false);
  });

  it("accepts nested sections and fills in omitted lists", () => {
    const menu = validateMenu({
      ...makeMenu(),
      categories: [
        { id: "bar", title: "Бар", categories: [{ id: "shots", title: "Шоти", items: [] }] },
      ],
    });
    assert.deepEqual(menu.categories[0].items, []);
    assert.deepEqual(menu.categories[0].categories[0].categories, []);
  });

  it("rejects a section id that repeats any other category id", () => {
    expectInvalid(
      makeMenu({
        categories: [
          makeCategory(),
          makeCategory({ id: "bar", categories: [makeCategory({ id: "coffee" })] }),
        ],
      }),
      /categories\["bar"\]\.categories\[0\]: duplicate category id "coffee"/,
    );
  });

  it("rejects bad nested sections", () => {
    expectInvalid(
      makeMenu({ categories: [makeCategory({ categories: {} as never })] }),
      /categories\["coffee"\]\.categories must be an array/,
    );
    expectInvalid(
      makeMenu({
        categories: [makeCategory({ categories: [makeCategory({ id: "s", title: "" })] })],
      }),
      /categories\["s"\]\.title/,
    );
  });

  it("rejects a non-object root", () => {
    expectInvalid(null, /must contain an object/);
    expectInvalid([], /must contain an object/);
    expectInvalid("menu", /must contain an object/);
  });

  it("rejects missing or wrong top-level fields", () => {
    expectInvalid({ ...makeMenu(), title: "  " }, /menu\.title/);
    expectInvalid({ ...makeMenu(), currency: 1 }, /menu\.currency/);
    expectInvalid({ ...makeMenu(), subtitle: 5 }, /menu\.subtitle must be a string/);
    expectInvalid({ ...makeMenu(), categories: {} }, /menu\.categories must be an array/);
  });

  it("rejects null categories and items with a readable message", () => {
    expectInvalid(makeMenu({ categories: [null as never] }), /categories\[0\] must be an object/);
    expectInvalid(
      makeMenu({ categories: [makeCategory({ items: [null as never] })] }),
      /categories\["coffee"\]\.items\[0\] must be an object/,
    );
  });

  it("rejects bad and duplicate ids", () => {
    expectInvalid(makeMenu({ categories: [makeCategory({ id: "кава" })] }), /invalid id "кава"/);
    expectInvalid(makeMenu({ categories: [makeCategory({ id: "a".repeat(25) })] }), /invalid id/);
    expectInvalid(
      makeMenu({ categories: [makeCategory(), makeCategory()] }),
      /duplicate category id "coffee"/,
    );
    expectInvalid(
      makeMenu({ categories: [makeCategory({ items: [makeItem(), makeItem()] })] }),
      /duplicate item id "latte"/,
    );
  });

  it("allows the same item id in different categories", () => {
    validateMenu(makeMenu({ categories: [makeCategory(), makeCategory({ id: "tea" })] }));
  });

  it("rejects bad item fields", () => {
    const withItem = (item: object) =>
      makeMenu({ categories: [makeCategory({ items: [{ ...makeItem(), ...item }] })] });

    expectInvalid(withItem({ name: "" }), /items\["latte"\]\.name/);
    expectInvalid(withItem({ price: "70" }), /price must be a non-negative number/);
    expectInvalid(withItem({ price: -1 }), /price must be a non-negative number/);
    expectInvalid(withItem({ description: 1 }), /description must be a string/);
    expectInvalid(withItem({ weight: 350 }), /weight must be a string/);
    expectInvalid(withItem({ photo: {} }), /photo must be a string/);
    expectInvalid(withItem({ available: "false" }), /available must be a boolean/);
  });
});
