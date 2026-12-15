import type { Menu } from "./types.js";

// Ids end up in callback_data, so keep them short and URL-safe
const ID_PATTERN = /^[a-z0-9_-]{1,24}$/i;

export class MenuValidationError extends Error {
  override name = "MenuValidationError";
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new MenuValidationError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function assertOptional(value: unknown, type: "string" | "boolean", path: string): void {
  assert(value === undefined || typeof value === type, `${path} must be a ${type}`);
}

function assertId(value: unknown, path: string): asserts value is string {
  assert(
    typeof value === "string" && ID_PATTERN.test(value),
    `${path}: invalid id ${JSON.stringify(value)} (latin letters, digits, "_" or "-", up to 24 chars)`,
  );
}

function validateItem(item: unknown, path: string, seenIds: Set<string>): void {
  assert(isRecord(item), `${path} must be an object`);
  assertId(item.id, path);
  assert(!seenIds.has(item.id), `${path}: duplicate item id "${item.id}"`);
  seenIds.add(item.id);

  const itemPath = path.replace(/items\[\d+\]$/, `items["${item.id}"]`);
  assert(isNonEmptyString(item.name), `${itemPath}.name must be a non-empty string`);
  // "" is a placeholder for a price that is not set yet: treated the same as no price
  if (item.price === "") delete item.price;
  assert(
    item.price === undefined ||
      (typeof item.price === "number" && Number.isFinite(item.price) && item.price >= 0),
    `${itemPath}.price must be a non-negative number`,
  );
  assertOptional(item.description, "string", `${itemPath}.description`);
  assertOptional(item.weight, "string", `${itemPath}.weight`);
  assertOptional(item.photo, "string", `${itemPath}.photo`);
  assertOptional(item.available, "boolean", `${itemPath}.available`);
}

/** Validates a category and, recursively, its nested categories. Fills in omitted lists with []. */
function validateCategory(category: unknown, path: string, seenIds: Set<string>): void {
  assert(isRecord(category), `${path} must be an object`);
  assertId(category.id, path);
  assert(!seenIds.has(category.id), `${path}: duplicate category id "${category.id}"`);
  seenIds.add(category.id);

  const categoryPath = `categories["${category.id}"]`;
  assert(isNonEmptyString(category.title), `${categoryPath}.title must be a non-empty string`);
  assertOptional(category.text, "string", `${categoryPath}.text`);
  // Text-only pages (contacts, rules) do not need an items list
  category.items ??= [];
  assert(Array.isArray(category.items), `${categoryPath}.items must be an array`);

  const itemIds = new Set<string>();
  category.items.forEach((item, index) =>
    validateItem(item, `${categoryPath}.items[${index}]`, itemIds),
  );

  category.categories ??= [];
  assert(Array.isArray(category.categories), `${categoryPath}.categories must be an array`);
  // Nested categories share one id space with the top level, since buttons find them by id alone
  category.categories.forEach((subcategory, index) =>
    validateCategory(subcategory, `${categoryPath}.categories[${index}]`, seenIds),
  );
}

/** Checks the parsed JSON shape and returns it typed as Menu. Throws on the first problem. */
export function validateMenu(raw: unknown): Menu {
  assert(isRecord(raw), "menu.json must contain an object");
  assert(isNonEmptyString(raw.title), "menu.title must be a non-empty string");
  assert(typeof raw.currency === "string", "menu.currency must be a string");
  assertOptional(raw.subtitle, "string", "menu.subtitle");
  assert(Array.isArray(raw.categories), "menu.categories must be an array");

  const categoryIds = new Set<string>();
  raw.categories.forEach((category, index) =>
    validateCategory(category, `categories[${index}]`, categoryIds),
  );

  return raw as unknown as Menu;
}
