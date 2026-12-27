/* Zenith dashboard: live previews and settings form builders. */
"use strict";

  /* ---------------------------------------------------------------- previews */
  function normHex(value) {
    const raw = String(value || "").trim().replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;
    return "#" + raw.toLowerCase();
  }

  function safePreviewUrl(value) {
    const raw = String(value || "").trim();
    return /^https?:\/\//i.test(raw) ? raw : "";
  }

  function md(text) {
    let out = esc(text == null ? "" : text);
    out = out
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/__([^_]+)__/g, "<u>$1</u>")
      .replace(/~~([^~]+)~~/g, "<s>$1</s>")
      .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
    return out.replace(/\n/g, "<br>");
  }

  function applyWelcomeVars(text, settings) {
    const guild = settings.guild || {};
    return String(text == null ? "" : text)
      .replace(/\{user\}/g, "<@Member>")
      .replace(/\{username\}/g, "Member")
      .replace(/\{servername\}/g, guild.name || "Your Server")
      .replace(/\{id\}/g, "123456789012345678");
  }

  function applyLevelVars(text, settings) {
    const guild = settings.guild || {};
    return String(text == null ? "" : text)
      .replace(/\{user\}/g, "<@Member>")
      .replace(/\{username\}/g, "Member")
      .replace(/\{level\}/g, "42")
      .replace(/\{xp\}/g, "12,450")
      .replace(/\{xp_needed\}/g, "18,400")
      .replace(/\{rank\}/g, "#7")
      .replace(/\{server\}/g, guild.name || "Your Server")
      .replace(/\{servername\}/g, guild.name || "Your Server");
  }

  function previewEmbedHtml(draft) {
    const hex = normHex(draft.color) || "#60c2fa";
    const parts = [];
    const content = String(draft.content || "").trim();
    if (content) parts.push(`<div class="dc-content">${md(content)}</div>`);

    const authorIcon = safePreviewUrl(draft.authorIcon);
    const footerIcon = safePreviewUrl(draft.footerIcon);
    const image = safePreviewUrl(draft.image);
    const thumbnail = safePreviewUrl(draft.thumbnail);
    const fields = asArray(draft.fields);
    const authorName = String(draft.authorName || "").trim();
    const footerText = String(draft.footerText || "").trim();
    const title = String(draft.title || "").trim();
    const description = String(draft.description || "").trim();
    const hasEmbed = title || description || fields.length || authorName || authorIcon || footerText || footerIcon || image || thumbnail || draft.timestamp;

    if (hasEmbed) {
      const inner = [];
      if (authorName || authorIcon) {
        inner.push(
          `<div class="dc-author">${authorIcon ? `<img src="${esc(authorIcon)}" alt="">` : ""}<span>${esc(authorName)}</span></div>`
        );
      }
      if (title) inner.push(`<div class="dc-title">${draft.url && safePreviewUrl(draft.url) ? `<span>${md(title)}</span>` : md(title)}</div>`);
      if (description) inner.push(`<div class="dc-desc">${md(description)}</div>`);
      if (fields.length) {
        inner.push(
          '<div class="dc-fields">' +
            fields
              .map(
                (field) =>
                  `<div class="dc-field${field.inline ? " inline" : ""}"><div class="dc-field-name">${md(field.name || "")}</div><div class="dc-field-value">${md(field.value || "")}</div></div>`
              )
              .join("") +
          "</div>"
        );
      }
      if (image) inner.push(`<img class="dc-image" src="${esc(image)}" alt="">`);
      if (footerText || footerIcon || draft.timestamp) {
        inner.push(
          `<div class="dc-footer">${footerIcon ? `<img src="${esc(footerIcon)}" alt="">` : ""}<span>${esc(footerText)}</span>` +
          (draft.timestamp ? `<span class="dc-time">Today at 12:00</span>` : "") +
          "</div>"
        );
      }
      parts.push(
        `<div class="dc-embed" style="border-left-color:${hex}">` +
          (thumbnail ? `<img class="dc-thumb" src="${esc(thumbnail)}" alt="">` : "") +
          `<div class="dc-embed-body">${inner.join("")}</div>` +
        "</div>"
      );
    }

    if (!parts.length) return '<div class="dc-empty">Your preview appears here.</div>';
    return `<div class="dc-message"><span class="dc-avatar">Z</span><div class="dc-bubble"><span class="dc-bot-name">Zenith <em>APP</em></span>${parts.join("")}</div></div>`;
  }

  function collectEmbedDraft() {
    const fields = $$("#embFields .emb-field-row").map((row) => ({
      name: String(($(".emb-f-name", row) || {}).value || ""),
      value: String(($(".emb-f-value", row) || {}).value || ""),
      inline: !!($(".emb-f-inline", row) || {}).checked,
    })).filter((field) => field.name.trim() || field.value.trim());
    return {
      content: valueOf("emb_content"),
      title: valueOf("emb_title"),
      url: valueOf("emb_url").trim(),
      description: valueOf("emb_desc"),
      color: valueOf("emb_color").trim(),
      authorName: valueOf("emb_author"),
      authorIcon: valueOf("emb_author_icon").trim(),
      footerText: valueOf("emb_footer"),
      footerIcon: valueOf("emb_footer_icon").trim(),
      image: valueOf("emb_image").trim(),
      thumbnail: valueOf("emb_thumbnail").trim(),
      timestamp: checked("emb_timestamp"),
      fields,
    };
  }

  function refreshEmbedPreview() {
    const root = byId("embPreview");
    if (!root) return;
    root.innerHTML = previewEmbedHtml(collectEmbedDraft());
  }

  function refreshWelcomePreviews() {
    const settings = getSettings();
    const welcomeRoot = byId("wPreviewWelcome");
    if (welcomeRoot) {
      welcomeRoot.innerHTML = previewEmbedHtml({
        content: applyWelcomeVars(valueOf("w_outside"), settings),
        title: applyWelcomeVars(valueOf("w_title"), settings),
        description: applyWelcomeVars(valueOf("w_desc"), settings),
        footerText: applyWelcomeVars(valueOf("w_footer"), settings),
        color: "#00a8fc",
      });
      const dm = valueOf("w_welcome_dm").trim();
      if (dm) {
        welcomeRoot.insertAdjacentHTML(
          "beforeend",
          `<div class="dc-dm"><strong>Direct message</strong><div class="dc-content">${md(applyWelcomeVars(dm, settings))}</div></div>`
        );
      }
    }
    const goodbyeRoot = byId("wPreviewGoodbye");
    if (goodbyeRoot) {
      goodbyeRoot.innerHTML = previewEmbedHtml({
        content: applyWelcomeVars(valueOf("w_gb_outside"), settings),
        description: applyWelcomeVars(valueOf("w_gb_desc"), settings),
        footerText: applyWelcomeVars(valueOf("w_gb_footer"), settings),
        color: "#60c2fa",
      });
    }
  }

  function refreshLevelPreview() {
    const root = byId("lvPreview");
    if (!root) return;
    const settings = getSettings();
    const mode = valueOf("lv_mode");
    const outside = applyLevelVars(valueOf("lv_outside"), settings).trim();
    const description = applyLevelVars(valueOf("lv_desc"), settings);
    const draft = {
      content: mode === "embed" ? "" : (outside || (mode === "plain" ? description : "")),
      title: mode === "plain" ? "" : applyLevelVars(valueOf("lv_title"), settings),
      description: mode === "plain" ? "" : description,
      footerText: mode === "plain" ? "" : applyLevelVars(valueOf("lv_footer"), settings),
      color: normHex(valueOf("lv_color")) || "#f5b942",
    };
    if (mode === "plain") draft.content = outside || description;
    if (!draft.content && !draft.title && !draft.description && !draft.footerText) {
      root.innerHTML = '<div class="dc-empty">Your preview appears here.</div>';
      return;
    }
    root.innerHTML = previewEmbedHtml(draft);
  }

  /* ---------------------------------------------------------------- builders */
  const builders = {
    general() {
      const data = {
        ticket_category: valueOf("g_ticket_category").trim() || "Tickets",
        support_start: timeValue("g_support_start"),
        support_end: timeValue("g_support_end"),
        welcome_enabled: checked("g_welcome_enabled"),
        welcome_embed: checked("g_welcome_embed"),
        goodbye_embed: checked("g_goodbye_embed"),
      };
      CHANNEL_FIELDS.forEach(([key]) => {
        data[key] = nullableValue(valueOf("g_" + key));
      });
      const prefix = valueOf("g_prefix").trim();
      if (prefix) data.prefix = prefix;
      LOG_CHANNEL_FIELDS.forEach(([section, key]) => {
        const existing = asObject(getSettings()[section]);
        const current = existing[key] == null ? "" : String(existing[key]);
        const next = nullableValue(valueOf("g_" + section + "_" + key));
        if (String(next == null ? "" : next) === current) return;
        data[section] = Object.assign({}, data[section] || {}, { [key]: next });
      });
      return data;
    },
    welcome() {
      return {
        welcome_embed_title: valueOf("w_title").trim() || null,
        welcome_embed_description: valueOf("w_desc").trim() || null,
        welcome_embed_footer: valueOf("w_footer").trim() || null,
        welcome_outside_content: valueOf("w_outside") || null,
        welcome_dm: valueOf("w_welcome_dm").trim() || null,
        welcome_ignore_bots: checked("w_ignore_bots"),
        goodbye_embed_description: valueOf("w_gb_desc").trim() || null,
        goodbye_embed_footer: valueOf("w_gb_footer").trim() || null,
        goodbye_outside_content: valueOf("w_gb_outside") || null,
        autoroles: selectedValues("w_autoroles"),
      };
    },
    automod() {
      const existing = asObject(getSettings().automod);
      const extra = parseJsonField("am_extra", "AutoMod extra settings");
      const numericIds = (values) => asArray(values)
        .map((value) => String(value == null ? "" : value).trim())
        .filter((value) => /^\d+$/.test(value) && value !== "0");
      const listOf = (id, invites) => {
        const out = [];
        valueOf(id).split(/[\s,;]+/).forEach((part) => {
          let e = part.trim().toLowerCase().split("?")[0].split("#")[0];
          if (invites) e = e.replace(/\/+$/, "").split("/").pop();
          else e = e.replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").replace(/^\/+|\/+$/g, "");
          if (e && out.indexOf(e) === -1) out.push(e);
        });
        return out.slice(0, 100);
      };
      const punishments = {};
      const thresholds = {};
      const escalations = {};
      AUTOMOD_MODULES.forEach(([key]) => {
        punishments[key] = valueOf("am_punish_" + key) || "delete";
        thresholds[key] = parseIntOr("am_thresh_" + key, 3, 1, 20);
        escalations[key] = valueOf("am_esc_" + key) || "timeout";
      });
      const badWordsOn = checked("am_bad_words_on");
      const mentionOn = checked("am_mention_limit_on");
      const words = normalizeWordList(valueOf("am_bad_words").split(/[\n,]+/));
      const existingWhitelists = asObject(existing.module_whitelist);
      const moduleWhitelists = Object.assign({}, existingWhitelists);
      AUTOMOD_MODULES.forEach(([key]) => {
        moduleWhitelists[key] = Object.assign({}, asObject(existingWhitelists[key]), {
          users: numericIds(parseIdList(valueOf("am_wl_users_" + key))),
          roles: numericIds(selectedValues("am_wl_roles_" + key)),
          channels: numericIds(selectedValues("am_wl_channels_" + key)),
          categories: numericIds(selectedValues("am_wl_categories_" + key)),
        });
      });
      const modeled = {
        enabled: checked("am_enabled"),
        anti_spam: checked("am_anti_spam"),
        anti_invite: checked("am_anti_invite"),
        anti_links: checked("am_anti_links"),
        caps_filter: checked("am_caps_filter"),
        mention_limit: mentionOn ? parseIntOr("am_mention_limit", 5, 1, 50) : 1000000,
        spam_similar_count: parseIntOr("am_spam_similar", 3, 2, 20),
        log_channel: nullableValue(valueOf("am_log_channel")),
        ignored_roles: numericIds(selectedValues("am_ignored_roles")),
        ignored_channels: numericIds(selectedValues("am_ignored_channels")),
        module_whitelist: moduleWhitelists,
        allowed_links: listOf("am_allowed_links", false),
        blocked_links: listOf("am_blocked_links", false),
        allowed_invites: listOf("am_allowed_invites", true),
        blocked_invites: listOf("am_blocked_invites", true),
        punishments: Object.assign({}, asObject(extra.punishments), punishments),
        warn_thresholds: Object.assign({}, asObject(extra.warn_thresholds), thresholds),
        escalations: Object.assign({}, asObject(extra.escalations), escalations),
      };
      if (!badWordsOn) modeled.bad_words = [];
      else if (words.length) modeled.bad_words = withDefaultBadWords(words);
      else modeled._reset_bad_words = true;
      const full = Object.assign({}, extra, modeled);
      const changed = {};
      Object.keys(full).forEach((key) => {
        if (JSON.stringify(full[key]) !== JSON.stringify(existing[key])) changed[key] = full[key];
      });
      return { automod: changed };
    },
    logging() {
      const logging = {
        enabled: checked("log_enabled"),
        channel: nullableValue(valueOf("log_channel")),
      };
      LOG_EVENTS.forEach(([key]) => {
        logging[key] = checked("log_evt_" + key);
      });
      return { logging };
    },
    leveling() {
      const existing = asObject(getSettings().level_up_config);
      const mode = valueOf("lv_mode");
      const cfg = Object.assign({}, existing, {
        display_mode: ["embed", "plain", "both"].indexOf(mode) !== -1 ? mode : "both",
        outside_text: valueOf("lv_outside"),
        embed_title: valueOf("lv_title"),
        embed_description: valueOf("lv_desc"),
        embed_footer: valueOf("lv_footer"),
        embed_color: valueOf("lv_color").trim(),
      });
      const roles = {};
      $$("#lvRoleRows .row-item").forEach((row) => {
        const level = parseInt((row.querySelector(".lv-level") || {}).value, 10);
        const roleId = (row.querySelector(".lv-role") || {}).value || "";
        if (Number.isFinite(level) && level > 0 && roleId) roles[String(level)] = roleId;
      });
      return {
        leveling_enabled: checked("lv_enabled"),
        level_role_replace: checked("lv_role_replace"),
        level_channel: nullableValue(valueOf("lv_channel")),
        level_roles: roles,
        xp_blacklist: selectedValues("lv_xp_bl"),
        xp_role_blacklist: selectedValues("lv_xp_rbl"),
        xp_user_blacklist: parseIdList(valueOf("lv_xp_ubl")),
        level_up_config: cfg,
      };
    },
    tickets() {
      const typeRoles = {};
      $$("#tkTypeRows .row-item").forEach((row) => {
        const type = String((row.querySelector(".tk-type-name") || {}).value || "").trim();
        const roleId = (row.querySelector(".tk-type-role") || {}).value || "";
        if (type && roleId) typeRoles[type] = roleId;
      });
      return {
        ticket_category: valueOf("tk_category").trim() || "Tickets",
        ticket_log_channel: nullableValue(valueOf("tk_log_channel")),
        ticket_staff_roles: selectedValues("tk_staff_roles"),
        ticket_type_roles: typeRoles,
        ticket_categories: parseJsonField("tk_categories", "Ticket categories"),
        ticket_customization: parseJsonField("tk_customization", "Ticket customization"),
      };
    },
    verification() {
      return {
        verification_role_id: nullableValue(valueOf("vf_role")),
        verification_log_channel: nullableValue(valueOf("vf_log")),
        verification_category: valueOf("vf_category").trim() || null,
      };
    },
    antinuke() {
      const extra = parseJsonField("an_extra", "Anti-Nuke extra settings");
      const existing = asObject(asObject(getSettings().antinuke).event_config);
      const events = {};
      ANTINUKE_EVENTS.forEach(([key, , fallback]) => {
        const base = Object.assign({}, asObject(existing[key]));
        const threshold = parseIntOr("an_thresh_" + key, base.default_threshold || fallback, 1, 50);
        events[key] = Object.assign(base, {
          enabled: checked("an_evt_" + key),
          custom_threshold: threshold,
        });
      });
      const modeled = {
        enabled: checked("an_enabled"),
        punishment: valueOf("an_punishment") || "timeout",
        duration: parseIntOr("an_duration", 60, 1, 1440),
        log_channel: nullableValue(valueOf("an_log_channel")),
        global_whitelist: parseIdList(valueOf("an_gw_users")),
        global_whitelist_roles: selectedValues("an_gwl_roles"),
        forbidden_channels: selectedValues("an_forbidden_channels"),
        forbidden_categories: selectedValues("an_forbidden_categories"),
        event_config: events,
      };
      return { antinuke: Object.assign({}, extra, modeled) };
    },
    "server-stats"() {
      const kind = valueOf("sc_type");
      const create = [];
      if (kind) create.push({ type: kind, goal: parseIntOr("sc_goal", 0, 0, 10000000), template: valueOf("sc_template").trim() });
      return {
        stat_counters: {
          create,
          remove: asArray(selectedValues("sc_remove")),
          goal: parseIntOr("sc_goal_edit", 0, 0, 10000000),
        },
      };
    },
    "media-only"() {
      const ids = asArray(selectedValues("am_media_channels"))
        .map((value) => String(value == null ? "" : value).trim())
        .filter((value) => /^\d+$/.test(value) && value !== "0");
      return { media_only_channels: ids };
    },
    counting() {
      const existing = asObject(getSettings().counting);
      const emojis = Object.assign({}, asObject(existing.emojis), {
        correct: valueOf("cnt_em_correct").trim(),
        wrong: valueOf("cnt_em_wrong").trim(),
        milestone: valueOf("cnt_em_milestone").trim(),
        high_score: valueOf("cnt_em_high").trim(),
        save: valueOf("cnt_em_save").trim(),
      });
      const milestones = valueOf("cnt_milestones")
        .split(/[\s,]+/)
        .map((part) => parseInt(part, 10))
        .filter((number) => Number.isFinite(number) && number > 0);
      return {
        counting: Object.assign({}, existing, {
          channel: nullableValue(valueOf("cnt_channel")),
          allow_same_user: checked("cnt_same_user"),
          reset_on_fail: checked("cnt_reset"),
          cooldown: parseIntOr("cnt_cooldown", 2, 0, 60),
          save_limit: parseIntOr("cnt_save_limit", 3, -1, 100),
          save_cooldown: parseIntOr("cnt_save_cd", 3, 0, 600),
          milestones,
          emojis,
        }),
      };
    },
    jtc() {
      const existing = asObject(getSettings().jtc);
      return {
        jtc: Object.assign({}, existing, {
          jtc_channel: nullableValue(valueOf("jtc_trigger")),
          control_panel_channel: nullableValue(valueOf("jtc_panel")),
          staff_role_id: nullableValue(valueOf("jtc_staff")),
          name_template: valueOf("jtc_template").trim() || "{username}'s Channel",
          user_limit: parseIntOr("jtc_limit", 0, 0, 99),
        }),
      };
    },
    utilities() {
      return {
        autotranslate: parseJsonField("ut_auto", "Auto-translate settings"),
        forum_lock_log_channel: nullableValue(valueOf("ut_forum_log")),
        forum_auto_lock: parseJsonField("ut_forum_lock", "Forum auto-lock rules"),
      };
    },
  };


