/* Zenith site configuration.
   Edit these values to connect the website to your bot instance. */
window.ZENITH = {
  // Default command prefix (config.py -> Config.PREFIX)
  prefix: "!!",

  // Bot invite link (from cogs/utility.py -> /invite)
  inviteUrl: "https://discord.com/oauth2/authorize?client_id=1582945070095798365&permissions=1429033446655&scope=bot%20applications.commands",

  // Support server (from cogs/welcome.py -> SUPPORT_SERVER_URL)
  supportUrl: "https://discord.gg/sEJ6FwHGJw",

  // Optional: base URL of the bot's dashboard API (main.py -> ws_app, Config.WEB_PORT = 19135).
  // The dashboard uses it for "Login with Discord" (OAuth2) and the home page uses it for /api/status.
  // Example: "https://bot.example.com:19135". Leave empty to type it on the dashboard page.
  apiBase: ""
};
