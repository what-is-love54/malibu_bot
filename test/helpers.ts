import type { Category, Menu, MenuItem } from "../src/menu/index.js";

export function makeItem(overrides: Partial<MenuItem> = {}): MenuItem {
  return { id: "latte", name: "Лате", price: 70, ...overrides };
}

export function makeCategory(overrides: Partial<Category> = {}): Category {
  return { id: "coffee", title: "☕ Кава", items: [makeItem()], categories: [], ...overrides };
}

export function makeMenu(overrides: Partial<Menu> = {}): Menu {
  return { title: "Кав'ярня", currency: "грн", categories: [makeCategory()], ...overrides };
}
