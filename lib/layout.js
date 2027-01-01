'use strict';
/* Shared page shell: <head>, header/nav and footer. Every page in lib/pages
   exports its own content and is wrapped by renderPage(). */

/* Premium nav link. The desktop copy sits after Dashboard. The mobile copy sits
   after Support, right above Add to Discord, so the mobile menu DOM order matches
   its visual order. CSS shows one copy at a time. */
const premiumLink = (slot) => `<a class="nav-premium nav-premium-${slot}" href="/premium"><svg class="ico nav-premium-crown" aria-hidden="true"><use href="/assets/img/icons.svg#crown"></use></svg><span>Premium</span></a>`;

const NAV = `<header class="nav" id="siteNav">
  <div class="container nav-inner">
    <a class="brand" href="/" aria-label="Zenith home">
      <img class="brand-mark" src="/assets/img/logo.svg" alt="" width="38" height="38">
      <span class="brand-name">Zenith</span>
    </a>
    <nav class="nav-links" id="navLinks" aria-label="Main navigation">
      <a href="/">Home</a><a href="/commands">Commands</a><a href="/dashboard">Dashboard</a>${premiumLink("top")}<a href="/reviews">Reviews</a><a href="/partners">Partners</a><div class="nav-drop"><button type="button" class="nav-drop-btn" aria-expanded="false" aria-haspopup="true">Legal <svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#chevron-down"></use></svg></button><div class="nav-menu" role="menu"><a href="/privacy" role="menuitem">Privacy Policy</a><a href="/terms" role="menuitem">Terms of Use</a></div></div><a href="/support">Support</a>${premiumLink("bottom")}<a class="btn btn-primary btn-sm nav-cta-mobile" href="/invite"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Add to Discord</a>
    </nav>
    <div class="nav-actions">
      <a class="btn btn-primary btn-sm nav-cta" href="/invite"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Add to Discord</a>
      <button type="button" class="nav-toggle" id="navToggle" aria-label="Toggle menu" aria-expanded="false" aria-controls="navLinks"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>`;

const FOOTERS = {
  full: `<footer class="footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <a class="brand" href="/" aria-label="Zenith home">
        <img class="brand-mark" src="/assets/img/logo.svg" alt="" width="38" height="38">
        <span class="brand-name">Zenith</span>
      </a>
      <p class="footer-blurb">An all-in-one Discord bot with moderation, AutoMod, tickets, applications, economy, games, leveling and creator notifications.</p>
      <span class="status-pill" data-status-pill><i></i><span>Checking status…</span></span>
    </div>
    <div class="footer-col">
      <h4>Quick Links</h4>
      <ul>
        <li><a href="/invite">Add Bot</a></li>
        <li><a href="/commands">Commands</a></li>
        <li><a href="/dashboard">Dashboard</a></li>
        <li><a href="/premium">Premium</a></li>
        <li><a href="/faq">FAQ</a></li>
        <li><a href="/reviews">Reviews</a></li>
        <li><a href="/partners">Partners</a></li>
        <li><a href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener">Support Server</a></li>
      </ul>
    </div>
    <div class="footer-col">
      <h4>Legal</h4>
      <ul>
        <li><a href="/privacy">Privacy Policy</a></li>
        <li><a href="/terms">Terms of Use</a></li>
        <li><a href="/support">Contact Us</a></li>
      </ul>
    </div>
    <div class="footer-col">
      <h4>Statistics</h4>
      <dl class="foot-stats">
        <div><dt>Servers</dt><dd data-stat="servers">--</dd></div>
        <div><dt>Users</dt><dd data-stat="users">--</dd></div>
        <div><dt>Uptime</dt><dd data-stat="uptime">--</dd></div>
      </dl>
    </div>
  </div>
  <div class="container footer-bottom">
    <span>© <span data-year>2026</span> Zenith. All rights reserved.</span>
    <span><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></span>
  </div>
</footer>`,
  min: `<footer class="footer" style="margin-top:0">
  <div class="container footer-bottom" style="border-top:0;justify-content:center;padding-bottom:34px">
    <span>© <span data-year>2026</span> Zenith. All rights reserved. · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></span>
  </div>
</footer>`
};

const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;");

function nav(active) {
  if (active == null) return NAV;
  if (active === "legal") return NAV.replace('class="nav-drop-btn"', 'class="nav-drop-btn is-active"');
  if (active === "premium") return NAV.replace(/<a class="nav-premium nav-premium-(top|bottom)" href="\/premium"/g, '<a class="nav-premium is-active nav-premium-$1" href="/premium" aria-current="page"');
  const href = active === "index" ? "/" : "/" + active;
  return NAV.replace('<a href="' + href + '">', '<a href="' + href + '" class="is-active" aria-current="page">');
}

const ASSET_VERSION = "20270101c";
const assetUrl = (url) => {
  const value = String(url || "");
  if (!value.startsWith("/assets/") || value.includes("?")) return value;
  return value + "?v=" + ASSET_VERSION;
};

function renderPage(page) {
  const ogTitle = page.ogTitle || page.title;
  const ogDesc = page.ogDescription || page.description;
  const og = page.noOg ? "" : '  <meta property="og:title" content="' + attr(ogTitle) + '">\n' +
    '  <meta property="og:description" content="' + attr(ogDesc) + '">\n' +
    '  <meta property="og:type" content="website">\n';
  const robots = page.robots ? '  <meta name="robots" content="' + attr(page.robots) + '">\n' : "";
  const headScripts = (page.headScripts || []).map((s) => '  <script src="' + assetUrl(s) + '"></script>\n').join("");
  const headAfter = (page.headScriptsAfter || []).map((s) => '  <script src="' + assetUrl(s) + '"></script>\n').join("");
  const tail = (page.scripts || []).map((s) => '  <script src="' + assetUrl(s) + '"></script>\n').join("");
  const inline = page.inlineScript ? '  <script>' + page.inlineScript + '</script>\n' : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${page.title}</title>
  <meta name="description" content="${attr(page.description)}">
${robots}  <meta name="theme-color" content="#040d1c">
${og}  <link rel="icon" type="image/svg+xml" href="/assets/img/logo.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Orbitron:wght@500;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/styles.css?v=${ASSET_VERSION}">
  <noscript><style>.reveal{opacity:1;transform:none}</style></noscript>
  <script src="/assets/js/config.js?v=${ASSET_VERSION}"></script>
${headScripts}  <script src="/assets/js/site.js?v=${ASSET_VERSION}"></script>
${headAfter}</head>
<body${page.bodyAttrs || ""}>
  <a class="skip-link" href="#main">Skip to content</a>
  ${nav(page.active)}
  <main id="main"${page.mainAttrs || ""}>${page.main}</main>
  ${FOOTERS[page.footer || "full"]}
${tail}${inline}</body>
</html>
`;
}

module.exports = { renderPage };
