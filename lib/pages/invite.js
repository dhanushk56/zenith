'use strict';
// Page: /invite
module.exports = {
  title: "Add Zenith to your server",
  description: "Invite Zenith, the all-in-one Discord bot, to your server.",
  active: null,
  noOg: true,
  footer: "min",
  mainAttrs: " class=\"center-page\"",
  headScriptsAfter: ["/assets/js/auth.js"],
  inlineScript: `
    (function () {
      var url = (window.ZENITH && window.ZENITH.inviteUrl) || document.getElementById("inviteNow").href;
      document.getElementById("inviteNow").href = url;
      var left = 6, out = document.getElementById("inviteCount");
      var timer = setInterval(function () {
        left -= 1;
        if (out) out.textContent = String(Math.max(0, left));
        if (left <= 0) { clearInterval(timer); window.location.href = url; }
      }, 1000);
    })();
  `,
  main: `
    <div class="invite-card">
      <img class="big-emblem" src="/assets/img/logo.svg" alt="Zenith emblem" width="112" height="112">
      <h1>Add <span class="grad-silver">Zenith</span> to your server</h1>
      <p>You will be sent to Discord to choose a server and approve the permissions Zenith asks for.</p>
      <div class="invite-actions">
        <a class="btn btn-primary btn-lg" id="inviteNow" href="https://discord.com/oauth2/authorize?client_id=1582945070095798365&permissions=1429033446655&scope=bot%20applications.commands"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Invite Now</a>
        <a class="btn btn-ghost btn-lg" href="/">Cancel</a>
      </div>
      <p class="invite-redirect">Redirecting automatically in <strong id="inviteCount">6</strong> seconds…</p>
    </div>
  `
};
