<p align="center">
  <img src="assets/logo.jpeg" alt="Malibu Lounge Bar logo" width="200">
</p>

# Telegram menu bot

Shows a venue's menu with categories and item cards on inline buttons. The menu lives in `menu.json` and is re-read automatically whenever it changes — no restart needed.

All user-facing text is in Ukrainian and lives in `src/texts.ts`, so it can be reworded or translated without touching the logic.

## Structure

```
scripts/up.mjs            npm run up: checks, token, build, start under pm2
ecosystem.config.cjs      pm2 config
src/
├── index.ts              entry point: creates and starts the bot
├── config.ts             environment variables (.env)
├── texts.ts              all user-facing strings
├── callback-data.ts      callback_data format for buttons
├── render.ts             shows a screen: edits the message or sends a new one
├── logo.ts               bot profile photo from assets/logo.jpeg
├── menu/
│   ├── types.ts          Menu / Category / MenuItem types
│   ├── validate.ts       menu.json validation
│   ├── store.ts          reading and caching menu.json
│   └── queries.ts        finding categories/items, price formatting
├── views/                screens: main menu, category, item card
├── handlers/             commands, button navigation, fallback, errors
└── utils/                escapeHtml/text limits, photos from disk/URL/file_id
assets/logo.jpeg          logo (bot profile photo)
test/                     tests (node:test): npm test
```

## One-command start

```bash
npm run up
```

The script:

1. checks the Node.js version (18+ required);
2. creates `.env`, asks for the token from @BotFather and verifies it with Telegram;
3. installs dependencies and builds the project;
4. starts the bot in the background under pm2 (or restarts it if it is already running).

Run the same `npm run up` after changing the code. Edits to `menu.json` need nothing at all.

| Command             | What it does                                |
| ------------------- | ------------------------------------------- |
| `npm run up`        | install, build, start / restart             |
| `npm run logs`      | bot logs                                    |
| `npm run status`    | process status                              |
| `npm run down`      | stop the bot                                |
| `npm run dev`       | development mode with auto-restart (no pm2) |
| `npm test`          | run the tests                               |
| `npm run typecheck` | type-check the code and the tests           |
| `npm run format`    | format the code (Prettier)                  |

### Autostart after reboot

- **macOS / Linux:** run `npx pm2 startup` once and execute the `sudo ...` command it prints. If Node is installed via nvm, repeat `npx pm2 unstartup` → `npx pm2 startup` after switching Node versions.
- **Windows:** `pm2 startup` does not work. Add a Task Scheduler task "At log on" that runs `npx pm2 resurrect` in the project folder. Also disable sleep: Settings → System → Power.

## Bot logo

`assets/logo.jpeg` is set as the bot's profile photo on startup (`npm run up`). Format: JPEG, preferably square. To change the logo, replace the file and run `npm run up`. Telegram adds every uploaded photo to the bot's profile, so the bot uploads the logo only when the file has changed. What was uploaded last is recorded in `.logo-uploaded`; delete that file to force a re-upload.

## menu.json format

```json
{
  "title": "Venue name",
  "subtitle": "Opening hours (optional)",
  "currency": "UAH",
  "categories": [
    {
      "id": "coffee",
      "title": "☕ Coffee",
      "items": [
        {
          "id": "latte",
          "name": "Latte",
          "description": "optional",
          "price": 70,
          "weight": "350 ml",
          "photo": "latte.jpg",
          "available": true
        }
      ]
    },
    {
      "id": "contacts",
      "title": "📞 Contacts",
      "text": "📍 Address: ...\n📞 Phone: ..."
    }
  ]
}
```

- `text` — free text of a category, shown under its title. A category with only `text` (no `items`) is an info page: contacts, house rules and so on. Use `\n` for a line break.
- `categories` inside a category — nested sections (e.g. Bar → Classic cocktails / Shots). They are described exactly like regular categories. Section `id`s must be unique across the whole menu, not just within the parent category.
- A category with no `text`, no available items and no non-empty sections is hidden.
- `id` — Latin letters, digits, `_` or `-`, up to 24 characters. Item `id`s must be unique within their category.
- Every item is a button with its name and price; tapping it opens a card with whatever is filled in of description, weight and photo.
- `price` — a non-negative number, optional: an item without a price (or with `"price": ""` as a placeholder) is shown by name only.
- `description`, `weight`, `photo`, `subtitle` — strings.
- `photo` — a URL, a Telegram `file_id`, or a file name from the `photos/` folder.
- `available: false` — hides the item (e.g. sold out). It must be the boolean `false`, without quotes: the string `"false"` is rejected.
- A photo from `photos/` is uploaded to Telegram once; after that the bot reuses the saved `file_id`. Replace the file and it is uploaded again.
- If a photo cannot be sent (a typo in the file name, a broken `file_id`), the card is shown without it and the error goes to the log.
- A long description on a card with a photo is shortened to Telegram's caption limit (1024 characters).
- If the JSON is broken, or the file briefly disappears while being saved, the bot keeps serving the previous version and logs the error once.

## Bot commands

- `/start` — greeting + a persistent "📋 Меню" button
- `/menu` — the menu
