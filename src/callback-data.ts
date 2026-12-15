/**
 * Builders and matchers for inline-button callback data.
 * Telegram limits callback_data to 64 bytes, which is why menu ids are capped in length.
 */

export const callbackData = {
  menu: "menu",
  category: (categoryId: string) => `cat:${categoryId}`,
  item: (categoryId: string, itemId: string) => `item:${categoryId}:${itemId}`,
} as const;

export const callbackPattern = {
  category: /^cat:(.+)$/,
  item: /^item:([^:]+):(.+)$/,
} as const;
