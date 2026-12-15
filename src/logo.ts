import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { type Api, InputFile } from "grammy";

interface LogoOptions {
  /** JPEG file to use as the bot's profile photo */
  logoPath: string;
  /** Small file remembering which logo was last uploaded and to which bot */
  statePath: string;
  botId: number;
}

function readState(path: string): string | undefined {
  return existsSync(path) ? readFileSync(path, "utf8").trim() : undefined;
}

/**
 * Sets the logo as the bot's profile photo. Telegram adds a new photo to the profile
 * on every upload, so it is uploaded only when the file (or the bot) has changed.
 * Never throws: a failed upload must not stop the bot from serving the menu.
 * Returns true when a new photo was uploaded.
 */
export async function syncBotLogo(api: Api, options: LogoOptions): Promise<boolean> {
  if (!existsSync(options.logoPath)) return false;

  try {
    const hash = createHash("sha256").update(readFileSync(options.logoPath)).digest("hex");
    const state = `${options.botId}:${hash}`;
    if (readState(options.statePath) === state) return false;

    await api.setMyProfilePhoto({ type: "static", photo: new InputFile(options.logoPath) });
    writeFileSync(options.statePath, `${state}\n`);
    console.log(`[logo] profile photo updated from ${options.logoPath}`);
    return true;
  } catch (error) {
    console.error(`[logo] could not set profile photo: ${(error as Error).message}`);
    return false;
  }
}
