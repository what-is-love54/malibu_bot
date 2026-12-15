/**
 * pm2 process config, used by `npm run up` / `npm run down`.
 * cwd is pinned to this folder so .env, menu.json and photos/ are always found.
 */
module.exports = {
  apps: [
    {
      name: "menu-bot",
      script: "dist/index.js",
      cwd: __dirname,
      autorestart: true,
      // Back off between restarts (up to 15s) instead of hammering when there is no internet
      exp_backoff_restart_delay: 1000,
      time: true,
    },
  ],
};
