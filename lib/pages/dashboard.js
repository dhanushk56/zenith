'use strict';
// Page: /dashboard
module.exports = {
  title: "Dashboard — Zenith",
  description: "Sign in with Discord to the Zenith bot dashboard: manage server channels, welcome messages, AutoMod, leveling and more, or open the preview.",
  ogDescription: "Connect to the Zenith bot dashboard: manage server channels, welcome messages, AutoMod, leveling and more, or open the preview.",
  active: "dashboard",
  footer: "full",
  scripts: ["/assets/js/dashboard.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Control Center</span>
        <h1 class="page-title">Bot <span class="grad-silver">Dashboard</span></h1>
        <p class="page-lede">Manage your servers through the bot's own dashboard API: change channels, welcome messages, AutoMod filters and leveling settings without typing a command.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:14px">
      <div class="container">
        <div id="dashConnect" class="dash-connect">
          <form id="connectForm" class="connect-card" novalidate>
            <h2><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plug"></use></svg> Sign in with Discord</h2>
            <div id="connectError" class="form-error" role="alert"></div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" id="connectBtn"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Login with Discord</button>
              <button type="button" id="previewBtn" hidden aria-hidden="true" tabindex="-1"></button>
            </div>
          </form>

        </div>

        <div id="dashApp" class="dash-app" hidden>
          <aside class="dash-side">
            <h3>Servers</h3>
            <div class="srv-list" id="srvList"></div>
            <div class="dash-side-foot">
              <button type="button" class="btn btn-ghost btn-sm" id="reloadBtn"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#refresh"></use></svg> Reload server</button>
              <button type="button" class="btn btn-ghost btn-sm" id="disconnectBtn"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#x"></use></svg> Disconnect</button>
            </div>
          </aside>
          <div class="dash-main">
            <div class="dash-head">
              <div class="srv-avatar" id="dashAvatar">Z</div>
              <div>
                <h2 id="dashGuildName">Server</h2>
                <p id="dashGuildMeta"></p>
              </div>
              <span class="pill gold" id="dashModePill">Preview</span>
            </div>
            <div class="dash-banner" id="dashBanner" role="status"></div>
            <div class="dash-tabs" role="tablist" aria-label="Dashboard sections">
              <button type="button" class="dash-tab active" data-tab="overview" role="tab" aria-selected="true">Overview</button>
              <button type="button" class="dash-tab" data-tab="general" role="tab" aria-selected="false">General</button>
              <button type="button" class="dash-tab" data-tab="welcome" role="tab" aria-selected="false">Welcome</button>
              <button type="button" class="dash-tab" data-tab="automod" role="tab" aria-selected="false">AutoMod</button>
              <button type="button" class="dash-tab" data-tab="leveling" role="tab" aria-selected="false">Leveling</button>
            </div>
            <form class="dash-panel active" data-panel="overview" id="tab-overview" novalidate></form>
            <form class="dash-panel" data-panel="general" id="tab-general" novalidate></form>
            <form class="dash-panel" data-panel="welcome" id="tab-welcome" novalidate></form>
            <form class="dash-panel" data-panel="automod" id="tab-automod" novalidate></form>
            <form class="dash-panel" data-panel="leveling" id="tab-leveling" novalidate></form>
          </div>
        </div>
      </div>
    </section>
  `
};
