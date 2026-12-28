'use strict';
// Page: /faq
module.exports = {
  title: "FAQ | Zenith",
  description: "Quick answers about adding Zenith, the prefix, what's free, Premium, AutoMod, tickets and the dashboard.",
  active: "support",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Help</span>
        <h1 class="page-title">Frequently Asked <span class="grad-silver">Questions</span></h1>
        <p class="page-lede">Quick answers about Zenith, its features and Premium.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:16px">
      <div class="container">
        <div class="faq-list">
        <details class="faq-item reveal" open>
          <summary class="faq-q"><span>What is Zenith?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">Zenith is an all-in-one Discord bot. It handles moderation, AutoMod, anti-nuke protection, tickets, applications, welcome messages, leveling, counting, economy, games, giveaways, reaction roles, creator notifications, translation and server utilities.</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>How do I add Zenith to my server?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">Click <strong>Add to Discord</strong> in the navigation and approve the permissions. Then run <code>/help</code> in your server to open the help menu.</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>What is the command prefix?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">The default prefix is <code>!!</code>. Most features also work as slash commands, for example <code>/mod kick</code> or <code>/tkt manage setup</code>. Premium servers can use extra prefixes (Tier 2 and up) and no-prefix commands (Tier 1 and up).</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>Is Zenith free?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">Yes. Core features such as moderation, AutoMod, tickets, applications, leveling, economy, games and utilities are free. Premium is optional, per server, and comes in four tiers that raise limits and add things like voice XP, counters, no-prefix commands, a custom bot profile and welcome customization.</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>What does Premium include?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">Tier 1: server-wide no-prefix, voice XP and counter channels. Tier 2: 3 prefixes, 6 reaction-role and 2 button-role panels, a custom bot profile and priority support. Tier 3: 11 reaction-role and 5 button-role panels, 100 application questions and 3 media-only channels. Tier 4: welcome customization, 7 media-only channels and 5 giveaways at once. Each tier includes the ones below it. The Premium page has the full comparison.</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>How does AutoMod work?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">AutoMod filters spam, invite links, external links, excessive caps, bad words and mass mentions. Each module has its own whitelist for users, roles, channels and categories, plus warning thresholds, punishments and escalation. Run <code>/am status</code> to see your setup.</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>How do tickets and applications work?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">Post a ticket panel with <code>/tkt manage setup</code>. Members open a private channel, pick a category and fill in your form fields. Staff can add members, transfer, set auto-close and close with a transcript. Applications work in the same way: create a form, add questions, post an Apply panel and choose the role granted on acceptance.</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>How do I get YouTube, Twitch and Kick notifications?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">Use <code>/notification yt add</code>, <code>/notification twitch add</code> or <code>/notification kick add</code> and choose a channel for announcements. Each feed supports keyword filters, a custom message and remove or list commands.</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>What can I manage from the dashboard?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">The dashboard connects to the bot's built-in API. Sign in once with Discord (OAuth2); the same login works on the dashboard and the Reviews page, and the navbar shows your account. The bot then shows only the servers where you have Administrator or Manage Server permission. You can view a module snapshot and control every module: channels, welcome and goodbye messages, AutoMod, logging, leveling, tickets, applications, verification, anti-nuke, counting, join to create, auto-translate, forum auto-lock, giveaways and an embed builder with a live preview. Changes save straight to the bot. The bot needs <code>DISCORD_CLIENT_SECRET</code> and this site's address in <code>DASHBOARD_ALLOWED_ORIGINS</code> in <code>config.py</code>; the Vercel project needs <code>ZENITH_API_BASE</code> set to the bot's address.</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>How do I report a bug or suggest a feature?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">Use <code>/rp bug</code> or <code>/rp suggest</code> in a server with report channels configured, or post in the support server. The Support page links to both.</div>
        </details>
        <details class="faq-item reveal">
          <summary class="faq-q"><span>Where is my data stored?</span><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg></summary>
          <div class="faq-a">Zenith stores settings and feature data in JSON files next to the bot, such as <code>guild_settings.json</code>, <code>levels.json</code>, <code>tickets.json</code> and <code>reviews.json</code>. Nothing is sold or shared with third parties. See the Privacy Policy for details and how to request deletion.</div>
        </details>
        </div>
        <p class="cmd-footnote">Still need help? Visit the <a href="/support">Support page</a> or join the <a href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener">support server</a>.</p>
      </div>
    </section>
  `
};
