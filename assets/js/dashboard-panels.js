/* Zenith dashboard: guild header, tabs, workspace and the first panel set. */
"use strict";

  /* -------------------------------------------------------------- rendering */
  function guildAvatarHtml(guild) {
    if (guild && guild.icon) {
      const iconUrl = /^https?:\/\//i.test(guild.icon)
        ? guild.icon
        : `https://cdn.discordapp.com/icons/${encodeURIComponent(guild.id)}/${encodeURIComponent(guild.icon)}.${String(guild.icon).startsWith("a_") ? "gif" : "png"}`;
      return `<img src="${esc(iconUrl)}" alt="">`;
    }
    return esc(initials(guild && guild.name, 2));
  }

  function renderGuildList() {
    if (!el.srvList) return;
    el.srvList.innerHTML = state.guildIds
      .map((id) => {
        const cached = state.cache[id];
        const guild = (cached && cached.guild) || state.guildMeta[id] || { id, name: "Server ••••" + id.slice(-4) };
        const name = guild.name || "Server ••••" + id.slice(-4);
        const avatar = guildAvatarHtml(guild);
        return (
          `<button type="button" class="srv-btn srv-card${id === state.current ? " active" : ""}" data-guild="${esc(id)}">` +
            `<span class="srv-avatar">${avatar}</span>` +
            `<span class="srv-card-text"><strong>${esc(name)}</strong><small>Open dashboard</small></span>` +
            `<span class="srv-card-go">${icon("arrow-right")}</span>` +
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

  function renderTabs() {
    if (!el.tabs) return;
    const nav = TAB_GROUPS.map(([groupId, groupLabel]) => {
      const items = TABS.filter((tab) => tab.group === groupId);
      if (!items.length) return "";
      return (
        `<div class="dash-nav-group" data-group="${groupId}"><div class="dash-nav-title">${esc(groupLabel)}</div>` +
        items.map((tab) =>
          `<button type="button" class="dash-tab${tab.premium ? " is-premium" : ""}" data-tab="${tab.id}" data-label="${esc((tab.label + (tab.premium ? " premium" : "")).toLowerCase())}" role="tab" aria-selected="false" id="dash-tab-${tab.id}">` +
          `${icon(tab.icon)}<span>${esc(tab.label)}</span>${tab.premium ? icon("crown", "premium-crown") : ""}</button>`
        ).join("") +
        "</div>"
      );
    }).join("");
    el.tabs.innerHTML =
      '<label class="dash-tab-picker"><span>Module</span><select id="dashTabSelect" aria-label="Dashboard module">' +
      TAB_GROUPS.map(([groupId, groupLabel]) =>
        `<optgroup label="${esc(groupLabel)}">` +
        TABS.filter((tab) => tab.group === groupId).map((tab) => `<option value="${tab.id}">${tab.premium ? "👑 " : ""}${esc(tab.label)}</option>`).join("") +
        "</optgroup>"
      ).join("") +
      "</select></label>" +
      `<div class="dash-nav-search">${icon("search")}<input type="search" id="dashNavSearch" placeholder="Find a feature..." aria-label="Find a feature" autocomplete="off"></div>` +
      `<div class="dash-nav-list" id="dashNavList">${nav}<p class="dash-nav-empty" id="dashNavEmpty" hidden>Nothing matches that search.</p></div>`;
  }

  function switchTab(tab) {
    if (!TABS.some((item) => item.id === tab)) tab = "overview";
    state.tab = tab;
    saveLast({ tab });
    const tabSelect = document.getElementById("dashTabSelect");
    if (tabSelect) {
      if (tabSelect.value !== tab) tabSelect.value = tab;
      const selected = TABS.find((item) => item.id === tab);
      tabSelect.classList.toggle("is-premium", !!(selected && selected.premium));
    }
    if (typeof scheduleMassPoll === "function") scheduleMassPoll();
    if (!el.tabs || !el.panels) return;
    $$(".dash-tab", el.tabs).forEach((button) => {
      const active = button.dataset.tab === tab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });
    $$(".dash-panel", el.panels).forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === tab));
    if (tab === "giveaways") {
      const cached = state.giveaways[state.current];
      if (!cached) loadGiveaways();
    }
    refreshPreviewsFor(tab);
  }

  function refreshPreviewsFor(tab) {
    if (tab === "embed") refreshEmbedPreview();
    if (tab === "welcome") refreshWelcomePreviews();
    if (tab === "leveling") refreshLevelPreview();
  }

  function panelShell(tabId, body) {
    const viewOnly = ["reaction-roles", "notifications", "economy", "rules", "extra-owners", "premium", "custom-profile", "no-prefix"];
    const kind = tabId === "giveaways" ? "giveaway" : tabId === "embed" ? "embed" : tabId === "applications" ? "app-create" : tabId === "mass-roles" ? "mass-roles" : viewOnly.indexOf(tabId) !== -1 ? "none" : "settings";
    const meta = TABS.find((item) => item.id === tabId);
    const premium = !!(meta && meta.premium);
    const intro = meta
      ? `<div class="dash-intro${premium ? " is-premium" : ""}"><div class="dash-intro-ico">${icon(meta.icon)}</div><div><h3>${esc(meta.label)}${premium ? icon("crown", "premium-crown") : ""}</h3><p>${esc(meta.desc || "")}</p></div></div>`
      : "";
    return (
      `<form class="dash-panel" data-panel="${tabId}" data-form="${kind}" data-section="${tabId}" id="tab-${tabId}" novalidate>` +
      intro +
      body +
      "</form>"
    );
  }

  function renderWorkspace() {
    const settings = state.cache[state.current];
    if (!settings) return;
    renderGuildList();
    renderGuildHeader(settings);
    renderTabs();
    const renderers = {
      overview: tabOverview,
      general: tabGeneral,
      welcome: tabWelcome,
      automod: tabAutomod,
      "media-only": tabMediaOnly,
      "server-stats": tabServerStats,
      logging: tabLogging,
      leveling: tabLeveling,
      tickets: tabTickets,
      applications: tabApplications,
      verification: tabVerification,
      antinuke: tabAntinuke,
      counting: tabCounting,
      jtc: tabJtc,
      giveaways: tabGiveaways,
      embed: tabEmbed,
      utilities: tabUtilities,
      moderation: tabModeration,
      reports: tabReports,
      "reaction-roles": tabReactionRoles,
      "invite-tracking": tabInviteTracking,
      notifications: tabNotifications,
      economy: tabEconomy,
      rules: tabRules,
      "extra-owners": tabExtraOwners,
      premium: tabPremium,
      "custom-profile": tabCustomProfile,
      "no-prefix": tabNoPrefix,
      "mass-roles": tabMassRoles,
    };
    el.panels.innerHTML = TABS.map((tab) => {
      const render = renderers[tab.id];
      const body = render ? render(settings) : "";
      return panelShell(tab.id, body);
    }).join("");
    switchTab(state.tab);
  }

  /* ---------------------------------------------------------------- panels */
  function tabOverview(settings) {
    const automod = asObject(settings.automod);
    const badWordsOn = Object.prototype.hasOwnProperty.call(automod, "bad_words")
      ? asArray(automod.bad_words).length > 0
      : true;
    const limitValue = Number(automod.mention_limit == null ? 5 : automod.mention_limit);
    const mentionOn = !(Number.isFinite(limitValue) && limitValue >= 1000000);
    const automodCount = [
      automod.anti_spam !== false,
      automod.anti_invite !== false,
      automod.anti_links === true,
      automod.caps_filter !== false,
      badWordsOn,
      mentionOn,
    ].filter(Boolean).length;
    const levelRoles = Object.keys(asObject(settings.level_roles)).length;
    const applications = Object.keys(asObject(settings.applications)).length;
    const welcomeActive = settings.welcome_enabled !== false && !!settings.welcome_channel;
    const logging = asObject(settings.logging);
    const antinuke = asObject(settings.antinuke);
    const automodOn = automod.enabled !== false;

    const tiles = [
      ["Prefix", settings.prefix || "!!", "Command prefix"],
      ["Members", formatNumber((settings.guild || {}).member_count || 0), "In this server"],
      ["Welcome channel", channelName(settings, settings.welcome_channel) || "Off", welcomeActive ? "Greeting new members" : "Not active"],
      ["Mod log channel", channelName(settings, settings.mod_log_channel) || "Not set", "Moderation actions and jails"],
      ["Logging channel", channelName(settings, logging.channel) || "Not set", logging.enabled ? "Logging is on" : "Logging is off"],
      ["AutoMod log", channelName(settings, automod.log_channel) || "Not set", automodOn ? "AutoMod is on" : "AutoMod is off"],
      ["Anti-Nuke log", channelName(settings, antinuke.log_channel) || "Not set", antinuke.enabled ? "Anti-Nuke is on" : "Anti-Nuke is off"],
      ["AutoMod", automodOn ? "On" : "Off", `${automodCount}/6 filters enabled`],
      ["Leveling", settings.leveling_enabled ? "On" : "Off", `${levelRoles} role reward${levelRoles === 1 ? "" : "s"}`],
      ["Applications", String(applications), applications ? "Forms configured" : "No forms yet"],
      ["Tickets", settings.ticket_category || "Tickets", "Ticket category name"],
    ];

    const modules = [
      ["Welcome system", settings.welcome_enabled !== false && !!settings.welcome_channel, "welcome"],
      ["Goodbye messages", !!settings.goodbye_channel, "general"],
      ["Welcome DM", !!settings.welcome_dm, "welcome"],
      ["AutoMod", automod.enabled !== false, "automod"],
      ["Logging", !!asObject(settings.logging).enabled, "logging"],
      ["Leveling", !!settings.leveling_enabled, "leveling"],
      ["Applications", applications > 0, "applications"],
      ["Tickets", !!asObject(settings.ticket_type_roles) && (Object.keys(asObject(settings.ticket_type_roles)).length > 0 || asArray(settings.ticket_staff_roles).length > 0), "tickets"],
      ["Verification", !!settings.verification_role_id, "verification"],
      ["Anti-Nuke", !!asObject(settings.antinuke).enabled, "antinuke"],
      ["Invite tracking", !!settings.invite_log_channel, "general"],
      ["Counting", !!(asObject(settings.counting).channel), "counting"],
      ["Join to Create", !!(asObject(settings.jtc).jtc_channel), "jtc"],
      ["Auto-translate", Object.values(asObject(settings.autotranslate)).some((item) => item && item.enabled), "utilities"],
      ["Forum auto-lock", Object.keys(asObject(settings.forum_auto_lock)).length > 0, "utilities"],
    ];

    const steps = [
      ["Set a welcome message", welcomeActive, "welcome", "Greet people when they join."],
      ["Turn on AutoMod", automodOn && automodCount > 0, "automod", "Stop spam, invites and bad words automatically."],
      ["Choose a logging channel", !!logging.enabled && !!logging.channel, "logging", "Keep a record of joins, edits and deletions."],
      ["Protect the server with Anti-Nuke", !!antinuke.enabled, "antinuke", "Stops raids from trusted accounts."],
      ["Enable leveling", !!settings.leveling_enabled, "leveling", "Reward active members with XP and roles."],
      ["Add a support ticket panel", !!settings.ticket_category && asArray(settings.ticket_staff_roles).length > 0, "tickets", "Private help channels with staff."],
    ];
    const doneCount = steps.filter((step) => step[1]).length;
    const checklist =
      `<div class="panel-card"><h3>${icon("check-circle")} Getting started <span class="pill${doneCount === steps.length ? "" : " off"}">${doneCount}/${steps.length} done</span></h3>` +
        '<p class="pc-sub">New to bots? Work through these in any order. Everything saves with the green button at the bottom of each page.</p>' +
        '<div class="switch-list">' +
          steps.map(([label, done, tab, hint]) =>
            `<div class="switch-row"><div><strong>${done ? "Done: " : ""}${esc(label)}</strong><small class="row-hint">${esc(hint)}</small></div>` +
            `<div class="row-end">${pill(done, "Done", "To do")}<button type="button" class="btn btn-ghost btn-sm" data-action="goto" data-tab="${tab}">${done ? "Review" : "Set up"}</button></div></div>`
          ).join("") +
        "</div></div>";

    return (
      checklist +
      '<div class="tile-grid">' +
        tiles
          .map(
            ([label, value, sub]) =>
              `<div class="tile"><div class="tile-label">${esc(label)}</div><div class="tile-value">${esc(value)}</div><div class="tile-sub">${esc(sub)}</div></div>`
          )
          .join("") +
      "</div>" +
      `<div class="panel-card"><h3>${icon("activity")} Module snapshot</h3>` +
        '<p class="pc-sub">A live look at what is switched on for this server. Open a module tab to change it.</p>' +
        '<div class="switch-list">' +
          modules
            .map(
              ([label, on, tab]) =>
                `<div class="switch-row"><div><strong>${esc(label)}</strong></div>` +
                `<div class="row-end">${pill(on)}<button type="button" class="btn btn-ghost btn-sm" data-action="goto" data-tab="${tab}">Manage</button></div></div>`
            )
            .join("") +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("gift")} Quick tools</h3>` +
        '<p class="pc-sub">Jump straight to the tools you use most.</p>' +
        '<div class="quick-grid">' +
          `<button type="button" class="quick-card" data-action="goto" data-tab="embed">${icon("wand")}<strong>Embed builder</strong><span>Design an embed, see it live and send it to a channel.</span></button>` +
          `<button type="button" class="quick-card" data-action="goto" data-tab="giveaways">${icon("gift")}<strong>Giveaways</strong><span>Start a giveaway, end it early or reroll winners.</span></button>` +
          `<button type="button" class="quick-card" data-action="goto" data-tab="welcome">${icon("sparkle")}<strong>Welcome messages</strong><span>Edit greetings, goodbyes and auto roles.</span></button>` +
          `<button type="button" class="quick-card" data-action="goto" data-tab="automod">${icon("shield")}<strong>AutoMod</strong><span>Filters, punishments, thresholds and whitelists.</span></button>` +
        "</div></div>"
    );
  }

  function tabGeneral(settings) {
    const channels = CHANNEL_FIELDS.map(([key, label, hint]) =>
      channelSelect("g_" + key, label, settings[key], settings, hint)
    ).join("");
    const logChannels = LOG_CHANNEL_FIELDS.map(([section, key, label, hint]) =>
      channelSelect("g_" + section + "_" + key, label, asObject(settings[section])[key], settings, hint)
    ).join("");

    return (
      `<div class="panel-card"><h3>${icon("sliders")} Channels</h3>` +
        '<p class="pc-sub">Where Zenith posts logs and messages. Channels come from your server.</p>' +
        `<div class="form-grid">${channels}${logChannels}` +
          textField("g_ticket_category", "Ticket category name", settings.ticket_category || "Tickets", {
            hint: "The Discord category that holds new ticket channels.",
          }) +
          textField("g_prefix", "Server prefix", settings.prefix || "!!", {
            maxlength: 5,
            hint: "This form updates the main prefix.",
            premiumHint: "Premium servers can add up to 5 prefixes.",
          }) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("clock")} Support hours</h3>` +
        '<p class="pc-sub">Shown in the ticket panel and reminders. Use a time like <code>09:00</code> or a minute count.</p>' +
        '<div class="form-grid">' +
          textField("g_support_start", "Support starts", settings.support_start == null ? "" : settings.support_start, { placeholder: "09:00" }) +
          textField("g_support_end", "Support ends", settings.support_end == null ? "" : settings.support_end, { placeholder: "17:00" }) +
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
    const autoroles = asArray(settings.autoroles);
    return (
      `<div class="panel-card"><h3>${icon("sparkle")} Welcome message</h3>` +
        '<p class="pc-sub">Placeholders: <code>{user}</code>, <code>{username}</code>, <code>{servername}</code>, <code>{id}</code>.</p>' +
        '<div class="split-layout">' +
          '<div class="form-grid">' +
            textField("w_title", "Embed title", settings.welcome_embed_title, { span: true }) +
            textField("w_desc", "Embed description", settings.welcome_embed_description, { span: true, textarea: true, rows: 3 }) +
            textField("w_footer", "Embed footer", settings.welcome_embed_footer) +
            textField("w_outside", "Text outside the embed", settings.welcome_outside_content) +
            textField("w_welcome_dm", "Direct message to new members", settings.welcome_dm, {
              span: true,
              textarea: true,
              rows: 2,
              hint: "Leave empty to turn welcome DMs off.",
            }) +
            '<div class="switch-list span-2">' +
              switchRow("w_ignore_bots", "Ignore bots", "Do not send the welcome message when a bot joins the server.", !!settings.welcome_ignore_bots) +
            "</div>" +
          "</div>" +
          `<div class="preview-col"><span class="preview-label">Live preview</span><div class="dc-preview" id="wPreviewWelcome"></div></div>` +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("message")} Goodbye message</h3>` +
        '<div class="split-layout">' +
          '<div class="form-grid">' +
            textField("w_gb_desc", "Embed description", settings.goodbye_embed_description, { span: true, textarea: true, rows: 2 }) +
            textField("w_gb_footer", "Embed footer", settings.goodbye_embed_footer) +
            textField("w_gb_outside", "Text outside the embed", settings.goodbye_outside_content, { span: true }) +
          "</div>" +
          `<div class="preview-col"><span class="preview-label">Live preview</span><div class="dc-preview" id="wPreviewGoodbye"></div></div>` +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("users")} Auto roles</h3>` +
        '<p class="pc-sub">Roles given to every new member when they join. Use <code>/autoroles</code> in Discord for the full picker.</p>' +
        roleChecks("w_autoroles", settings, autoroles) +
      "</div>" +
      saveActions("Save welcome settings")
    );
  }

  function autoModWhitelistItems(items, saved, fallbackLabel) {
    const list = asArray(items).map((item) => ({
      id: String(item.id),
      name: item.name || String(item.id),
    }));
    asArray(saved).forEach((id) => {
      if (!list.some((item) => item.id === String(id))) {
        list.push({ id: String(id), name: fallbackLabel + " (" + id + ")" });
      }
    });
    return list;
  }

  function setAutoModWhitelistModule(module) {
    const known = AUTOMOD_MODULES.some(([key]) => key === module);
    const selected = known ? module : AUTOMOD_MODULES[0][0];
    state.amWhitelistModule = selected;
    $$("#amWlPanes .am-wl-pane").forEach((pane) => {
      pane.hidden = pane.dataset.amWlModule !== selected;
    });
    const select = document.getElementById("am_wl_module");
    if (select && select.value !== selected) select.value = selected;
    const title = document.getElementById("amWlHeadName");
    if (title) {
      const match = AUTOMOD_MODULES.find(([key]) => key === selected);
      title.textContent = (match ? match[1] : selected) + " whitelist";
    }
  }

  function autoModWhitelistSection(settings, automod) {
    const selected = AUTOMOD_MODULES.some(([key]) => key === state.amWhitelistModule)
      ? state.amWhitelistModule
      : AUTOMOD_MODULES[0][0];
    const selectedLabel = (AUTOMOD_MODULES.find(([key]) => key === selected) || AUTOMOD_MODULES[0])[1];
    const allWhitelists = asObject(automod.module_whitelist);
    const moduleOptions = AUTOMOD_MODULES.map(([key, label]) => [key, label]);
    const panes = AUTOMOD_MODULES.map(([key]) => {
      const wl = asObject(allWhitelists[key]);
      const roleItems = autoModWhitelistItems(settings.roles, wl.roles, "Deleted role");
      const channelItems = autoModWhitelistItems(
        (settings.channels || []).map((channel) => ({ id: channel.id, name: "#" + channel.name })),
        wl.channels,
        "Deleted channel"
      );
      const categoryItems = autoModWhitelistItems(settings.categories, wl.categories, "Deleted category");
      return (
        `<div class="am-wl-pane" data-am-wl-module="${key}"${key === selected ? "" : " hidden"}>` +
          '<div class="form-grid">' +
            textField("am_wl_users_" + key, "Whitelisted user IDs", asArray(wl.users).join(", "), {
              span: true, textarea: true, rows: 2,
              hint: "Separate user IDs with commas or new lines. These users skip only this module.",
            }) +
          "</div>" +
          '<div class="am-wl-grid">' +
            `<div class="field"><label>Whitelisted roles</label>${checkGrid("am_wl_roles_" + key, roleItems, wl.roles, { tall: true, empty: "No roles loaded from the bot." })}</div>` +
            `<div class="field"><label>Whitelisted channels</label>${checkGrid("am_wl_channels_" + key, channelItems, wl.channels, { tall: true, empty: "No text channels loaded from the bot." })}</div>` +
            `<div class="field"><label>Whitelisted categories</label>${checkGrid("am_wl_categories_" + key, categoryItems, wl.categories, { tall: true, empty: "No categories loaded from the bot." })}</div>` +
          "</div>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="panel-card"><h3>' + icon("users") + ' Per-module whitelist</h3>' +
        '<p class="pc-sub">Choose a module, then pick the users, roles, channels and categories that skip that module only. Other filters still check them.</p>' +
        '<div class="am-wl-top">' +
          fieldWrap(
            "am_wl_module",
            "AutoMod module",
            plainSelect("am_wl_module", selected, moduleOptions),
            "The whitelist below applies only to this module."
          ) +
        "</div>" +
        `<div class="am-wl-head"><strong id="amWlHeadName">${esc(selectedLabel)} whitelist</strong><span>This module skips the selected entries. Other modules do not.</span></div>` +
        `<div id="amWlPanes">${panes}</div>` +
      "</div>"
    );
  }

  function tabServerStats(settings) {
    const counters = asArray(settings.stat_counters);
    const types = asArray(settings.stat_counter_types);
    const board = asObject(settings.stat_leaderboard);
    const hasGoal = counters.some((item) => item.type === "goal");
    const counterLimit = Number(settings.stat_counter_limit) || 0;
    const locked = counterLimit <= 0;
    const table = (title, rows, suffix) =>
      `<div class="field"><label>${esc(title)}</label>` +
      (asArray(rows).length
        ? '<ol class="lb-list">' + asArray(rows).map((row) => `<li><span>${esc(row.name)}</span><strong>${esc(formatNumber(row.value))}${esc(suffix || "")}</strong></li>`).join("") + "</ol>"
        : '<p class="dash-empty">No activity recorded yet.</p>') +
      "</div>";
    const counterList = counters.length
      ? '<div class="check-grid tall">' + counters.map((item) =>
          `<label class="check-chip"><input type="checkbox" name="sc_remove" value="${esc(item.channel_id)}">` +
          `<span>${esc(item.channel_name)} <small>(${esc(item.label)}${item.type === "goal" ? ", goal " + formatNumber(item.goal) : ""})</small></span></label>`
        ).join("") + "</div>"
      : '<p class="dash-empty">No counters yet. Add one below.</p>';
    return (
      '<div class="tile-grid">' +
        `<div class="tile"><div class="tile-label premium-label">Counters${icon("crown", "premium-crown")}</div><div class="tile-value cyan">${esc(counters.length + " / " + counterLimit)}</div><div class="tile-sub">${locked ? "Needs Tier 1 premium or higher" : "Voice channels that show a number"}</div></div>` +
        `<div class="tile"><div class="tile-label">Messages (30 days)</div><div class="tile-value">${esc(formatNumber(board.total_msgs || 0))}</div><div class="tile-sub">Tracked since the bot was updated</div></div>` +
        `<div class="tile"><div class="tile-label">Voice hours (30 days)</div><div class="tile-value">${esc(formatNumber(board.total_voice_hours || 0))}</div><div class="tile-sub">Time spent in voice channels</div></div>` +
      "</div>" +
      `<div class="panel-card"><h3 class="premium-title">${icon("layers")} Counter channels${icon("crown", "premium-crown")}</h3>` +
        '<p class="pc-sub">Counters are locked voice channels whose name shows a live number, like <code>Members: 1,240</code>. They refresh about every 10 minutes because Discord limits channel renames. Tick a counter and press save to stop updating it (the channel itself stays until you delete it in Discord).</p>' +
        counterList +
      "</div>" +
      (locked
        ? `<div class="panel-card"><h3 class="premium-title">${icon("lock")} Counters are a premium feature${icon("crown", "premium-crown")}</h3><p class="pc-sub">Counter channels need Tier 1 premium or higher. Run <code>/premium perks</code> in Discord to see what each tier unlocks.</p></div>`
        : "") +
      `<div class="panel-card"${locked ? ' hidden' : ""}><h3 class="premium-title">${icon("plus")} Add a counter${icon("crown", "premium-crown")}</h3><div class="form-grid">` +
        `<div class="field"><label for="sc_type">What should it count?</label><select id="sc_type"><option value="">Do not add a counter</option>` +
          types.map((item) => `<option value="${esc(item.value)}">${esc(item.label)}</option>`).join("") + "</select></div>" +
        textField("sc_goal", "Goal (member goal counter only)", "", { type: "number", min: 1, max: 10000000, hint: "Shown as Member Goal: 420/1000." }) +
        textField("sc_template", "Custom name (optional)", "", { span: true, hint: "Use {count} where the number goes, for example: Online now: {count}. Leave empty for the default name." }) +
        (hasGoal ? textField("sc_goal_edit", "Change the member goal", "", { type: "number", min: 1, max: 10000000, hint: "Leave empty to keep the current goal." }) : "") +
      "</div></div>" +
      `<div class="panel-card"><h3>${icon("trophy")} Leaderboard preview</h3>` +
        '<p class="pc-sub">The last 30 days. In Discord, <code>/leaderboard</code> shows this as an image with more views (voice, invites, levels).</p>' +
        '<div class="form-grid">' +
          table("Top members by messages", board.members_msgs) +
          table("Top channels by messages", board.channels_msgs) +
          table("Top members in voice", board.members_voice, " h") +
          table("Top voice channels", board.channels_voice, " h") +
        "</div></div>" +
      saveActions("Save counters")
    );
  }

  function tabMediaOnly(settings) {
    const limit = Number(settings.media_only_limit) || 0;
    const count = asArray(settings.media_only_channels).length;
    return (
      '<div class="tile-grid">' +
        `<div class="tile"><div class="tile-label premium-label">Media-only channels${icon("crown", "premium-crown")}</div><div class="tile-value cyan">${esc(count + " / " + limit)}</div><div class="tile-sub">${limit > 0 ? "Your plan's limit. Tier 4 gets 7." : "Premium only: 1 channel at Tier 1, up to 7 at Tier 4."}</div></div>` +
      "</div>" +
      `<div class="panel-card"><h3 class="premium-title">${icon("layers")} Media-only channels${icon("crown", "premium-crown")}</h3>` +
        '<p class="pc-sub">Messages without an attachment are deleted in these channels. Members with Manage Messages are exempt. In Discord: <code>/mediaonly set</code>, <code>delete</code>, <code>toggle</code> and <code>list</code>.</p>' +
        channelChecks("am_media_channels", settings, asArray(settings.media_only_channels)) +
      "</div>" +
      saveActions("Save media-only channels")
    );
  }

  function tabAutomod(settings) {
    const automod = asObject(settings.automod);
    const punishments = asObject(automod.punishments);
    const thresholds = asObject(automod.warn_thresholds);
    const escalations = asObject(automod.escalations);
    const storedWords = asArray(automod.bad_words);
    const words = customBadWords(storedWords);
    const badWordsOn = Object.prototype.hasOwnProperty.call(automod, "bad_words") ? storedWords.length > 0 : true;
    const rawLimit = Number(automod.mention_limit == null ? 5 : automod.mention_limit);
    const mentionOn = !(Number.isFinite(rawLimit) && rawLimit >= 1000000);
    const mentionValue = mentionOn && Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 5;

    const moduleRows = AUTOMOD_MODULES.map(([key, label]) => {
      const defaultPunish = key === "anti_spam" || key === "mention_limit" ? "timeout" : "delete";
      const defaultEsc = key === "anti_links" || key === "bad_words" || key === "anti_invite" ? "kick" : "timeout";
      return (
        `<div class="mod-row">` +
          `<span class="mod-name">${esc(label)}</span>` +
          plainSelect("am_punish_" + key, punishments[key] || defaultPunish, AUTOMOD_PUNISH, ' aria-label="' + esc(label) + ' punishment"') +
          `<input id="am_thresh_${key}" type="number" min="1" max="20" value="${esc(thresholds[key] == null ? 3 : thresholds[key])}" aria-label="${esc(label)} warn threshold">` +
          plainSelect("am_esc_" + key, escalations[key] || defaultEsc, AUTOMOD_PUNISH, ' aria-label="' + esc(label) + ' escalation"') +
        `</div>`
      );
    }).join("");

    return (
      `<div class="panel-card"><h3>${icon("shield")} AutoMod modules</h3>` +
        '<p class="pc-sub">Filters run on every message unless a channel, role or member is whitelisted with <code>/am wl</code>.</p>' +
        '<div class="switch-list">' +
          switchRow("am_enabled", "Enable AutoMod", "Master switch for every AutoMod filter on this server.", !!automod.enabled) +
          switchRow("am_anti_spam", "Anti-spam", "Delete repeated messages sent in quick succession.", automod.anti_spam !== false) +
          switchRow("am_anti_invite", "Anti-invite", "Delete Discord invite links.", automod.anti_invite !== false) +
          switchRow("am_anti_links", "Anti-links", "Delete links to external websites.", !!automod.anti_links) +
          switchRow("am_caps_filter", "Caps filter", "Delete messages written mostly in capital letters.", automod.caps_filter !== false) +
          switchRow("am_bad_words_on", "Bad words", "Block messages that contain the default bad words and any extra words from the list below. Leave the list empty to use only the default bad words.", badWordsOn) +
          switchRow("am_mention_limit_on", "Mention limit", "Block messages that mention more members or roles than the limit below.", mentionOn) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("alert")} Limits and words</h3><div class="form-grid">` +
        textField("am_mention_limit", "Max mentions per message", mentionValue, {
          type: "number", min: 1, max: 50,
          hint: "Messages that mention more members than this are removed.",
        }) +
        textField("am_spam_similar", "Similar messages before Anti-Spam acts", String(automod.spam_similar_count || 3), {
          type: "number", min: 2, max: 20,
          hint: "When a member sends this many near-identical messages within 30 seconds, all of them are deleted.",
        }) +
        channelSelect("am_log_channel", "AutoMod log channel", automod.log_channel, settings, "Where AutoMod actions and escalations are logged.") +
        textField("am_bad_words", "Extra blocked words", words.join(", "), {
          span: true, textarea: true, rows: 3,
          hint: "Separate words with commas or new lines. These words are added to the default bad words. Leave empty to use only the default bad words.",
        }) +
      "</div></div>" +
      `<div class="panel-card"><h3>${icon("gavel")} Punishments and escalation</h3>` +
        '<p class="pc-sub">First column: action on a single bad message. Middle: warns before escalation. Last column: action when the warn threshold is reached. Timeouts use the server default length.</p>' +
        '<div class="mod-head"><span>Filter</span><span>Punishment</span><span>Warn limit</span><span>Escalation</span></div>' +
        `<div class="mod-table">${moduleRows}</div>` +
      "</div>" +
      `<div class="panel-card"><h3>${icon("globe")} Allowed and blocked links</h3>` +
        '<p class="pc-sub">Used by the Anti-Links and Anti-Invite filters (they must be enabled above). Allowed entries are skipped. Blocked entries are always caught and win over allowed ones. One entry per line or separated by commas.</p>' +
        '<div class="form-grid">' +
          textField("am_allowed_links", "Allowed links", asArray(automod.allowed_links).join("\n"), { textarea: true, rows: 4, hint: "Domains or paths, like youtube.com or example.com/news. Subdomains are included." }) +
          textField("am_blocked_links", "Blocked links", asArray(automod.blocked_links).join("\n"), { textarea: true, rows: 4, hint: "Always blocked, like bad-site.com." }) +
          textField("am_allowed_invites", "Allowed invites", asArray(automod.allowed_invites).join("\n"), { textarea: true, rows: 4, hint: "Invite links or codes, like discord.gg/abc123." }) +
          textField("am_blocked_invites", "Blocked invites", asArray(automod.blocked_invites).join("\n"), { textarea: true, rows: 4, hint: "Invites that are always blocked." }) +
        "</div></div>" +
      autoModWhitelistSection(settings, automod) +
      `<div class="panel-card"><h3>${icon("users")} Global ignored channels</h3>` +
        '<p class="pc-sub">AutoMod does not touch messages in these channels. This applies to every AutoMod module.</p>' +
        channelChecks("am_ignored_channels", settings, asArray(automod.ignored_channels)) +
      "</div>" +
      `<div class="panel-card"><h3>${icon("tag")} Global ignored roles</h3>` +
        '<p class="pc-sub">AutoMod does not touch messages from members with these roles. This applies to every AutoMod module.</p>' +
        roleChecks("am_ignored_roles", settings, asArray(automod.ignored_roles)) +
      "</div>" +
      `<div class="panel-card"><h3>${icon("code")} Advanced AutoMod settings</h3>` +
        '<p class="pc-sub">Other AutoMod fields that are not shown above are stored here as JSON. Keep this as <code>{}</code> if you do not need extra keys.</p>' +
        textField("am_extra", "Extra AutoMod settings (JSON)", extraJson(automod, AUTOMOD_KNOWN), {
          span: true, textarea: true, rows: 6, mono: true,
        }) +
      "</div>" +
      saveActions("Save AutoMod settings")
    );
  }

  function tabLogging(settings) {
    const logging = asObject(settings.logging);
    return (
      `<div class="panel-card"><h3>${icon("book")} Logging</h3>` +
        '<p class="pc-sub">Zenith posts a log entry for each event you switch on. The bot must be able to view and send messages in the log channel.</p>' +
        '<div class="switch-list">' +
          switchRow("log_enabled", "Enable logging", "Master switch for server event logs.", !!logging.enabled) +
        "</div>" +
        '<div class="form-grid" style="margin-top:16px">' +
          channelSelect("log_channel", "Log channel", logging.channel, settings, "All log events go to this channel.") +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("sliders")} Events</h3>` +
        '<p class="pc-sub">Choose which events create a log entry.</p>' +
        '<div class="event-grid">' +
          LOG_EVENTS.map(([key, label]) => toggleRow("log_evt_" + key, label, logging[key] !== false)).join("") +
        "</div></div>" +
      saveActions("Save logging settings")
    );
  }

  function tabLeveling(settings) {
    const cfg = asObject(settings.level_up_config);
    const levelRoles = asObject(settings.level_roles);
    const mode = ["embed", "plain", "both"].indexOf(cfg.display_mode) !== -1 ? cfg.display_mode : "both";
    const roleRows = Object.keys(levelRoles).length
      ? Object.keys(levelRoles)
          .sort((a, b) => Number(a) - Number(b))
          .map((level) => levelRoleRowHtml(level, levelRoles[level], settings))
          .join("")
      : levelRoleRowHtml("", "", settings);

    return (
      `<div class="panel-card"><h3>${icon("chart")} Leveling</h3>` +
        '<p class="pc-sub">Members earn XP from messages on a cooldown. Use <code>/lv</code> in Discord to view ranks and leaderboards.</p>' +
        '<div class="switch-list">' +
          switchRow("lv_enabled", "Enable leveling", "Track XP and announce level-ups for this server.", !!settings.leveling_enabled) +
          switchRow("lv_role_replace", "Replace previous level role", "Members keep only their highest level reward role. Lower reward roles are removed when they level up.", !!settings.level_role_replace) +
        "</div>" +
        '<div class="form-grid" style="margin-top:16px">' +
          channelSelect("lv_channel", "Level-up channel", settings.level_channel, settings, "Leave empty to post level-up messages in the channel where the member chatted.") +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("star")} Level role rewards</h3>` +
        '<p class="pc-sub">Give a role when a member reaches a level. Remove a row with the X button.</p>' +
        `<div class="row-list" id="lvRoleRows">${roleRows}</div>` +
        `<button type="button" class="btn btn-ghost btn-sm" data-action="add-level-role">${icon("plus")} Add role reward</button>` +
      "</div>" +
      `<div class="panel-card"><h3>${icon("lock")} XP blacklists</h3>` +
        '<p class="pc-sub">Messages in these channels, and messages from members with these roles, do not earn XP.</p>' +
        '<div class="form-grid">' +
          `<div class="field span-2"><label>Channels without XP</label>${channelChecks("lv_xp_bl", settings, asArray(settings.xp_blacklist))}</div>` +
          `<div class="field span-2"><label>Roles without XP</label>${roleChecks("lv_xp_rbl", settings, asArray(settings.xp_role_blacklist))}</div>` +
          textField("lv_xp_ubl", "Users without XP", asArray(settings.xp_user_blacklist).join(", "), { span: true, textarea: true, rows: 2, hint: "User IDs, separated by commas or new lines. They keep their current XP but earn no more." }) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("sparkle")} Level-up message</h3>` +
        '<p class="pc-sub">Placeholders: <code>{user}</code>, <code>{level}</code>, <code>{xp}</code>, <code>{xp_needed}</code>, <code>{rank}</code>, <code>{server}</code>.</p>' +
        '<div class="split-layout">' +
          '<div class="form-grid">' +
            fieldWrap("lv_mode", "Display mode", plainSelect("lv_mode", mode, [["embed", "Embed only"], ["plain", "Plain text only"], ["both", "Plain text and embed"]]), "How the level-up message is sent.") +
            textField("lv_outside", "Text outside the embed", cfg.outside_text == null ? "{user}" : cfg.outside_text, { hint: "Ping or content sent above the embed. Use {user} to mention the member." }) +
            textField("lv_title", "Embed title", cfg.embed_title == null ? "⬆️ Level Up!" : cfg.embed_title) +
            textField("lv_color", "Embed color", cfg.embed_color || "", { placeholder: "#60c2fa", hint: "Six digit hex color. Leave empty for the default gold." }) +
            textField("lv_desc", "Embed description", cfg.embed_description == null ? "🎉 {user} reached **Level {level}**!" : cfg.embed_description, { span: true, textarea: true, rows: 3 }) +
            textField("lv_footer", "Embed footer", cfg.embed_footer || "", { span: true }) +
          "</div>" +
          `<div class="preview-col"><span class="preview-label">Live preview</span><div class="dc-preview" id="lvPreview"></div></div>` +
        "</div></div>" +
      saveActions("Save leveling settings")
    );
  }

  function levelRoleRowHtml(level, roleId, settings) {
    return (
      `<div class="row-item lv-role-row">` +
        `<input class="lv-level" type="number" min="1" max="1000" value="${esc(level === "" || level == null ? "" : level)}" placeholder="Level" aria-label="Level">` +
        `<select class="lv-role" aria-label="Reward role">${roleOptions(settings, roleId, "Choose role")}</select>` +
        `<button type="button" class="icon-btn" data-action="remove-row" aria-label="Remove reward">${icon("x")}</button>` +
      `</div>`
    );
  }

  function ticketTypeRowHtml(type, roleId, settings) {
    return (
      `<div class="row-item tk-type-row">` +
        `<input class="tk-type-name" type="text" maxlength="60" value="${esc(type || "")}" placeholder="Type name, for example General" aria-label="Ticket type">` +
        `<select class="tk-type-role" aria-label="Role for this type">${roleOptions(settings, roleId, "Choose role")}</select>` +
        `<button type="button" class="icon-btn" data-action="remove-row" aria-label="Remove ticket type">${icon("x")}</button>` +
      `</div>`
    );
  }

  function tabTickets(settings) {
    const typeRoles = asObject(settings.ticket_type_roles);
    const rows = Object.keys(typeRoles).length
      ? Object.keys(typeRoles).map((type) => ticketTypeRowHtml(type, typeRoles[type], settings)).join("")
      : ticketTypeRowHtml("", "", settings);

    return (
      `<div class="panel-card"><h3>${icon("ticket")} Ticket basics</h3>` +
        '<p class="pc-sub">Tickets create a private channel inside the ticket category. Use <code>/tkt</code> in Discord for transcripts, adding members and closing.</p>' +
        '<div class="form-grid">' +
          textField("tk_category", "Ticket category name", settings.ticket_category || "Tickets", { hint: "The Discord category that holds new ticket channels." }) +
          channelSelect("tk_log_channel", "Ticket log channel", settings.ticket_log_channel, settings, "Ticket opens, closes, transcripts and reviews are logged here.") +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("users")} Staff roles</h3>` +
        '<p class="pc-sub">These roles can see and manage every ticket.</p>' +
        roleChecks("tk_staff_roles", settings, asArray(settings.ticket_staff_roles)) +
      "</div>" +
      `<div class="panel-card"><h3>${icon("layers")} Ticket types</h3>` +
        '<p class="pc-sub">Each type gets its own button and its own staff role. Leave the type name empty to skip a row.</p>' +
        `<div class="row-list" id="tkTypeRows">${rows}</div>` +
        `<button type="button" class="btn btn-ghost btn-sm" data-action="add-tk-type">${icon("plus")} Add ticket type</button>` +
      "</div>" +
      `<div class="panel-card"><h3>${icon("code")} Ticket categories</h3>` +
        '<p class="pc-sub">Full ticket category settings as JSON. This controls the category list shown in the ticket panel.</p>' +
        textField("tk_categories", "Ticket categories (JSON)", JSON.stringify(asObject(settings.ticket_categories), null, 2), { span: true, textarea: true, rows: 8, mono: true }) +
      "</div>" +
      `<div class="panel-card"><h3>${icon("sliders")} Ticket customization</h3>` +
        '<p class="pc-sub">Panel text, questions and form fields as JSON. Keep this as <code>{}</code> to use the defaults.</p>' +
        textField("tk_customization", "Ticket customization (JSON)", JSON.stringify(asObject(settings.ticket_customization), null, 2), { span: true, textarea: true, rows: 8, mono: true }) +
      "</div>" +
      saveActions("Save ticket settings")
    );
  }

