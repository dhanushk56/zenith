/* Zenith dashboard: invite Zenith to servers you manage where the bot is absent. */
(function () {
  "use strict";

  const auth = window.ZenithAuth;
  if (!auth) return;

  const $ = (selector) => document.querySelector(selector);
  const esc = window.zenithEsc || ((value) => String(value == null ? "" : value));
  const icon = window.zenithIcon || (() => "");
  let seq = 0;
  let lastKey = "";
  let timer = 0;
  const RELOGIN_KEY = "zenith_invite_relogin";

  function fallbackInviteUrl() {
    return "https://discord.com/oauth2/authorize?client_id=1582945070095798365&permissions=1429033446655&scope=bot%20applications.commands";
  }

  function inviteUrlFor(guildId) {
    const baseUrl = (window.ZENITH && window.ZENITH.inviteUrl) || fallbackInviteUrl();
    try {
      const url = new URL(baseUrl);
      if (guildId) {
        url.searchParams.set("guild_id", String(guildId));
        url.searchParams.set("disable_guild_select", "true");
      }
      return url.toString();
    } catch (_) {
      return baseUrl;
    }
  }

  function iconUrl(guild) {
    if (!guild || !guild.icon) return null;
    if (/^https?:\/\//i.test(guild.icon)) return guild.icon;
    return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=128`;
  }

  function initials(name) {
    return String(name || "S").replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "S";
  }

  function avatarHtml(guild) {
    const url = iconUrl(guild);
    if (url) return `<img src="${esc(url)}" alt="">`;
    return esc(initials(guild && guild.name));
  }

  function normalize(raw, botIds) {
    const seen = new Set((botIds || []).map(String));
    const result = [];
    (Array.isArray(raw) ? raw : []).forEach((item) => {
      const guild = item && typeof item === "object" ? item : { id: item };
      const id = String(guild.id == null ? "" : guild.id);
      if (!id || seen.has(id)) return;
      seen.add(id);
      result.push({
        id,
        name: guild.name || "Server ••••" + id.slice(-4),
        icon: guild.icon || null,
      });
    });
    return result;
  }

  function renderInviteGuilds(list) {
    const box = $("#srvInviteList");
    if (!box) return;
    box.innerHTML = (list || [])
      .map(
        (guild) =>
          `<div class="srv-invite-row">` +
            `<span class="srv-avatar">${avatarHtml(guild)}</span>` +
            `<span class="srv-invite-name"><strong>${esc(guild.name)}</strong><small>Manage Server permission</small></span>` +
            `<a class="btn btn-ghost btn-sm srv-invite-go" href="${esc(inviteUrlFor(guild.id))}" target="_blank" rel="noopener">Invite</a>` +
          `</div>`
      )
      .join("");
    const button = $("#srvInviteBtn");
    if (button) button.href = inviteUrlFor("");
  }

  function showInviteOnlyState(hasInviteServers, inviteLoaded) {
    const connect = $("#dashConnect");
    const app = $("#dashPicker");
    if (!app || !app.hidden) return;
    if (connect) connect.hidden = true;
    app.hidden = false;
    const loaded = inviteLoaded !== false;
    const noManageable = loaded && !hasInviteServers;
    const srvList = $("#srvList");
    if (srvList) srvList.innerHTML = noManageable
      ? '<p class="srv-empty">No manageable servers.</p>'
      : '<p class="srv-empty">No servers with Zenith yet.</p>';
    const avatar = $("#dashAvatar");
    if (avatar) avatar.textContent = "Z";
    const name = $("#dashGuildName");
    if (name) name.textContent = loaded ? "Invite Zenith" : "Servers unavailable";
    const meta = $("#dashGuildMeta");
    if (meta) meta.textContent = !loaded
      ? "Could not load the servers you can invite Zenith to."
      : (noManageable ? "You need Manage Server permission in a server." : "Add Zenith to a server you manage.");
    const banner = $("#dashBanner");
    if (banner) {
      banner.className = "dash-banner";
      const text = !loaded
        ? "Could not load your invite server list. Reload the page to try again."
        : (noManageable
          ? "You don't have any manageable servers."
          : "Zenith is not in a server you manage yet. Use Invite Zenith in the server list.");
      banner.innerHTML = icon("alert") + "<span>" + text + "</span>";
    }
    const tabs = $("#dashTabs");
    if (tabs) tabs.innerHTML = "";
    const panels = $("#dashPanels");
    if (panels && !panels.children.length) {
      const inviteButton = `<a class="btn btn-primary" href="${esc(inviteUrlFor(""))}" target="_blank" rel="noopener">${icon("plus")} Invite Zenith</a>`;
      panels.innerHTML = !loaded
        ? `<div class="panel-card srv-empty-card">` +
            `<h3>${icon("alert")} Servers unavailable</h3>` +
            `<p class="pc-sub">Could not load the servers you can manage and invite Zenith to. Reload the page to try again.</p>` +
            inviteButton +
          `</div>`
        : (noManageable
          ? `<div class="panel-card srv-empty-card">` +
              `<h3>${icon("alert")} No manageable servers</h3>` +
              `<p class="pc-sub">You don't have any manageable servers. Ask for Manage Server permission, or invite Zenith to a server you manage.</p>` +
              inviteButton +
            `</div>`
          : `<div class="panel-card srv-empty-card">` +
              `<h3>${icon("plus")} Add Zenith to a server</h3>` +
              `<p class="pc-sub">Choose a server you manage in the Invite Zenith list, or use the button below to pick a server in Discord.</p>` +
              inviteButton +
            `</div>`);
    }
  }

  async function fetchBotIds(user) {
    try {
      let res = await auth.apiFetch("/api/auth/manageable");
      if (res.status === 404) {
        res = await auth.apiFetch(`/api/users/${encodeURIComponent(user.id)}/guilds`);
      }
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (!data) return null;
      return (Array.isArray(data.guild_ids) ? data.guild_ids : []).map(String);
    } catch (_) {
      return null;
    }
  }

  async function reloadForInviteToken() {
    try {
      if (sessionStorage.getItem(RELOGIN_KEY)) return false;
      sessionStorage.setItem(RELOGIN_KEY, "1");
    } catch (_) {
      return false;
    }
    try {
      await auth.startLogin(location.pathname + location.search);
      return true;
    } catch (_) {
      return false;
    }
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function retryableStatus(status) {
    return status === 429 || status === 502 || status === 503 || status === 504;
  }

  async function fetchInviteGuilds(botIds) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      let res;
      try {
        res = await auth.apiFetch("/api/auth/guilds");
      } catch (_) {
        if (attempt < 2) {
          await sleep(400 * (attempt + 1));
          continue;
        }
        return null;
      }
      if (res.status === 401 || res.status === 403) {
        await reloadForInviteToken();
        return null;
      }
      if (retryableStatus(res.status)) {
        if (attempt < 2) {
          await sleep(res.status === 429 ? 900 : 400 * (attempt + 1));
          continue;
        }
        return null;
      }
      if (!res.ok) return null;
      try { sessionStorage.removeItem(RELOGIN_KEY); } catch (_) {}
      const data = await res.json().catch(() => null);
      if (!data) return null;
      const raw = data.invite_guilds || data.guilds || data.manageable_guilds || [];
      return normalize(raw, botIds);
    }
    return null;
  }

  async function refresh() {
    const user = auth.user;
    if (!user) {
      renderInviteGuilds([]);
      return;
    }
    const request = ++seq;
    const botIds = await fetchBotIds(user);
    if (request !== seq) return;
    if (botIds === null) {
      renderInviteGuilds([]);
      return;
    }
    const inviteGuilds = await fetchInviteGuilds(botIds);
    if (request !== seq) return;
    if (inviteGuilds === null) {
      renderInviteGuilds([]);
      if (!botIds.length) showInviteOnlyState(false, false);
      return;
    }
    renderInviteGuilds(inviteGuilds);
    if (!botIds.length) showInviteOnlyState(inviteGuilds.length > 0, true);
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(refresh, 120);
  }

  function checkState() {
    const user = auth.user;
    const app = $("#dashApp");
    const picker = $("#dashPicker");
    const error = $("#connectError");
    const key = user
      ? [user.id, (app && !app.hidden) || (picker && !picker.hidden) ? "open" : "closed", error ? error.textContent : ""].join("|")
      : "anonymous";
    if (key === lastKey) return;
    lastKey = key;
    schedule();
  }

  document.addEventListener("zenith:auth", schedule);
  if (auth.ready && typeof auth.ready.then === "function") auth.ready.then(schedule);

  const observer = new MutationObserver(checkState);
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ["hidden", "class"],
    childList: true,
    subtree: true,
  });
  checkState();
})();
