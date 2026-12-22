'use strict';
// Page: /privacy
module.exports = {
  title: "Privacy Policy — Zenith",
  description: "Zenith Privacy Policy: data the Discord bot stores, how it is used, where it is stored and how to request deletion.",
  active: "legal",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Legal</span>
        <h1 class="page-title">Privacy <span class="grad-silver">Policy</span></h1>
        <p class="page-lede">How Zenith collects, uses and protects data.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:10px">
      <div class="container">
        <div class="prose-card prose reveal">
          <span class="legal-meta"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#lock"></use></svg> Last updated: December 2026</span>
          <p>Zenith respects your privacy. This Privacy Policy explains what data the bot stores, why it stores it and how you can remove it.</p>

          <h2><span class="sn">01</span> Data we collect</h2>
          <ul>
            <li><strong>Server data:</strong> server IDs and names, channel IDs, role IDs and category IDs that a feature needs to work.</li>
            <li><strong>User data:</strong> user IDs, display names and avatars where a feature needs them — for example levels, economy balances, tickets, applications, invites, AFK status, reviews and message statistics.</li>
            <li><strong>Per-server settings:</strong> prefixes, AutoMod filters and blocked words, welcome and goodbye messages, logging channels, ticket panels and categories, applications, reaction-role panels, giveaways, verification, anti-nuke settings, extra owners, join-to-create rooms, counting channels, auto-translate settings, report channels and notification subscriptions for YouTube, Twitch and Kick.</li>
            <li><strong>Content you submit:</strong> reports, suggestions, bug reports, application answers, ticket messages (for transcripts and reviews), counting saves and review text.</li>
            <li><strong>Message content:</strong> read only to detect commands, run AutoMod filters and provide counting or translation where those features are enabled.</li>
          </ul>

          <h2><span class="sn">02</span> How we use data</h2>
          <p>Data is used only to provide the bot's features: moderation, AutoMod, tickets, applications, welcome messages, leveling, economy, games, giveaways, notifications, translation, utilities and Premium features. We do not use your data for advertising.</p>

          <h2><span class="sn">03</span> Data storage</h2>
          <p>Bot data is stored in JSON files next to the bot process, such as <code>guild_settings.json</code>, <code>levels.json</code>, <code>tickets.json</code>, <code>invites.json</code>, <code>reviews.json</code> and <code>premium.json</code>. On this website, signing in sends you to Discord. Your login token is kept in your browser storage for up to 7 days so the dashboard and the Reviews page can use the same session. Zenith never receives your Discord password. Reviews you post are sent to the bot API and shown publicly on the Reviews page.</p>

          <h2><span class="sn">04</span> Data sharing</h2>
          <p>We do not sell or share data with third parties. Data leaves the bot only when a feature calls the service it needs — for example YouTube, Twitch or Kick for notification lookups, or a translation service when you use a translation command.</p>

          <h2><span class="sn">05</span> Data retention</h2>
          <p>Server data is kept for as long as Zenith is in your server. Removing the bot stops further collection. Removing the bot does not automatically erase data that was already stored — contact us to request deletion.</p>

          <h2><span class="sn">06</span> Your rights</h2>
          <p>You can ask for a copy or deletion of your server's or your user's data at any time through the support server. Server managers can also reset module settings themselves with <code>/admin reset</code>.</p>

          <h2><span class="sn">07</span> Changes to this policy</h2>
          <p>We may update this Privacy Policy from time to time. Continued use of the bot after an update means you accept the revised policy.</p>

          <h2><span class="sn">08</span> Contact</h2>
          <p>For privacy questions or data requests, join the <a href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener">support server</a> or use the <a href="/support">Support page</a>.</p>

          <p class="prose-foot">By using Zenith, you consent to the collection and use of data as described in this Privacy Policy.</p>
        </div>
      </div>
    </section>
  `
};
