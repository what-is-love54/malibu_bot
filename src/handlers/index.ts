import type { Bot } from "grammy";
import { registerCommands } from "./commands.js";
import { registerErrorHandler } from "./errors.js";
import { registerFallback } from "./fallback.js";
import { registerNavigation } from "./navigation.js";

export { botCommands } from "./commands.js";

export function registerHandlers(bot: Bot): void {
  // Order matters: grammY runs the first matching handler, so the fallback goes last
  registerCommands(bot);
  registerNavigation(bot);
  registerFallback(bot);
  registerErrorHandler(bot);
}
