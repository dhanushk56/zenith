/* Zenith site configuration.
   The bot API address is not set here. The Vercel function in api/[...path].js reads it
   from the ZENITH_API_BASE environment variable and forwards /api and /auth calls to the bot. */
window.ZENITH = {
  // Default command prefix (config.py -> Config.PREFIX)
  prefix: "!!",

  // Bot invite link (from cogs/utility.py -> /invite)
  inviteUrl: "https://discord.com/oauth2/authorize?client_id=1582945070095798365&permissions=1429033446655&scope=bot%20applications.commands",

  // Support server (from cogs/welcome.py -> SUPPORT_SERVER_URL)
  supportUrl: "https://discord.gg/sEJ6FwHGJw"
};
