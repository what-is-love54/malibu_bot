import type { Category, Menu, MenuItem } from "./types.js";

export function visibleItems(category: Category): MenuItem[] {
  return category.items.filter((item) => item.available !== false);
}

/** A category is worth showing if it has text (an info page), an available item or a visible section. */
function isVisible(category: Category): boolean {
  return (
    Boolean(category.text) ||
    visibleItems(category).length > 0 ||
    category.categories.some(isVisible)
  );
}

export function visibleCategories(menu: Menu): Category[] {
  return menu.categories.filter(isVisible);
}

export function visibleSubcategories(category: Category): Category[] {
  return category.categories.filter(isVisible);
}

export interface CategoryMatch {
  category: Category;
  /** The category this one is nested in; undefined for top-level categories */
  parent?: Category;
}

/** Finds a visible category at any depth by its id. */
export function findCategory(menu: Menu, categoryId: string): CategoryMatch | undefined {
  const search = (categories: Category[], parent?: Category): CategoryMatch | undefined => {
    for (const category of categories.filter(isVisible)) {
      if (category.id === categoryId) return { category, parent };
      const nested = search(category.categories, category);
      if (nested) return nested;
    }
    return undefined;
  };
  return search(menu.categories);
}

export function findItem(category: Category, itemId: string): MenuItem | undefined {
  return visibleItems(category).find((item) => item.id === itemId);
}

export function formatPrice(menu: Menu, price: number): string {
  return `${price.toLocaleString("uk-UA")} ${menu.currency}`;
}
