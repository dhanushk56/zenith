/* Zenith: server dashboard. Uses the site-wide Discord login (ZenithAuth). */
"use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const esc = window.zenithEsc || ((value) => String(value == null ? "" : value));
  const icon = (name, cls = "") => (window.zenithIcon ? window.zenithIcon(name, cls) : "");
  const auth = window.ZenithAuth;

  const CHANNEL_FIELDS = [
    ["mod_log_channel", "Mod log channel", "Moderation actions and jails."],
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

  const LOG_CHANNEL_FIELDS = [
    ["logging", "channel", "Logging channel", "Where server event logs are posted. Turn on logging in the Logging tab."],
    ["automod", "log_channel", "AutoMod log channel", "Where AutoMod actions and escalations are logged."],
    ["antinuke", "log_channel", "Anti-Nuke log channel", "Where Anti-Nuke alerts and actions are logged."],
  ];

  const TAB_GROUPS = [
    ["start", "Get started"],
    ["safety", "Safety and moderation"],
    ["community", "Community"],
    ["tools", "Tools"],
    ["bot", "Bot and access"],
  ];

  const TABS = [
    { id: "overview", group: "start", label: "Overview", icon: "activity", desc: "See what is switched on for this server and jump to anything that still needs setting up." },
    { id: "general", group: "start", label: "General", icon: "gear", desc: "Prefix, log channels, goodbye messages and other basics." },
    { id: "automod", group: "safety", label: "AutoMod", icon: "shield", desc: "Automatically remove spam, invite links, bad words and other unwanted messages." },
    { id: "antinuke", group: "safety", label: "Anti-Nuke", icon: "shield-off", desc: "Protect the server from mass bans, channel deletions and other raids by trusted accounts." },
    { id: "moderation", group: "safety", label: "Moderation", icon: "gavel", desc: "Jail, mute and warning settings used by the moderation commands." },
    { id: "logging", group: "safety", label: "Logging", icon: "book", desc: "Choose which server events are written to a log channel." },
    { id: "media-only", group: "safety", label: "Media Only", icon: "layers", desc: "Make channels where every message must include an image, video or file.", premium: true },
    { id: "verification", group: "safety", label: "Verification", icon: "check-circle", desc: "Make new members verify before they can see the rest of the server." },
    { id: "reports", group: "safety", label: "Reports", icon: "alert", desc: "Where member reports, suggestions and bug reports are sent." },
    { id: "welcome", group: "community", label: "Welcome", icon: "sparkle", desc: "Greet new members with a message, a DM and automatic roles." },
    { id: "leveling", group: "community", label: "Leveling", icon: "chart", desc: "XP for chatting and voice, level-up messages and role rewards." },
    { id: "server-stats", group: "community", label: "Server Stats", icon: "trophy", desc: "Live counter channels (member count, goal, bots...) and the activity leaderboard." },
    { id: "tickets", group: "community", label: "Tickets", icon: "ticket", desc: "A support ticket panel so members can open private channels with staff." },
    { id: "applications", group: "community", label: "Applications", icon: "clipboard", desc: "Staff or role application forms that members fill in." },
    { id: "giveaways", group: "community", label: "Giveaways", icon: "gift", desc: "Start and manage giveaways." },
    { id: "counting", group: "community", label: "Counting", icon: "layers", desc: "A counting game channel with saves and milestones." },
    { id: "jtc", group: "community", label: "Join to Create", icon: "users", desc: "Voice channels members create by joining a trigger channel." },
    { id: "invite-tracking", group: "community", label: "Invite Tracking", icon: "users", desc: "See who invited whom." },
    { id: "reaction-roles", group: "community", label: "Reaction Roles", icon: "tag", desc: "Let members pick their own roles." },
    { id: "notifications", group: "community", label: "Notifications", icon: "bell", desc: "YouTube, Twitch and other feed alerts." },
    { id: "economy", group: "community", label: "Economy", icon: "coins", desc: "Currency and shop features." },
    { id: "rules", group: "community", label: "Rules", icon: "book", desc: "Your server rules message." },
    { id: "embed", group: "tools", label: "Embed Builder", icon: "wand", desc: "Design and send a custom message to any channel." },
    { id: "utilities", group: "tools", label: "Utilities", icon: "globe", desc: "Auto-translate, forum auto-lock and other helpers." },
    { id: "mass-roles", group: "tools", label: "Mass Roles", icon: "users", desc: "Give or remove a role for many members at once." },
    { id: "extra-owners", group: "bot", label: "Extra Owners", icon: "crown", desc: "People the server owner trusts with the bot's most sensitive settings." },
    { id: "premium", group: "bot", label: "Premium", icon: "star", desc: "What premium unlocks and whether this server has it.", premium: true },
    { id: "custom-profile", group: "bot", label: "Custom Profile", icon: "sparkle", desc: "Give the bot its own name, avatar, banner and bio in this server (premium).", premium: true },
    { id: "no-prefix", group: "bot", label: "No-Prefix", icon: "terminal", desc: "Members who can use commands without typing the prefix.", premium: true },
  ];

  const AUTOMOD_MODULES = [
    ["anti_spam", "Anti-spam"],
    ["anti_invite", "Anti-invite"],
    ["anti_links", "Anti-links"],
    ["caps_filter", "Caps filter"],
    ["bad_words", "Bad words"],
    ["mention_limit", "Mention limit"],
  ];

  const AUTOMOD_PUNISH = [
    ["delete", "Delete message"],
    ["warn", "Warn"],
    ["timeout", "Timeout"],
    ["kick", "Kick"],
    ["ban", "Ban"],
  ];

  const AUTOMOD_KNOWN = [
    "enabled", "anti_spam", "anti_invite", "anti_links", "caps_filter", "mention_limit",
    "bad_words", "log_channel", "ignored_roles", "ignored_channels", "module_whitelist",
    "punishments", "warn_thresholds", "escalations", "_reset_bad_words",
    "allowed_links", "blocked_links", "allowed_invites", "blocked_invites", "spam_similar_count",
  ];

  const LOG_EVENTS = [
    ["message_delete", "Message deleted"],
    ["message_edit", "Message edited"],
    ["message_bulk_delete", "Messages bulk deleted"],
    ["member_join", "Member joined"],
    ["member_leave", "Member left"],
    ["member_kick", "Member kicked"],
    ["member_ban", "Member banned"],
    ["member_unban", "Member unbanned"],
    ["nickname_change", "Nickname changed"],
    ["username_change", "Username changed"],
    ["avatar_change", "Avatar changed"],
    ["timeout_update", "Timeout added or removed"],
    ["member_role_update", "Member roles updated"],
    ["role_create", "Role created"],
    ["role_delete", "Role deleted"],
    ["role_update", "Role updated"],
    ["channel_create", "Channel created"],
    ["channel_delete", "Channel deleted"],
    ["channel_update", "Channel updated"],
    ["channel_permission_update", "Channel permissions updated"],
    ["thread_create", "Thread created"],
    ["thread_update", "Thread updated"],
    ["thread_delete", "Thread deleted"],
    ["voice_join", "Voice join"],
    ["voice_leave", "Voice leave"],
    ["voice_move", "Voice moved"],
    ["invite_create", "Invite created"],
    ["invite_delete", "Invite deleted"],
    ["emoji_update", "Emojis updated"],
    ["sticker_update", "Stickers updated"],
    ["server_update", "Server settings updated"],
    ["webhook_update", "Webhooks updated"],
  ];


  const ANTINUKE_EVENTS = [
    ["ban", "Ban", 1],
    ["kick", "Kick", 1],
    ["prune", "Prune members", 1],
    ["bot_add", "Bot added", 1],
    ["role_dangerous_perms", "Role given dangerous permissions", 2],
    ["guild_update", "Server updated", 2],
    ["webhook_create", "Webhook created", 2],
    ["integration_add", "Integration added", 2],
    ["channel_create", "Channel created", 3],
    ["channel_delete", "Channel deleted", 3],
    ["channel_update", "Channel updated", 3],
    ["role_create", "Role created", 3],
    ["role_delete", "Role deleted", 3],
    ["role_update", "Role updated", 3],
    ["webhook_update", "Webhook updated", 3],
    ["webhook_delete", "Webhook deleted", 3],
    ["member_update", "Member updated", 3],
    ["mention_everyone", "Mention everyone", 3],
    ["member_dangerous_perms", "Member given dangerous permissions", 2],
    ["sticker_update", "Sticker updated", 5],
    ["emoji_update", "Emoji updated", 5],
  ];

  const ANTINUKE_KNOWN = [
    "enabled", "punishment", "duration", "log_channel", "global_whitelist",
    "global_whitelist_roles", "forbidden_channels", "forbidden_categories", "event_config",
  ];

  const ANTINUKE_PUNISH = [
    ["warn", "Warn"],
    ["timeout", "Timeout"],
    ["strip_roles", "Remove roles"],
    ["kick", "Kick"],
    ["softban", "Softban"],
    ["ban", "Ban"],
  ];

  const APP_TEMPLATE = JSON.stringify({
    open: true,
    description: "Tell members what this form is for.",
    questions: [],
  }, null, 2);

  const el = {
    connect: $("#dashConnect"),
    app: $("#dashApp"),
    picker: $("#dashPicker"),
    switchBtn: $("#switchServerBtn"),
    pickerDisconnectBtn: $("#pickerDisconnectBtn"),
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
    tabs: $("#dashTabs"),
    panels: $("#dashPanels"),
  };

  const state = {
    user: null,
    guildIds: [],
    guildMeta: {},
    cache: {},
    current: null,
    tab: "overview",
    requestSeq: 0,
    ready: false,
    giveaways: {},
    appEdit: null,
    appsError: "",
    amWhitelistModule: "anti_spam",
    defaultBadWords: null,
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
    return String(value);
  };
  const stringifyJson = (value) => {
    if (typeof value === "string" && /^\d{15,}$/.test(value)) return value;
    if (Array.isArray(value)) return "[" + value.map(stringifyJson).join(",") + "]";
    if (value && typeof value === "object") {
      return "{" + Object.keys(value)
        .filter((key) => value[key] !== undefined)
        .map((key) => JSON.stringify(key) + ":" + stringifyJson(value[key]))
        .join(",") + "}";
    }
    return JSON.stringify(value);
  };
  const parseJson = (text) => {
    if (!text) return null;
    return JSON.parse(String(text).replace(/([:\[,]\s*)(-?\d{15,})(?=\s*[,\]}])/g, '$1"$2"'));
  };
  const timeValue = (id) => {
    const raw = valueOf(id).trim();
    if (!raw) return null;
    return /^\d+$/.test(raw) ? Number(raw) : raw;
  };
  const formatNumber = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString("en-US") : "N/A";
  };
  const resolveListedId = (items, id) => {
    if (id == null || id === "") return null;
    const list = asArray(items).filter((item) => item && item.id != null);
    const exact = list.find((item) => String(item.id) === String(id));
    if (exact) return String(exact.id);
    if (!/^\d{15,}$/.test(String(id))) return null;
    const rounded = Number(id);
    if (!Number.isFinite(rounded)) return null;
    const near = list.filter((item) => Number(item.id) === rounded);
    return near.length === 1 ? String(near[0].id) : null;
  };
  const resolveChannelId = (settings, id) => {
    if (id == null || id === "") return null;
    const channels = asArray(settings.channels).concat(asArray(settings.voice_channels), asArray(settings.categories));
    return resolveListedId(channels, id);
  };
  const resolveRoleId = (settings, id) => resolveListedId(settings.roles, id);
  const channelName = (settings, id) => {
    if (!id) return null;
    const resolved = resolveChannelId(settings, id);
    const channel = resolved ? (settings.channels || []).find((item) => String(item.id) === resolved) : null;
    return channel ? "#" + channel.name : "Deleted channel";
  };
  const roleName = (settings, id) => {
    if (!id) return null;
    const role = (settings.roles || []).find((item) => String(item.id) === String(id));
    return role ? role.name : "Deleted role";
  };
  const initials = (name, length = 2) =>
    String(name || "S").replace(/[^a-z0-9]/gi, "").slice(0, length).toUpperCase() || "S";
  const asArray = (value) => (Array.isArray(value) ? value : []);
  const asObject = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
  const normalizeWordList = (value) =>
    asArray(value)
      .map((word) => String(word == null ? "" : word).trim().toLowerCase())
      .filter((word, index, list) => word && list.indexOf(word) === index);
  const defaultBadWords = () => normalizeWordList(state.defaultBadWords);
  const customBadWords = (value) => {
    const defaults = defaultBadWords();
    const words = normalizeWordList(value);
    if (!defaults.length) return words;
    return words.filter((word) => defaults.indexOf(word) === -1);
  };
  const withDefaultBadWords = (value) => {
    const defaults = defaultBadWords();
    const words = normalizeWordList(value);
    if (!defaults.length) return words;
    return defaults.concat(words.filter((word) => defaults.indexOf(word) === -1));
  };
  const selectedValues = (name) =>
    $$('input[name="' + name + '"]:checked').map((input) => input.value);
  const getSettings = () => state.cache[state.current] || {};

  function errorDetail(data, fallback) {
    if (!data) return fallback;
    const toMessage = (value) => {
      if (typeof value === "string") return value.trim();
      if (typeof value === "number" || typeof value === "boolean") return String(value);
      if (Array.isArray(value)) {
        return value.map((item) => toMessage(item)).filter(Boolean).join("; ");
      }
      if (value && typeof value === "object") {
        const nested = value.detail || value.error || value.message || value.msg;
        if (nested != null) return toMessage(nested);
        if (!Object.keys(value).length) return "";
        return JSON.stringify(value);
      }
      return "";
    };
    return toMessage(data.detail || data.error || data.message) || fallback;
  }

  async function readError(res, fallback) {
    let message = fallback;
    try { message = errorDetail(await res.json(), fallback); } catch (_) {}
    const error = new Error(message);
    error.status = res.status;
    error.sessionExpired = res.status === 401 && /^your login expired\b/i.test(message.trim());
    return error;
  }

  function toast(message, type) {
    if (window.zenithToast) window.zenithToast(message, type || "");
  }

  function guildPath(suffix) {
    return `/api/guilds/${encodeURIComponent(state.current)}${suffix || ""}`;
  }

  async function apiJson(path, options = {}) {
    const init = { method: options.method || "GET" };
    if (options.body !== undefined) {
      const payload = Object.assign({}, options.body);
      if (state.user) payload.user_id = state.user.id;
      init.body = stringifyJson(payload);
    }
    const res = await auth.apiFetch(base() + path, init);
    if (!res.ok) throw await readError(res, `Request failed (${res.status}).`);
    if (res.status === 204) return null;
    try { return parseJson(await res.text()); } catch (_) { return null; }
  }

  /* ------------------------------------------------------------ view state */
  function showConnect() {
    el.app.hidden = true;
    if (el.picker) el.picker.hidden = true;
    el.connect.hidden = false;
  }

  function showApp() {
    el.connect.hidden = true;
    if (el.picker) el.picker.hidden = true;
    el.app.hidden = false;
  }

  function showPicker() {
    el.connect.hidden = true;
    el.app.hidden = true;
    if (el.picker) el.picker.hidden = false;
    renderGuildList();
    window.scrollTo({ top: 0 });
  }

  /* Remember the last server and page so a restarted tab comes back to it. */
  const LAST_KEY = "zenith.dash.last";

  function readLast() {
    try {
      const data = JSON.parse(localStorage.getItem(LAST_KEY) || "null");
      return data && typeof data === "object" ? data : null;
    } catch (_) {
      return null;
    }
  }

  function saveLast(patch) {
    if (!state.user) return;
    try {
      const current = readLast();
      const base = current && current.user === state.user.id ? current : { user: state.user.id };
      localStorage.setItem(LAST_KEY, JSON.stringify(Object.assign(base, patch)));
    } catch (_) {}
  }

  function setConnectError(message) {
    el.connectError.textContent = message || "";
    el.connectError.classList.toggle("show", !!message);
  }

  function resetWorkspace() {
    state.user = null;
    state.guildIds = [];
    state.guildMeta = {};
    state.cache = {};
    state.current = null;
    state.tab = "overview";
    state.requestSeq += 1;
    state.giveaways = {};
    state.appEdit = null;
    state.appsError = "";
    if (el.srvList) el.srvList.innerHTML = "";
    if (el.tabs) el.tabs.innerHTML = "";
    if (el.panels) el.panels.innerHTML = "";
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
  async function loadDefaultBadWords() {
    try {
      const res = await auth.apiFetch(`${base()}/api/auth/bad-words`);
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data && Array.isArray(data.words)) state.defaultBadWords = normalizeWordList(data.words);
    } catch (_) {}
  }

  async function loadGuilds() {
    const user = state.user;
    let res = await auth.apiFetch("/api/auth/manageable");
    if (res.status === 404) {
      res = await auth.apiFetch(`/api/users/${encodeURIComponent(user.id)}/guilds`);
    }
    if (!res.ok) throw await readError(res, `Could not load your servers (${res.status}).`);
    let data = null;
    try { data = parseJson(await res.text()); } catch (_) {}
    const ids = ((data && data.guild_ids) || []).map(String);
    if (!ids.length) {
      throw new Error("No servers with Zenith yet.");
    }
    state.guildIds = ids;
    state.guildMeta = Object.fromEntries(
      ((data && data.guilds) || [])
        .filter((guild) => guild && guild.id != null)
        .map((guild) => [String(guild.id), {
          id: String(guild.id),
          name: String(guild.name || `Server ••••${String(guild.id).slice(-4)}`),
          icon: guild.icon || null,
        }])
    );
    state.cache = {};
    state.current = null;
    state.tab = "overview";
    state.giveaways = {};
    document.dispatchEvent(new Event("zenith:refresh-stats"));
    const last = readLast();
    if (last && last.user === state.user.id && last.guild && ids.indexOf(String(last.guild)) !== -1) {
      showApp();
      await selectGuild(String(last.guild), last.tab);
    } else {
      showPicker();
    }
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
      await loadDefaultBadWords();
      await loadGuilds();
    } catch (error) {
      showConnect();
      if (error && error.sessionExpired) {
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
    return parseJson(await res.text());
  }

  function channelIdRepair(settings) {
    const patch = {};
    const setNested = (section, key, value) => {
      patch[section] = Object.assign({}, patch[section] || {}, { [key]: value });
    };
    const repairTop = (key, resolve) => {
      const value = settings[key];
      const resolved = resolve(value);
      if (resolved && String(resolved) !== String(value)) patch[key] = resolved;
    };
    const repairNested = (section, key, resolve) => {
      const value = asObject(settings[section])[key];
      const resolved = resolve(value);
      if (resolved && String(resolved) !== String(value)) setNested(section, key, resolved);
    };
    const repairList = (list, resolve) => {
      const source = asArray(list);
      const fixed = source.map((value) => {
        const resolved = resolve(value);
        return resolved && String(resolved) !== String(value) ? resolved : value;
      });
      return { fixed, changed: fixed.some((value, index) => String(value) !== String(source[index])) };
    };
    const repairTopList = (key, resolve) => {
      const result = repairList(settings[key], resolve);
      if (result.changed) patch[key] = result.fixed;
    };
    const repairNestedList = (section, key, resolve) => {
      const result = repairList(asObject(settings[section])[key], resolve);
      if (result.changed) setNested(section, key, result.fixed);
    };
    const repairMap = (key, resolve) => {
      const source = asObject(settings[key]);
      const fixed = {};
      let changed = false;
      Object.keys(source).forEach((mapKey) => {
        const value = source[mapKey];
        const resolved = resolve(value);
        if (resolved && String(resolved) !== String(value)) {
          fixed[mapKey] = resolved;
          changed = true;
        } else {
          fixed[mapKey] = value;
        }
      });
      if (changed) patch[key] = fixed;
    };
    const channel = (value) => resolveChannelId(settings, value);
    const role = (value) => resolveRoleId(settings, value);

    CHANNEL_FIELDS.forEach(([key]) => repairTop(key, channel));
    repairTop("music_vc_channel_id", channel);
    repairTop("verification_log_channel", channel);
    repairTop("verification_role_id", role);
    LOG_CHANNEL_FIELDS.forEach(([section, key]) => repairNested(section, key, channel));
    repairNested("counting", "channel", channel);
    repairNested("jtc", "jtc_channel", channel);
    repairNested("jtc", "control_panel_channel", channel);
    repairNested("jtc", "staff_role_id", role);
    repairNestedList("automod", "ignored_channels", channel);
    repairNestedList("automod", "ignored_roles", role);
    repairNestedList("antinuke", "forbidden_channels", channel);
    repairNestedList("antinuke", "forbidden_categories", channel);
    repairNestedList("antinuke", "global_whitelist_roles", role);
    repairTopList("autoroles", role);
    repairTopList("ticket_staff_roles", role);
    repairTopList("xp_blacklist", channel);
    repairTopList("media_only_channels", channel);
    repairTopList("xp_role_blacklist", role);
    repairMap("level_roles", role);
    repairMap("ticket_type_roles", role);

    const whitelists = asObject(asObject(settings.automod).module_whitelist);
    if (Object.keys(whitelists).length) {
      const fixedWhitelists = {};
      let changed = false;
      Object.keys(whitelists).forEach((module) => {
        const wl = asObject(whitelists[module]);
        const next = Object.assign({}, wl);
        ["roles", "channels", "categories"].forEach((key) => {
          const resolve = key === "roles" ? role : channel;
          const result = repairList(wl[key], resolve);
          if (result.changed) {
            next[key] = result.fixed;
            changed = true;
          }
        });
        fixedWhitelists[module] = next;
      });
      if (changed) setNested("automod", "module_whitelist", fixedWhitelists);
    }
    return patch;
  }

  async function repairChannelIds(guildId) {
    if (!state.user || state.current !== guildId) return;
    const settings = state.cache[guildId];
    if (!settings) return;
    const patch = channelIdRepair(settings);
    if (!Object.keys(patch).length) return;
    try {
      const res = await auth.apiFetch(`${base()}/api/guilds/${encodeURIComponent(guildId)}/settings`, {
        method: "POST",
        body: stringifyJson(Object.assign({ user_id: state.user.id }, patch)),
      });
      if (!res.ok) return;
      if (state.current !== guildId || !state.cache[guildId]) return;
      mergeSettings(state.cache[guildId], patch);
      renderWorkspace();
    } catch (_) {}
  }

  async function selectGuild(id, tab) {
    const guildId = String(id);
    state.current = guildId;
    state.tab = TABS.some((item) => item.id === tab) ? tab : "overview";
    state.appEdit = null;
    state.appsError = "";
    showApp();
    saveLast({ guild: guildId, tab: state.tab });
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
        if (error && error.sessionExpired) {
          failSession("Your Discord login expired. Sign in again.");
          return;
        }
        toast((error && error.message) || "Could not load this server.", "err");
        el.name.textContent = "Could not load server";
        state.current = null;
        saveLast({ guild: null });
        showPicker();
        return;
      }
    }
    renderWorkspace();
    repairChannelIds(guildId);
  }

  async function reloadGuild() {
    if (!state.current || !state.user) return;
    const guildId = state.current;
    el.reloadBtn.disabled = true;
    try {
      const settings = await fetchSettings(guildId);
      if (state.current !== guildId || !state.user) return;
      state.cache[guildId] = settings;
      state.giveaways[guildId] = null;
      renderWorkspace();
      repairChannelIds(guildId);
      toast("Server settings reloaded.", "ok");
    } catch (error) {
      if (error && error.sessionExpired) {
        failSession("Your Discord login expired. Sign in again.");
      } else {
        toast((error && error.message) || "Could not reload the server.", "err");
      }
    } finally {
      el.reloadBtn.disabled = false;
    }
  }

  function mergeSettings(settings, patch) {
    const mergeKeys = ["automod", "logging", "counting", "jtc", "antinuke", "autotranslate", "moderation"];
    Object.keys(patch).forEach((key) => {
      if (key === "user_id") return;
      if (mergeKeys.indexOf(key) !== -1) {
        settings[key] = Object.assign({}, asObject(settings[key]), asObject(patch[key]));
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
      const res = await auth.apiFetch(`${base()}${guildPath("/settings")}`, {
        method: "POST",
        body: stringifyJson(Object.assign({ user_id: state.user.id }, data)),
      });
      if (!res.ok) throw await readError(res, `Save failed (${res.status}).`);
      const guildId = state.current;
      if (!state.cache[guildId]) return;
      const cachedAutomod = state.cache[guildId].automod;
      if (data && data.automod && data.automod._reset_bad_words) {
        if (cachedAutomod) {
          delete cachedAutomod.bad_words;
          delete cachedAutomod._reset_bad_words;
        }
      }
      mergeSettings(state.cache[guildId], data);
      if (data && data.automod && data.automod._reset_bad_words) {
        const mergedAutomod = state.cache[guildId].automod;
        if (mergedAutomod) {
          delete mergedAutomod.bad_words;
          delete mergedAutomod._reset_bad_words;
        }
      }
      renderWorkspace();
      toast("Settings saved to the bot.", "ok");
    } catch (error) {
      if (error && error.sessionExpired) {
        failSession("Your Discord login expired. Sign in again.");
      } else {
        toast((error && error.message) || "Could not save settings.", "err");
      }
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.innerHTML = original;
      }
    }
  }

  /* -------------------------------------------------------- form fragments */
  function fieldWrap(id, label, control, hint, options = {}) {
    const premium = options.premium === true;
    return (
      `<div class="field"><label for="${id}"${premium ? ' class="premium-label"' : ""}>${esc(label)}${premium ? icon("crown", "premium-crown") : ""}</label>${control}` +
      (hint ? `<span class="field-hint">${esc(hint)}</span>` : "") +
      "</div>"
    );
  }

  function textField(id, label, value, options = {}) {
    const span = options.span ? " span-2" : "";
    const control = options.textarea
      ? `<textarea id="${id}" rows="${options.rows || 3}" placeholder="${esc(options.placeholder || "")}"${options.mono ? ' class="json-area"' : ""}>${esc(value == null ? "" : value)}</textarea>`
      : `<input id="${id}" type="${options.type || "text"}" value="${esc(value == null ? "" : value)}" placeholder="${esc(options.placeholder || "")}"` +
        (options.maxlength ? ` maxlength="${options.maxlength}"` : "") +
        (options.min != null ? ` min="${options.min}"` : "") +
        (options.max != null ? ` max="${options.max}"` : "") +
        (options.step != null ? ` step="${options.step}"` : "") +
        ">";
    const premium = options.premium === true;
    const hint = options.hint ? esc(options.hint) : "";
    const premiumHint = options.premiumHint
      ? `<span class="premium-inline">${icon("crown", "premium-crown")}${esc(options.premiumHint)}</span>`
      : "";
    return (
      `<div class="field${span}"><label for="${id}"${premium ? ' class="premium-label"' : ""}>${esc(label)}${premium ? icon("crown", "premium-crown") : ""}</label>${control}` +
      (hint || premiumHint
        ? `<span class="field-hint">${hint}${hint && premiumHint ? " " : ""}${premiumHint}</span>`
        : "") +
      "</div>"
    );
  }

  function plainSelect(id, selected, options, attrs) {
    return (
      `<select id="${id}"${attrs || ""}>` +
      options
        .map(
          ([value, label]) =>
            `<option value="${esc(value)}"${String(selected == null ? "" : selected) === String(value) ? " selected" : ""}>${esc(label)}</option>`
        )
        .join("") +
      "</select>"
    );
  }

  function selectField(id, label, selected, items, options = {}) {
    const none = options.none === undefined ? "Not set" : options.none;
    const list = (none === null ? [] : [["", none]]).concat(
      (items || []).map((item) => [String(item.id), item.label || item.name || String(item.id)])
    );
    return fieldWrap(id, label, plainSelect(id, selected, list), options.hint);
  }

  function channelSelect(id, label, selected, settings, hint, noneLabel) {
    const channels = (settings.channels || []).map((channel) => ({ id: channel.id, name: "#" + channel.name }));
    const resolved = resolveChannelId(settings, selected);
    if (
      selected != null &&
      String(selected) !== "" &&
      resolved == null &&
      !channels.some((channel) => String(channel.id) === String(selected))
    ) {
      channels.push({ id: String(selected), name: "Deleted channel (" + selected + ")" });
    }
    return selectField(
      id,
      label,
      resolved == null ? selected : resolved,
      channels,
      { hint, none: noneLabel === undefined ? "Not set" : noneLabel }
    );
  }

  function roleSelect(id, label, selected, settings, options = {}) {
    return selectField(
      id,
      label,
      selected,
      (settings.roles || []).map((role) => ({ id: role.id, name: role.name })),
      { hint: options.hint, none: options.none === undefined ? "No role" : options.none }
    );
  }

  function roleOptions(settings, selected, noneLabel) {
    return (
      `<option value="">${esc(noneLabel || "Choose role")}</option>` +
      (settings.roles || [])
        .map(
          (role) =>
            `<option value="${esc(role.id)}"${String(selected || "") === String(role.id) ? " selected" : ""}>${esc(role.name)}</option>`
        )
        .join("") +
      ""
    );
  }

  function switchRow(id, label, hint, on) {
    return (
      `<div class="switch-row"><div><strong>${esc(label)}</strong><small>${esc(hint)}</small></div>` +
      `<label class="switch"><input type="checkbox" id="${id}"${on ? " checked" : ""}><span></span></label></div>`
    );
  }

  function toggleRow(id, label, on) {
    return (
      `<label class="event-toggle"><input type="checkbox" id="${id}"${on ? " checked" : ""}>` +
      `<span>${esc(label)}</span></label>`
    );
  }

  function pill(on, onLabel = "On", offLabel = "Off") {
    return on ? `<span class="pill">${esc(onLabel)}</span>` : `<span class="pill off">${esc(offLabel)}</span>`;
  }

  function saveActions(label) {
    return (
      `<div class="form-actions"><button type="submit" class="btn btn-primary">${icon("check")} ${esc(label)}</button></div>`
    );
  }

  function checkGrid(name, items, selected, options = {}) {
    if (!items || !items.length) {
      return `<p class="dash-empty">${esc(options.empty || "Nothing loaded from the bot yet.")}</p>`;
    }
    const set = new Set(asArray(selected).map(String));
    return (
      `<div class="check-grid${options.tall ? " tall" : ""}">` +
      items
        .map(
          (item) =>
            `<label class="check-chip"><input type="checkbox" name="${name}" value="${esc(item.id)}"${set.has(String(item.id)) ? " checked" : ""}>` +
            `<span>${esc(item.label || item.name || item.id)}</span></label>`
        )
        .join("") +
      "</div>"
    );
  }

  function channelChecks(name, settings, selected) {
    return checkGrid(
      name,
      (settings.channels || []).map((channel) => ({ id: channel.id, name: "#" + channel.name })),
      selected,
      { tall: true, empty: "No text channels loaded from the bot." }
    );
  }

  function roleChecks(name, settings, selected) {
    return checkGrid(
      name,
      (settings.roles || []).map((role) => ({ id: role.id, name: role.name })),
      selected,
      { tall: true, empty: "No roles loaded from the bot." }
    );
  }

  function extraJson(obj, known) {
    const extra = Object.assign({}, asObject(obj));
    known.forEach((key) => { delete extra[key]; });
    return JSON.stringify(extra, null, 2);
  }

  function parseJsonField(id, label) {
    const raw = valueOf(id).trim();
    if (!raw) return {};
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error(label + " is not valid JSON.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(label + " must be a JSON object.");
    }
    return parsed;
  }

  function parseIdList(raw) {
    return String(raw || "")
      .split(/[\s,]+/)
      .map((part) => part.trim())
      .filter((part) => /^\d+$/.test(part));
  }

  function parseIntOr(id, fallback, min, max) {
    const value = parseInt(valueOf(id), 10);
    if (!Number.isFinite(value)) return fallback;
    return Math.max(min, Math.min(max, value));
  }


