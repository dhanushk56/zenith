'use strict';
// Page: /terms
module.exports = {
  title: "Terms of Use | Zenith",
  description: "The rules for using the Zenith Discord bot and this website.",
  active: "legal",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Legal</span>
        <h1 class="page-title">Terms of <span class="grad-silver">Use</span></h1>
        <p class="page-lede">The rules for using the Zenith bot and this website.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:10px">
      <div class="container">
        <div class="prose-card prose reveal">
          <span class="legal-meta"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#book"></use></svg> Last updated: December 2026</span>
          <p>By inviting Zenith to your server or using this website, you agree to the following terms.</p>

          <h2><span class="sn">01</span> Acceptance of terms</h2>
          <p>By adding the bot to a Discord server, or by using the website, you accept these Terms of Use. If you do not agree, remove the bot and stop using the site.</p>

          <h2><span class="sn">02</span> Use of the bot</h2>
          <p>You agree to use Zenith in compliance with Discord's Terms of Service and Community Guidelines, and with the laws that apply to you. You are responsible for how you configure the bot in your server.</p>

          <h2><span class="sn">03</span> Data collection</h2>
          <p>The bot stores the minimal data needed to provide its features, such as server IDs, user IDs, channel settings, levels, tickets, applications and premium status. Details are described in the <a href="/privacy">Privacy Policy</a>.</p>

          <h2><span class="sn">04</span> Prohibited uses</h2>
          <ul>
            <li>Using the bot for illegal, abusive or harmful purposes.</li>
            <li>Harassment, spam or distribution of malicious content through the bot.</li>
            <li>Attempting to bypass AutoMod, anti-nuke, permissions or Premium limits.</li>
            <li>Attacking, overloading or reverse-engineering the bot or its dashboard API.</li>
          </ul>

          <h2><span class="sn">05</span> Premium</h2>
          <p>Premium is an optional per-server plan with no tiers, activated by the bot owner. Perks and limits may change over time. Premium may be removed for abuse, chargeback fraud or violations of these terms.</p>

          <h2><span class="sn">06</span> Availability</h2>
          <p>We work to keep Zenith online, but we do not guarantee uninterrupted or error-free service. We may modify, suspend or discontinue features or the bot at any time.</p>

          <h2><span class="sn">07</span> Changes to these terms</h2>
          <p>We may update these terms at any time. Continued use of the bot after a change means you accept the updated terms.</p>

          <h2><span class="sn">08</span> Contact</h2>
          <p>For questions about these terms, join the <a href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener">support server</a> or visit the <a href="/support">Support page</a>.</p>

          <p class="prose-foot">By using Zenith, you acknowledge that you have read and understood these Terms of Use.</p>
        </div>
      </div>
    </section>
  `
};
