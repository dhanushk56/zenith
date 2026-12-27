'use strict';
// Page: /dashboard
module.exports = {
  title: "Dashboard | Zenith",
  description: "Log in with Discord to control every Zenith module: channels, welcome messages, AutoMod, logging, leveling, tickets, applications, verification, anti-nuke, counting, join to create, giveaways, embeds, moderation, reaction roles, notifications and more.",
  ogDescription: "Control every Zenith module from one dashboard: AutoMod, logging, leveling, tickets, applications, anti-nuke, counting, join to create, giveaways and an embed builder.",
  active: "dashboard",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  scripts: ["/assets/js/dashboard.js", "/assets/js/dashboard-panels.js", "/assets/js/dashboard-modules.js", "/assets/js/dashboard-builder.js", "/assets/js/dashboard-actions.js", "/assets/js/dashboard-sync.js", "/assets/js/dashboard-invite.js", "/assets/js/dashboard-more.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Control Center</span>
        <h1 class="page-title">Bot <span class="grad-silver">Dashboard</span></h1>
        <p class="page-lede">Manage every Zenith module from one place. Change channels, messages, filters, permissions and rewards without typing a command. Build and send embeds with a live preview, and run giveaways from the same page.</p>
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
            </div>
          </form>
        </div>

        <div id="dashPicker" class="dash-picker" hidden>
          <div class="dash-picker-head">
            <h2>Choose a server</h2>
            <p id="dashPickerUser">Pick the server you want to manage. You can switch any time from the dashboard.</p>
          </div>
          <div class="srv-grid" id="srvList"></div>
          <div class="srv-invite" id="srvInvite">
            <div class="srv-invite-head">
              <strong>Invite Zenith</strong>
              <span>Servers you manage where Zenith is not in yet.</span>
            </div>
            <div class="srv-invite-list" id="srvInviteList"></div>
            <a class="btn btn-primary btn-sm srv-invite-btn" id="srvInviteBtn" href="/invite" target="_blank" rel="noopener"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#plus"></use></svg> Invite Zenith</a>
          </div>
          <div class="dash-picker-foot">
            <button type="button" class="btn btn-ghost btn-sm" id="pickerDisconnectBtn"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#x"></use></svg> Disconnect</button>
          </div>
        </div>

        <div id="dashApp" class="dash-app" hidden>
          <aside class="dash-side">
            <button type="button" class="btn btn-ghost btn-sm side-switch" id="switchServerBtn"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#server"></use></svg> Choose another server</button>
            <div class="dash-nav" id="dashTabs" role="tablist" aria-label="Dashboard sections"></div>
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
            </div>
            <div class="dash-banner" id="dashBanner" role="status"></div>
            <div class="dash-panels" id="dashPanels"></div>
          </div>
        </div>
      </div>
    </section>
  `
};
