export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  /**
   * Omit (or leave "" in menu.json) when the price is not fixed or not known yet:
   * the item is shown without it. Validation turns "" into no price.
   */
  price?: number;
  weight?: string;
  /** URL, Telegram file_id, or a file name inside the photos/ folder */
  photo?: string;
  /** Set to false to hide the item from the menu */
  available?: boolean;
}

export interface Category {
  id: string;
  title: string;
  /** Free text shown above the items, e.g. contacts or house rules */
  text?: string;
  /** May be omitted in menu.json for text-only pages; validation fills in [] */
  items: MenuItem[];
  /** Nested sections, e.g. Bar → Cocktails / Shots. May be omitted; validation fills in [] */
  categories: Category[];
}

export interface Menu {
  title: string;
  subtitle?: string;
  currency: string;
  categories: Category[];
}
