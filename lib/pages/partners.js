'use strict';
// Page: /partners
module.exports = {
  title: "Partners | Zenith",
  description: "Want to work with Zenith? Here's how to partner with us.",
  active: "partners",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Partners</span>
        <h1 class="page-title">Zenith <span class="grad-silver">Partners</span></h1>
        <p class="page-lede">Communities and projects we work with to help you run your server.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:16px">
      <div class="container" style="max-width:900px">
        <div class="empty-card reveal">
          <div class="info-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#handshake"></use></svg></div>
          <h3>No featured partners right now</h3>
          <p>We are setting up the partner program. Want to partner with Zenith and help other communities discover it?</p>
          <a class="btn btn-primary" href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Get in Touch</a>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:10px">
      <div class="container">
        <div class="card-grid reveal">
          <article class="info-card">
            <div class="info-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#users"></use></svg></div>
            <h3 class="info-title">Community servers</h3>
            <p class="info-text">Run a community and want to grow together? We are happy to cross-promote active, well-run servers.</p>
          </article>
          <article class="info-card">
            <div class="info-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#code"></use></svg></div>
            <h3 class="info-title">Bots &amp; tools</h3>
            <p class="info-text">Build something that fits alongside Zenith, like a dashboard, a theme or a companion tool. Let's talk.</p>
          </article>
          <article class="info-card">
            <div class="info-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#sparkle"></use></svg></div>
            <h3 class="info-title">Creators</h3>
            <p class="info-text">Streamers and YouTubers can use Zenith's alert feeds and share it with their audience.</p>
          </article>
        </div>
      </div>
    </section>
  `
};
