#!/usr/bin/env node
/**
 * One-command launch: `npm run up`
 *
 * 1. Checks the Node.js version
 * 2. Creates .env and asks for the bot token if it is missing, then verifies it with Telegram
 * 3. Installs dependencies and builds the project
 * 4. Starts (or reloads) the bot in the background under pm2
 *
 * Uses only Node built-ins, so it runs before `npm install` and works the same on macOS, Linux and Windows.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ENV_PATH = join(ROOT, ".env");
const ENV_EXAMPLE_PATH = join(ROOT, ".env.example");
const TOKEN_PLACEHOLDER = "123456:ABC-your-token";
const TOKEN_PATTERN = /^\d+:[\w-]{30,}$/;
const MIN_NODE_MAJOR = 18;
const MAX_TOKEN_ATTEMPTS = 3;

// ---------- Output helpers ----------

const step = (message) => console.log(`\n▶ ${message}`);
const warn = (message) => console.warn(`⚠ ${message}`);

function fail(message) {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

/** Runs a command in the project root, streaming its output. Exits on failure. */
function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    stdio: "inherit",
    // npm/npx are .cmd files on Windows and need a shell to be found
    shell: process.platform === "win32",
  });
  if (result.status !== 0) fail(`Command failed: ${command} ${args.join(" ")}`);
}

// ---------- Node.js ----------

function checkNodeVersion() {
  const major = Number(process.versions.node.split(".")[0]);
  if (major < MIN_NODE_MAJOR) {
    fail(`Node.js ${MIN_NODE_MAJOR}+ is required, found ${process.versions.node}.`);
  }
}

// ---------- .env and token ----------

/** Reads .env without the BOM some Windows editors put at the start of UTF-8 files. */
function readEnvFile() {
  return readFileSync(ENV_PATH, "utf8").replace(/^\uFEFF/, "");
}

function readEnvToken() {
  if (!existsSync(ENV_PATH)) return undefined;
  const match = readEnvFile().match(/^BOT_TOKEN=(.*)$/m);
  const token = match?.[1].trim();
  return token && token !== TOKEN_PLACEHOLDER ? token : undefined;
}

function writeEnvToken(token) {
  const content = readEnvFile();
  const updated = /^BOT_TOKEN=.*$/m.test(content)
    ? content.replace(/^BOT_TOKEN=.*$/m, `BOT_TOKEN=${token}`)
    : `BOT_TOKEN=${token}\n${content}`;
  writeFileSync(ENV_PATH, updated);
}

/**
 * Asks Telegram who the token belongs to.
 * Returns the bot username, null for a rejected token, or undefined when Telegram is unreachable.
 */
async function verifyToken(token) {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/getMe`);
    const body = await response.json();
    return body.ok ? body.result.username : null;
  } catch {
    return undefined;
  }
}

async function promptToken() {
  if (!process.stdin.isTTY) {
    fail("BOT_TOKEN is not set. Put it into .env or run `npm run up` in an interactive terminal.");
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question("Paste the bot token from @BotFather: ")).trim();
  } finally {
    rl.close();
  }
}

/** Makes sure .env holds a valid token and returns the bot username (if Telegram could confirm it). */
async function ensureToken() {
  if (!existsSync(ENV_PATH)) {
    copyFileSync(ENV_EXAMPLE_PATH, ENV_PATH);
    console.log("Created .env from .env.example");
  }

  let token = readEnvToken();

  for (let attempt = 1; attempt <= MAX_TOKEN_ATTEMPTS; attempt++) {
    if (!token) token = await promptToken();

    if (!TOKEN_PATTERN.test(token)) {
      warn("That does not look like a bot token (expected something like 123456789:AAH...).");
      token = undefined;
      continue;
    }

    const username = await verifyToken(token);
    if (username === null) {
      warn("Telegram rejected this token. Copy it again from @BotFather.");
      token = undefined;
      continue;
    }

    writeEnvToken(token);
    if (username === undefined) {
      warn("Could not reach Telegram to verify the token, continuing anyway.");
    }
    return username;
  }

  fail("No valid token after several attempts.");
}

// ---------- Main ----------

async function main() {
  step("Checking Node.js");
  checkNodeVersion();
  console.log(`Node.js ${process.versions.node}`);

  step("Checking bot token");
  const username = await ensureToken();
  if (username) console.log(`Token OK: @${username}`);

  step("Installing dependencies");
  run("npm", ["install", "--no-audit", "--no-fund"]);

  step("Building");
  run("npm", ["run", "build"]);

  step("Starting the bot in the background (pm2)");
  run("npx", ["pm2", "startOrReload", "ecosystem.config.cjs", "--update-env"]);
  run("npx", ["pm2", "save"]);

  console.log(`
✔ Bot ${username ? `@${username} ` : ""}is running in the background.

  npm run logs     show logs
  npm run status   process status
  npm run down     stop the bot
  npm run up       rebuild and restart after code changes
`);

  if (process.platform === "win32") {
    console.log(
      "Autostart on Windows: add a Task Scheduler task 'At log on' that runs `npx pm2 resurrect` in this folder.",
    );
  } else {
    console.log(
      "Autostart after reboot: run `npx pm2 startup` once and execute the command it prints.",
    );
  }
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
