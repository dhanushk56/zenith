'use strict';
// Page: /login
module.exports = {
  title: "Login — Zenith",
  description: "Sign in to Zenith with Discord to manage your servers from the dashboard and write reviews.",
  active: null,
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  bodyAttrs: " data-auth-view=\"login\"",
  main: `
    <section class="login-stage">
      <div class="login-card">
        <div class="login-emblem">
          <img src="/assets/img/logo.svg" alt="Zenith emblem" width="96" height="96">
        </div>
        <h1 class="login-title">Sign in to <span class="grad-silver">Zenith</span></h1>
        <p class="login-lede">One Discord login for the server dashboard and community reviews.</p>
        <div class="login-perks" aria-label="Login benefits">
          <span class="login-perk"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#sliders"></use></svg> Server dashboard</span>
          <span class="login-perk"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#star"></use></svg> Community reviews</span>
        </div>
        <div id="loginError" class="form-error" role="alert"></div>
        <button type="button" class="btn btn-primary btn-lg login-discord-btn" id="loginDiscordBtn">
          <svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Continue with Discord
        </button>
        <p class="login-secure"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#lock"></use></svg> Zenith never sees your Discord password.</p>
        <p class="login-terms">By continuing, you agree to our <a href="/terms">Terms of Use</a> and <a href="/privacy">Privacy Policy</a>.</p>
      </div>
    </section>
  `
};
