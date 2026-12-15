import { readFileSync, statSync } from "node:fs";
import { config } from "../config.js";
import type { Menu } from "./types.js";
import { validateMenu } from "./validate.js";

/**
 * Creates a reader for a menu file. The file is re-read only when its modification
 * time changes, so edits apply without restarting the bot.
 *
 * Once a valid menu has been loaded, a broken, half-saved or briefly missing file
 * (some editors delete and re-create it on save) never takes the bot down:
 * the last good version keeps being served and the problem is logged once.
 */
export function createMenuStore(path: string): () => Menu {
  let cache: { mtimeMs: number; menu: Menu } | null = null;
  // Which file state already failed, so a broken file is not re-parsed and re-logged on every request
  let failedState: number | "missing" | null = null;

  return function getMenu(): Menu {
    let mtimeMs: number | undefined;
    try {
      mtimeMs = statSync(path).mtimeMs;
      if (cache && (cache.mtimeMs === mtimeMs || failedState === mtimeMs)) return cache.menu;

      // Strip the BOM that some Windows editors (older Notepad) put at the start of UTF-8 files
      const content = readFileSync(path, "utf8").replace(/^\uFEFF/, "");
      const menu = validateMenu(JSON.parse(content));
      cache = { mtimeMs, menu };
      failedState = null;
      console.log(`[menu] loaded ${menu.categories.length} categories from ${path}`);
      return menu;
    } catch (error) {
      if (!cache) throw error;

      const state = mtimeMs ?? "missing";
      if (failedState !== state) {
        failedState = state;
        console.error(
          `[menu] failed to reload, keeping previous version: ${(error as Error).message}`,
        );
      }
      return cache.menu;
    }
  };
}

export const getMenu = createMenuStore(config.menuPath);
