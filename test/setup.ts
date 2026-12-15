/**
 * Loaded before every test file (see the "test" script in package.json).
 * config.ts reads the environment on import, so it has to be prepared first.
 * dotenv never overrides variables that are already set, so the real .env is not used.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.BOT_TOKEN = "123456:test-token";
process.env.MENU_PATH = join(tmpdir(), "menu-bot-test-menu-does-not-exist.json");
process.env.PHOTOS_DIR = mkdtempSync(join(tmpdir(), "menu-bot-photos-"));
