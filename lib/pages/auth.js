'use strict';
// Page: /auth
module.exports = {
  title: "Signing in — Zenith",
  description: "Completing your Discord sign-in for Zenith.",
  active: null,
  noOg: true,
  robots: "noindex",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  bodyAttrs: " data-auth-view=\"callback\"",
  main: `
    <section class="login-stage">
      <div class="login-card auth-callback-card">
        <div class="login-emblem">
          <img src="/assets/img/logo.svg" alt="Zenith emblem" width="96" height="96">
        </div>
        <div class="auth-spinner" aria-hidden="true"></div>
        <h1 class="login-title">Signing you in…</h1>
        <p class="login-lede" id="authStatus">Checking your Discord account.</p>
        <div id="authError" class="form-error" role="alert"></div>
        <a class="btn btn-primary btn-lg login-discord-btn" id="authRetry" href="/login" hidden>Back to login</a>
      </div>
    </section>
  `
};
