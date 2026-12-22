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
  // Example: "https://bot.example.com:19135". Leave empty to run the site in demo mode.
  apiBase: "",

  // Optional: prefill the Discord user ID on the dashboard connect form.
  defaultUserId: ""
};
