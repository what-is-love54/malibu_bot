/**
 * All user-facing strings live here, so the bot can be re-worded
 * or translated without touching the logic.
 */

export const MENU_BUTTON = "📋 Меню";

export const texts = {
  greeting: (firstName?: string) =>
    `Вітаю${firstName ? `, ${firstName}` : ""}! 👋\n` +
    `Натисніть «${MENU_BUTTON}» або /menu, щоб переглянути меню.`,
  fallback: `Натисніть «${MENU_BUTTON}» або /menu 🙂`,

  chooseCategory: "Оберіть категорію:",
  chooseSection: "Оберіть розділ:",
  chooseItem: "Оберіть позицію:",
  backToMenu: "⬅️ Назад до меню",
  home: "🏠 Меню",

  categoryNotFound: "Категорію не знайдено — меню оновилось",
  itemUnavailable: "Позиція недоступна — меню оновилось",

  commands: {
    menu: "Показати меню",
    start: "Почати",
  },
} as const;
