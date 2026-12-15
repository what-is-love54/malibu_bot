import "dotenv/config";
import { resolve } from "node:path";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(
      `Missing required env variable ${name}. Copy .env.example to .env and fill it in.`,
    );
    process.exit(1);
  }
  return value;
}

export const config = {
  botToken: requireEnv("BOT_TOKEN"),
  menuPath: resolve(process.env.MENU_PATH ?? "menu.json"),
  photosDir: resolve(process.env.PHOTOS_DIR ?? "photos"),
  // Bot avatar (JPEG). Uploaded on startup only when the file has changed
  logoPath: resolve(process.env.LOGO_PATH ?? "assets/logo.jpeg"),
  // Remembers which logo was last uploaded, so restarts do not pile up profile photos
  logoStatePath: resolve(".logo-uploaded"),
  // When true, messages sent while the bot was offline are ignored on startup
  dropPendingUpdates: process.env.DROP_PENDING_UPDATES !== "false",
} as const;
