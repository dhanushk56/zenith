'use strict';
// Page: /404
module.exports = {
  title: "Page not found — Zenith",
  description: "The page you were looking for does not exist.",
  active: null,
  noOg: true,
  footer: "min",
  mainAttrs: " class=\"center-page\"",
  headScriptsAfter: ["/assets/js/auth.js"],
  main: `
    <div class="invite-card">
      <img class="big-emblem" src="/assets/img/logo.svg" alt="Zenith emblem" width="112" height="112">
      <p class="eyebrow" style="margin-bottom:10px">Error 404</p>
      <h1>Page <span class="grad-silver">not found</span></h1>
      <p>The page you were looking for does not exist or has moved. Let's get you back on course.</p>
      <div class="invite-actions">
        <a class="btn btn-primary btn-lg" href="/"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#arrow-right"></use></svg> Back to Home</a>
        <a class="btn btn-ghost btn-lg" href="/commands"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#terminal"></use></svg> View Commands</a>
      </div>
    </div>
  `
};
