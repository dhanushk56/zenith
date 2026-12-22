/* Zenith — server dashboard. Uses the site-wide Discord login (ZenithAuth). */
(function () {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const esc = window.zenithEsc || ((value) => String(value == null ? "" : value));
  const icon = (name) => (window.zenithIcon ? window.zenithIcon(name) : "");
  const auth = window.ZenithAuth;

  const CHANNEL_FIELDS = [
    ["mod_log_channel", "Mod log channel", "Moderation actions, jails and AutoMod escalations."],
    ["welcome_channel", "Welcome channel", "Where new member greetings are posted."],
    ["goodbye_channel", "Goodbye channel", "Where member leave messages are posted."],
    ["level_channel", "Level-up channel", "Where level-up messages go. Leave empty to post in place."],
    ["ticket_log_channel", "Ticket log channel", "Ticket opens, closes, transcripts and reviews."],
    ["report_channel", "Report channel", "Member reports submitted with /rp report."],
    ["suggestion_channel", "Suggestion channel", "Suggestions submitted with /rp suggest."],
    ["bug_report_channel", "Bug report channel", "Bug reports submitted with /rp bug."],
    ["invite_log_channel", "Invite log channel", "Join and leave invite tracking."],
    ["forum_lock_log_channel", "Forum lock log channel", "Auto-lock events from the forum lock module."],
  ];

  const el = {
    connect: $("#dashConnect"),
    app: $("#dashApp"),
    form: $("#connectForm"),
    connectError: $("#connectError"),
    connectBtn: $("#connectBtn"),
    srvList: $("#srvList"),
    reloadBtn: $("#reloadBtn"),
    disconnectBtn: $("#disconnectBtn"),
    avatar: $("#dashAvatar"),
    name: $("#dashGuildName"),
    meta: $("#dashGuildMeta"),
    banner: $("#dashBanner"),
    tabs: $$(".dash-tab"),
    panels: $$(".dash-panel"),
  };
  if (!el.app) return;

  const state = {
    user: null,
    guildIds: [],
    cache: {},
    current: null,
    tab: "overview",
    requestSeq: 0,
    ready: false,
  };

  const base = () => (auth && auth.apiBase) || "";

  const byId = (id) => document.getElementById(id);
  const valueOf = (id) => {
    const node = byId(id);
    return node ? String(node.value) : "";
  };
  const checked = (id) => {
    const node = byId(id);
    return !!(node && node.checked);
  };
  const nullableValue = (value) => {
    if (value === "" || value == null) return null;
    return /^\d+$/.test(String(value)) ? Number(value) : String(value);
  };
  const formatNumber = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString("en-US") : "—";
  };
  const channelName = (settings, id) => {
    if (!id) return null;
    const channel = (settings.channels || []).find((item) => String(item.id) === String(id));
    return channel ? "#" + channel.name : "Deleted channel";
  };
  const initials = (name, length = 2) =>
    String(name || "S").replace(/[^a-z0-9]/gi, "").slice(0, length).toUpperCase() || "S";

  function errorDetail(data, fallback) {
    if (!data) return fallback;
    return data.detail || data.error || data.message || fallback;
  }

  async function readError(res, fallback) {
    let message = fallback;
    try { message = errorDetail(await res.json(), fallback); } catch (_) {}
    const error = new Error(message);
    error.status = res.status;
    return error;
  }

  /* ------------------------------------------------------------ view state */
  function showConnect() {
    el.app.hidden = true;
    el.connect.hidden = false;
  }

  function showApp() {
    el.connect.hidden = true;
    el.app.hidden = false;
  }

  function setConnectError(message) {
    el.connectError.textContent = message || "";
    el.connectError.classList.toggle("show", !!message);
  }

  function resetWorkspace() {
    state.user = null;
    state.guildIds = [];
    state.cache = {};
    state.current = null;
    state.tab = "overview";
    state.requestSeq += 1;
    if (el.srvList) el.srvList.innerHTML = "";
    setConnectError("");
    showConnect();
  }

  function failSession(message) {
    resetWorkspace();
    if (auth && auth.user) auth.logout({ redirect: false });
    setConnectError(message || "Your Discord login expired. Sign in again.");
  }

  /* ----------------------------------------------------------- connect flow */
  if (el.form) {
    el.form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setConnectError("");
      if (!auth) {
        setConnectError("Login is not available right now.");
        return;
      }
      const original = el.connectBtn.innerHTML;
      el.connectBtn.disabled = true;
      el.connectBtn.textContent = "Connecting…";
      try {
        await auth.startLogin(location.pathname + location.search);
      } catch (error) {
        setConnectError((error && error.message) || "Could not connect.");
        el.connectBtn.disabled = false;
        el.connectBtn.innerHTML = original;
      }
    });
  }

  /* ------------------------------------------------------------- bot calls */
  async function loadGuilds() {
    const user = state.user;
    const res = await auth.apiFetch(`/api/users/${encodeURIComponent(user.id)}/guilds`);
    if (!res.ok) throw await readError(res, `Could not load your servers (${res.status}).`);
    let data = null;
    try { data = await res.json(); } catch (_) {}
    const ids = ((data && data.guild_ids) || []).map(String);
    if (!ids.length) {
      throw new Error("No servers found where you have Administrator or Manage Server permission.");
    }
    state.guildIds = ids;
    state.cache = {};
    state.current = null;
    state.tab = "overview";
    showApp();
    document.dispatchEvent(new Event("zenith:refresh-stats"));
    await selectGuild(ids[0]);
  }

  async function bootWithUser(user) {
    if (!user) {
      resetWorkspace();
      return;
    }
    state.user = {
      id: String(user.id),
      username: user.username || "Discord user",
      avatar: user.avatar || null,
    };
    setConnectError("");
    try {
      await loadGuilds();
    } catch (error) {
      showConnect();
      if (error && error.status === 401) {
        failSession("Your Discord login expired. Sign in again.");
      } else {
        setConnectError((error && error.message) || "Could not load your servers.");
      }
    }
  }

  async function fetchSettings(guildId) {
    const userId = state.user.id;
    const res = await auth.apiFetch(
      `${base()}/api/guilds/${encodeURIComponent(guildId)}/settings?user_id=${encodeURIComponent(userId)}`
    );
    if (!res.ok) throw await readError(res, `Could not load this server (${res.status}).`);
    return res.json();
  }

  async function selectGuild(id) {
    const guildId = String(id);
    state.current = guildId;
    state.tab = "overview";
    renderGuildList();

    if (!state.cache[guildId]) {
      const requestId = ++state.requestSeq;
      el.name.textContent = "Loading server…";
      el.meta.textContent = "";
      try {
        const settings = await fetchSettings(guildId);
        if (requestId !== state.requestSeq || state.current !== guildId || !state.user) return;
        state.cache[guildId] = settings;
      } catch (error) {
        if (requestId !== state.requestSeq || state.current !== guildId) return;
        if (error && error.status === 401) {
          failSession("Your Discord login expired. Sign in again.");
          return;
        }
        if (window.zenithToast) window.zenithToast((error && error.message) || "Could not load this server.", "err");
        el.name.textContent = "Could not load server";
        return;
      }
    }
    renderWorkspace();
  }

  async function reloadGuild() {
    if (!state.current || !state.user) return;
    const guildId = state.current;
    el.reloadBtn.disabled = true;
    try {
      const settings = await fetchSettings(guildId);
      if (state.current !== guildId || !state.user) return;
      state.cache[guildId] = settings;
      renderWorkspace();
      if (window.zenithToast) window.zenithToast("Server settings reloaded.", "ok");
    } catch (error) {
      if (error && error.status === 401) {
        failSession("Your Discord login expired. Sign in again.");
      } else if (window.zenithToast) {
        window.zenithToast((error && error.message) || "Could not reload the server.", "err");
      }
    } finally {
      el.reloadBtn.disabled = false;
    }
  }

  function mergeSettings(settings, patch) {
    Object.keys(patch).forEach((key) => {
      if (key === "user_id") return;
      if (key === "automod") {
        settings.automod = Object.assign({}, settings.automod || {}, patch.automod);
      } else if (key === "prefix") {
        settings.prefix = patch.prefix;
      } else {
        settings[key] = patch[key];
      }
    });
  }

  async function saveSettings(form, data, button) {
    if (!state.user || !state.current) return;
    const original = button.innerHTML;
    button.disabled = true;
    button.textContent = "Saving…";
    try {
      const res = await auth.apiFetch(`${base()}/api/guilds/${encodeURIComponent(state.current)}/settings`, {
        method: "POST",
        body: JSON.stringify(Object.assign({ user_id: state.user.id }, data)),
      });
      if (!res.ok) throw await readError(res, `Save failed (${res.status}).`);
      const guildId = state.current;
      if (!state.cache[guildId]) return;
      mergeSettings(state.cache[guildId], data);
      renderWorkspace();
      if (window.zenithToast) window.zenithToast("Settings saved to the bot.", "ok");
    } catch (error) {
      if (error && error.status === 401) {
        failSession("Your Discord login expired. Sign in again.");
      } else if (window.zenithToast) {
        window.zenithToast((error && error.message) || "Could not save settings.", "err");
      }
    } finally {
      button.disabled = false;
      button.innerHTML = original;
    }
  }

  /* -------------------------------------------------------------- rendering */
  function guildAvatarHtml(guild, id) {
    if (guild && guild.icon) return `<img src="${esc(guild.icon)}" alt="">`;
    return esc(initials(guild && guild.name, 2));
  }

  function renderGuildList() {
    if (!el.srvList) return;
    el.srvList.innerHTML = state.guildIds
      .map((id) => {
        const cached = state.cache[id];
        const name = cached && cached.guild ? cached.guild.name : "Server ••••" + id.slice(-4);
        const avatar = guildAvatarHtml(cached && cached.guild, id);
        return (
          `<button type="button" class="srv-btn${id === state.current ? " active" : ""}" data-guild="${esc(id)}">` +
            `<span class="srv-avatar">${avatar}</span>` +
            `<span style="min-width:0"><strong>${esc(name)}</strong><small>ID ${esc(id)}</small></span>` +
          `</button>`
        );
      })
      .join("");
    $$(".srv-btn", el.srvList).forEach((button) => {
      button.addEventListener("click", () => selectGuild(button.dataset.guild));
    });
  }

  function renderGuildHeader(settings) {
    const guild = settings.guild || {};
    el.avatar.innerHTML = guild.icon ? `<img src="${esc(guild.icon)}" alt="">` : esc(initials(guild.name, 2));
    el.name.textContent = guild.name || "Server";
    el.meta.textContent =
      `${formatNumber(guild.member_count || 0)} members · Prefix ${settings.prefix || "!!"} · Server ID ${guild.id || state.current}`;
    el.banner.className = "dash-banner ok";
    el.banner.innerHTML =
      icon("check-circle") + `<span>Signed in as ${esc((state.user && state.user.username) || "Discord user")}.</span>`;
  }

  function tabOverview(settings) {
    const automod = settings.automod || {};
    const automodCount = ["enabled", "anti_spam", "anti_invite", "anti_links", "caps_filter"].filter(
      (key) => automod[key]
    ).length;
    const levelRoles = Object.keys(settings.level_roles || {}).length;
    const applications = Object.keys(settings.applications || {}).length;
    const welcomeActive = settings.welcome_enabled !== false && !!settings.welcome_channel;

    const tiles = [
      ["Prefix", settings.prefix || "!!", "Command prefix"],
      ["Members", formatNumber((settings.guild || {}).member_count || 0), "In this server"],
      ["Welcome channel", channelName(settings, settings.welcome_channel) || "Off", welcomeActive ? "Greeting new members" : "Not active"],
      ["Mod logs", channelName(settings, settings.mod_log_channel) || "Not set", (settings.logging || {}).enabled ? "Logging is on" : "Logging is off"],
      ["AutoMod", `${automodCount}/5`, automod.enabled ? "Modules switched on" : "AutoMod disabled"],
      ["Leveling", settings.leveling_enabled ? "On" : "Off", `${levelRoles} role reward${levelRoles === 1 ? "" : "s"}`],
      ["Applications", String(applications), applications ? "Forms configured" : "No forms yet"],
      ["Tickets", settings.ticket_category || "Tickets", "Ticket category name"],
    ];

    const modules = [
      ["Welcome system", settings.welcome_enabled !== false && !!settings.welcome_channel],
      ["Welcome embeds", settings.welcome_embed !== false],
      ["Goodbye messages", !!settings.goodbye_channel],
      ["Welcome DM", !!settings.welcome_dm],
      ["AutoMod", !!automod.enabled],
      ["Logging", !!(settings.logging || {}).enabled],
      ["Leveling", !!settings.leveling_enabled],
      ["Anti-Nuke", !!(settings.antinuke || {}).enabled],
      ["Verification", !!settings.verification_role_id],
      ["Invite tracking", !!settings.invite_log_channel],
      ["Counting", !!(settings.counting || {}).channel],
      ["Join to Create", !!(settings.jtc || {}).jtc_channel],
      ["Auto-translate", Object.values(settings.autotranslate || {}).some((item) => item && item.enabled)],
    ];

    return (
      '<div class="tile-grid">' +
        tiles
          .map(
            ([label, value, sub]) =>
              `<div class="tile"><div class="tile-label">${esc(label)}</div><div class="tile-value">${esc(value)}</div><div class="tile-sub">${esc(sub)}</div></div>`
          )
          .join("") +
      "</div>" +
      `<div class="panel-card"><h3>${icon("activity")} Module snapshot</h3>` +
        '<p class="pc-sub">A read-only look at what is switched on for this server.</p>' +
        '<div class="switch-list">' +
          modules
            .map(([label, on]) => `<div class="switch-row"><div><strong>${esc(label)}</strong></div>${pill(on)}</div>`)
            .join("") +
        "</div></div>"
    );
  }

  function tabGeneral(settings) {
    const channels = CHANNEL_FIELDS.map(([key, label, hint]) =>
      selectField("g_" + key, label, settings[key], settings, hint)
    ).join("");

    return (
      `<div class="panel-card"><h3>${icon("sliders")} Channels</h3>` +
        '<p class="pc-sub">Where Zenith posts logs and messages. Channels are loaded from your server.</p>' +
        `<div class="form-grid">${channels}` +
          textField("g_ticket_category", "Ticket category name", settings.ticket_category || "Tickets", {
            hint: "The Discord category that holds new ticket channels.",
          }) +
          textField("g_prefix", "Server prefix", settings.prefix || "!!", {
            maxlength: 5,
            hint: "Premium servers can add up to 5 prefixes. This form updates the main one.",
          }) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("gear")} Core switches</h3><div class="switch-list">` +
        switchRow("g_welcome_enabled", "Welcome messages", "Greet new members when they join the server.", settings.welcome_enabled !== false) +
        switchRow("g_welcome_embed", "Embed style welcome", "Send welcome messages as embeds instead of plain text.", settings.welcome_embed !== false) +
        switchRow("g_goodbye_embed", "Embed style goodbye", "Send goodbye messages as embeds instead of plain text.", settings.goodbye_embed !== false) +
      "</div></div>" +
      saveActions("Save general settings")
    );
  }

  function tabWelcome(settings) {
    return (
      `<div class="panel-card"><h3>${icon("sparkle")} Welcome message</h3>` +
        '<p class="pc-sub">Placeholders: <code>{user}</code>, <code>{username}</code>, <code>{servername}</code>, <code>{id}</code>.</p>' +
        '<div class="form-grid">' +
          textField("g_welcome_embed_title", "Embed title", settings.welcome_embed_title, { span: true }) +
          textField("g_welcome_embed_description", "Embed description", settings.welcome_embed_description, { span: true, textarea: true, rows: 3 }) +
          textField("g_welcome_embed_footer", "Embed footer", settings.welcome_embed_footer) +
          textField("g_welcome_outside_content", "Text outside the embed", settings.welcome_outside_content) +
          textField("g_welcome_dm", "Direct message to new members", settings.welcome_dm, {
            span: true,
            textarea: true,
            rows: 2,
            hint: "Leave empty to turn welcome DMs off.",
          }) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("message")} Goodbye message</h3><div class="form-grid">` +
        textField("g_goodbye_embed_description", "Embed description", settings.goodbye_embed_description, { span: true, textarea: true, rows: 2 }) +
        textField("g_goodbye_embed_footer", "Embed footer", settings.goodbye_embed_footer) +
        textField("g_goodbye_outside_content", "Text outside the embed", settings.goodbye_outside_content) +
      "</div></div>" +
      saveActions("Save welcome settings")
    );
  }

  function tabAutomod(settings) {
    const automod = settings.automod || {};
    return (
      `<div class="panel-card"><h3>${icon("shield")} AutoMod modules</h3>` +
        '<p class="pc-sub">Filters run on every message unless a channel, role or member is whitelisted with <code>/am whitelist</code>.</p>' +
        '<div class="switch-list">' +
          switchRow("g_am_enabled", "Enable AutoMod", "Master switch for every AutoMod filter on this server.", !!automod.enabled) +
          switchRow("g_am_anti_spam", "Anti-spam", "Delete repeated messages sent in quick succession.", automod.anti_spam !== false) +
          switchRow("g_am_anti_invite", "Anti-invite", "Delete Discord invite links.", automod.anti_invite !== false) +
          switchRow("g_am_anti_links", "Anti-links", "Delete links to external websites.", !!automod.anti_links) +
          switchRow("g_am_caps_filter", "Caps filter", "Delete messages written mostly in capital letters.", automod.caps_filter !== false) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("alert")} Limits, words and logs</h3><div class="form-grid">` +
        textField("g_am_mention_limit", "Max mentions per message", automod.mention_limit == null ? 5 : automod.mention_limit, {
          type: "number",
          min: 1,
          max: 50,
          hint: "Messages that mention more members than this are removed.",
        }) +
        selectField("g_am_log_channel", "AutoMod log channel", automod.log_channel, settings, "Where AutoMod actions and escalations are logged.") +
        textField("g_am_bad_words", "Blocked words", Array.isArray(automod.bad_words) ? automod.bad_words.join(", ") : "", {
          span: true,
          textarea: true,
          rows: 3,
          hint: "Separate words with commas. Leave empty to keep the default list unchanged.",
        }) +
      "</div></div>" +
      saveActions("Save AutoMod settings")
    );
  }

  function tabLeveling(settings) {
    const roles = Object.keys(settings.level_roles || {}).length;
    const channelBlacklist = (settings.xp_blacklist || []).length;
    const roleBlacklist = (settings.xp_role_blacklist || []).length;
    return (
      `<div class="panel-card"><h3>${icon("chart")} Leveling</h3>` +
        '<p class="pc-sub">Members earn XP from messages on a cooldown. Configure rewards and blacklists in Discord with <code>/lv role</code>, <code>/lv bl</code> and <code>/lv blrole</code>.</p>' +
        '<div class="switch-list">' +
          switchRow("g_leveling_enabled", "Enable leveling", "Track XP and announce level-ups for this server.", !!settings.leveling_enabled) +
        "</div>" +
        '<div class="form-grid" style="margin-top:16px">' +
          selectField("g_level_channel", "Level-up channel", settings.level_channel, settings, "Leave empty to post level-up messages in the channel where the member chatted.") +
        "</div></div>" +
      '<div class="tile-grid">' +
        `<div class="tile"><div class="tile-label">Role rewards</div><div class="tile-value cyan">${roles}</div><div class="tile-sub">Levels with a reward role</div></div>` +
        `<div class="tile"><div class="tile-label">Channel blacklist</div><div class="tile-value">${channelBlacklist}</div><div class="tile-sub">Channels without XP</div></div>` +
        `<div class="tile"><div class="tile-label">Role blacklist</div><div class="tile-value">${roleBlacklist}</div><div class="tile-sub">Roles without XP</div></div>` +
        `<div class="tile"><div class="tile-label">Level-up style</div><div class="tile-value">${esc((settings.level_up_config || {}).mode || "Embed")}</div><div class="tile-sub">Change with /lv display</div></div>` +
      "</div>" +
      saveActions("Save leveling settings")
    );
  }

  /* -------------------------------------------------------- form fragments */
  function selectField(id, label, selected, settings, hint) {
    const options = ['<option value="">— Not set —</option>']
      .concat(
        (settings.channels || []).map(
          (channel) =>
            `<option value="${esc(channel.id)}"${String(selected || "") === String(channel.id) ? " selected" : ""}>#${esc(channel.name)}</option>`
        )
      )
      .join("");
    return (
      `<div class="field"><label for="${id}">${esc(label)}</label><select id="${id}">${options}</select>` +
      (hint ? `<span class="field-hint">${esc(hint)}</span>` : "") +
      "</div>"
    );
  }

  function textField(id, label, value, options = {}) {
    const span = options.span ? " span-2" : "";
    const control = options.textarea
      ? `<textarea id="${id}" rows="${options.rows || 3}" placeholder="${esc(options.placeholder || "")}">${esc(value || "")}</textarea>`
      : `<input id="${id}" type="${options.type || "text"}" value="${esc(value == null ? "" : value)}" placeholder="${esc(options.placeholder || "")}"` +
        (options.maxlength ? ` maxlength="${options.maxlength}"` : "") +
        (options.min != null ? ` min="${options.min}"` : "") +
        (options.max != null ? ` max="${options.max}"` : "") +
        ">";
    return (
      `<div class="field${span}"><label for="${id}">${esc(label)}</label>${control}` +
      (options.hint ? `<span class="field-hint">${esc(options.hint)}</span>` : "") +
      "</div>"
    );
  }

  function switchRow(id, label, hint, on) {
    return (
      `<div class="switch-row"><div><strong>${esc(label)}</strong><small>${esc(hint)}</small></div>` +
      `<label class="switch"><input type="checkbox" id="${id}"${on ? " checked" : ""}><span></span></label></div>`
    );
  }

  function pill(on, onLabel = "On", offLabel = "Off") {
    return on ? `<span class="pill">${esc(onLabel)}</span>` : `<span class="pill off">${esc(offLabel)}</span>`;
  }

  function saveActions(label) {
    return (
      `<div class="form-actions"><button type="submit" class="btn btn-primary">${icon("check")} ${esc(label)}</button>` +
      '<span class="field-hint">Saved through <code>POST /api/guilds/{id}/settings</code></span></div>'
    );
  }

  /* ------------------------------------------------------------ form data */
  const builders = {
    general() {
      const data = {
        ticket_category: valueOf("g_ticket_category").trim() || "Tickets",
        welcome_enabled: checked("g_welcome_enabled"),
        welcome_embed: checked("g_welcome_embed"),
        goodbye_embed: checked("g_goodbye_embed"),
      };
      CHANNEL_FIELDS.forEach(([key]) => {
        data[key] = nullableValue(valueOf("g_" + key));
      });
      const prefix = valueOf("g_prefix").trim();
      if (prefix) data.prefix = prefix;
      return data;
    },
    welcome() {
      const dm = valueOf("g_welcome_dm").trim();
      return {
        welcome_embed_title: valueOf("g_welcome_embed_title").trim() || null,
        welcome_embed_description: valueOf("g_welcome_embed_description").trim() || null,
        welcome_embed_footer: valueOf("g_welcome_embed_footer").trim() || null,
        welcome_outside_content: valueOf("g_welcome_outside_content") || null,
        welcome_dm: dm || null,
        goodbye_embed_description: valueOf("g_goodbye_embed_description").trim() || null,
        goodbye_embed_footer: valueOf("g_goodbye_embed_footer").trim() || null,
        goodbye_outside_content: valueOf("g_goodbye_outside_content") || null,
      };
    },
    automod() {
      const mentionLimit = parseInt(valueOf("g_am_mention_limit"), 10);
      const badWords = valueOf("g_am_bad_words")
        .split(",")
        .map((word) => word.trim())
        .filter(Boolean);
      const automod = {
        enabled: checked("g_am_enabled"),
        anti_spam: checked("g_am_anti_spam"),
        anti_invite: checked("g_am_anti_invite"),
        anti_links: checked("g_am_anti_links"),
        caps_filter: checked("g_am_caps_filter"),
        mention_limit: Number.isFinite(mentionLimit) ? Math.min(50, Math.max(1, mentionLimit)) : 5,
        log_channel: nullableValue(valueOf("g_am_log_channel")),
      };
      if (badWords.length) automod.bad_words = badWords;
      return { automod };
    },
    leveling() {
      return {
        leveling_enabled: checked("g_leveling_enabled"),
        level_channel: nullableValue(valueOf("g_level_channel")),
      };
    },
  };

  /* ------------------------------------------------------------- tab logic */
  function switchTab(tab) {
    state.tab = tab;
    el.tabs.forEach((button) => {
      const active = button.dataset.tab === tab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });
    el.panels.forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === tab));
  }

  function renderWorkspace() {
    const settings = state.cache[state.current];
    if (!settings) return;
    renderGuildList();
    renderGuildHeader(settings);
    byId("tab-overview").innerHTML = tabOverview(settings);
    byId("tab-general").innerHTML = tabGeneral(settings);
    byId("tab-welcome").innerHTML = tabWelcome(settings);
    byId("tab-automod").innerHTML = tabAutomod(settings);
    byId("tab-leveling").innerHTML = tabLeveling(settings);
    switchTab(state.tab);
  }

  /* ------------------------------------------------------------- listeners */
  if (el.disconnectBtn) {
    el.disconnectBtn.addEventListener("click", () => {
      if (auth) auth.logout({ redirect: false });
      resetWorkspace();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  if (el.reloadBtn) el.reloadBtn.addEventListener("click", reloadGuild);

  el.tabs.forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  el.panels.forEach((panel) => {
    panel.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = panel.dataset.panel;
      if (!name || !builders[name]) return;
      const button = panel.querySelector('button[type="submit"]');
      if (button) saveSettings(panel, builders[name](), button);
    });
  });

  /* ------------------------------------------------------------------ boot */
  if (!auth) {
    showConnect();
    setConnectError("Login is not available right now.");
    return;
  }

  auth.ready.then(() => {
    state.ready = true;
    bootWithUser(auth.user);
  });

  auth.onChange((user) => {
    if (!state.ready) return;
    if (!user) {
      resetWorkspace();
      return;
    }
    if (!state.user || String(state.user.id) !== String(user.id)) bootWithUser(user);
  });

  showConnect();
})();
