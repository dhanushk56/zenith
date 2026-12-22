'use strict';
// Page: /support
module.exports = {
  title: "Support — Zenith",
  description: "Get help with Zenith: join the support server, read the command docs or open the dashboard.",
  active: "support",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Support</span>
        <h1 class="page-title">We're Here to <span class="grad-silver">Help</span></h1>
        <p class="page-lede">Get answers, report a problem or request Premium for your server.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:16px">
      <div class="container">
        <div class="card-grid">
          <article class="info-card reveal">
            <div class="info-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg></div>
            <h3 class="info-title">Join our Discord server</h3>
            <p class="info-text">Get live help from the community and the bot owner. Ask about setup, Premium, a bug or a feature request.</p>
            <a class="btn btn-primary" href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#external"></use></svg> Join Support Server</a>
          </article>
          <article class="info-card reveal" style="--d:70ms">
            <div class="info-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#book"></use></svg></div>
            <h3 class="info-title">Documentation</h3>
            <p class="info-text">See every command in the bot, sorted by category, with the slash form, prefix version and a plain description.</p>
            <a class="btn btn-ghost" href="/commands"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#terminal"></use></svg> View Commands</a>
          </article>
          <article class="info-card reveal" style="--d:140ms">
            <div class="info-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#gear"></use></svg></div>
            <h3 class="info-title">Dashboard</h3>
            <p class="info-text">Connect with Discord to edit server settings from the browser. Zenith only lists servers you manage.</p>
            <a class="btn btn-ghost" href="/dashboard"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#sliders"></use></svg> Open Dashboard</a>
          </article>
        </div>

        <div class="prem-note reveal" style="max-width:860px;margin:26px auto 0">
          <svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#help"></use></svg>
          <span><strong>Common requests:</strong> Premium activation, data deletion and business questions are handled by the bot owner in the support server. Bug reports and suggestions can also be sent in Discord with <code>/rp bug</code> and <code>/rp suggest</code>. Check the <a href="/faq">FAQ</a> for quick answers first.</span>
        </div>
      </div>
    </section>
  `
};
