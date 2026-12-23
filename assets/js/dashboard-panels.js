/* Zenith dashboard: section panels, rendered from the loaded guild settings. */
"use strict";

  const panels = {
    general() {
      const g = asObject(getSettings().guild);
      const welcome = asObject(getSettings().welcome);
      const roles = asArray(state.roles)
        .filter((role) => role && role.name !== "@everyone" && !role.managed)
        .sort((a, b) => (b.position || 0) - (a.position || 0) || String(a.name).localeCompare(String(b.name)))
        .map((role) => `<option value="${esc(role.id)}">${esc(role.name)}</option>`);
      const channel = (key, label, hint, settings) => {
        const value = settings[key] == null ? "" : String(settings[key]);
        return `<label class="field"><span>${esc(label)}</span><select data-key="${esc(key)}" data-channel-select>${channelOptions(value, ["text", "news"])}</select>${hint ? `<em>${esc(hint)}</em>` : ""}</label>`;
      };
      const logChannel = (section, key, label) => {
        const settings = asObject(getSettings()[section]);
        const value = settings[key] == null ? "" : String(settings[key]);
        return `<label class="field"><span>${esc(label)}</span><select data-key="${esc(section)}_${esc(key)}" data-channel-select>${channelOptions(value, ["text", "news"])}</select></label>`;
      };
      const toggle = (key, label, value, hint) => `
        <label class="switch-row">
          <span><b>${esc(label)}</b>${hint ? `<em>${esc(hint)}</em>` : ""}</span>
          <span class="switch"><input type="checkbox" data-key="${esc(key)}"${value ? " checked" : ""}><span class="track"></span></span>
        </label>`;
      return `
        <div class="grid-2">
          <label class="field"><span>Server prefix</span><input type="text" data-key="g_prefix" value="${esc(g.prefix == null ? "!" : g.prefix)}" maxlength="5" placeholder="!"><em>Used for legacy prefix commands.</em></label>
          <label class="field"><span>Ticket category name</span><input type="text" data-key="g_ticket_category" value="${esc(g.ticket_category == null ? "Tickets" : g.ticket_category)}" maxlength="90" placeholder="Tickets"><em>Fallback category name when no category is set for a ticket type.</em></label>
          ${channel("support_role_id", "Support role", "", g)}
          ${channel("staff_channel_id", "Staff channel", "", g)}
          <label class="field"><span>Support start (UTC)</span><input type="time" data-key="g_support_start" value="${esc(timeInput(g.support_start))}"><em>Used by support hours checks. Leave empty to disable.</em></label>
          <label class="field"><span>Support end (UTC)</span><input type="time" data-key="g_support_end" value="${esc(timeInput(g.support_end))}"><em>Support hours end time in UTC.</em></label>
        </div>
        <h3 class="panel-sub">Welcome and leave</h3>
        <div class="grid-2">
          <label class="field"><span>Welcome channel</span><select data-key="welcome_channel_id" data-channel-select>${channelOptions(welcome.welcome_channel_id == null ? "" : String(welcome.welcome_channel_id), ["text", "news"])}</select></label>
          <label class="field"><span>Goodbye channel</span><select data-key="goodbye_channel_id" data-channel-select>${channelOptions(welcome.goodbye_channel_id == null ? "" : String(welcome.goodbye_channel_id), ["text", "news"])}</select></label>
        </div>
        <div class="switch-stack">
          ${toggle("g_welcome_enabled", "Send welcome and leave messages", welcome.welcome_enabled, "Turn off to stop all welcome and goodbye messages.")}
          ${toggle("g_welcome_embed", "Use embed for welcome messages", welcome.welcome_embed, "Off sends plain text using the outside content.")}
          ${toggle("g_goodbye_embed", "Use embed for goodbye messages", welcome.goodbye_embed, "Off sends plain text using the outside content.")}
        </div>
        <h3 class="panel-sub">Log channels</h3>
        <div class="grid-2">
          ${LOG_CHANNEL_FIELDS.map(([section, key, label]) => logChannel(section, key, label)).join("")}
        </div>`;
    },

    welcome() {
      const w = asObject(getSettings().welcome);
      const str = (value) => (value == null ? "" : String(value));
      const autoRoles = new Set(asArray(w.autoroles).map(String));
      return `
        <div class="grid-2">
          <label class="field"><span>Welcome channel</span><select data-key="welcome_channel_id" data-channel-select>${channelOptions(str(w.welcome_channel_id), ["text", "news"])}</select></label>
          <label class="field"><span>Goodbye channel</span><select data-key="goodbye_channel_id" data-channel-select>${channelOptions(str(w.goodbye_channel_id), ["text", "news"])}</select></label>
        </div>
        <div class="switch-stack">
          <label class="switch-row"><span><b>Enable welcome and goodbye messages</b><em>Master switch for both messages.</em></span><span class="switch"><input type="checkbox" data-key="welcome_enabled"${w.welcome_enabled ? " checked" : ""}><span class="track"></span></span></label>
          <label class="switch-row"><span><b>Use embed for welcome</b><em>Off sends plain text using the outside content.</em></span><span class="switch"><input type="checkbox" data-key="welcome_embed"${w.welcome_embed ? " checked" : ""}><span class="track"></span></span></label>
          <label class="switch-row"><span><b>Use embed for goodbye</b><em>Off sends plain text using the outside content.</em></span><span class="switch"><input type="checkbox" data-key="welcome_embed"${w.welcome_embed ? " checked" : ""}><span class="track"></span></span></label>
        </div>
        <div class="grid-2 panel-gap">
          <div class="card sub-card">
            <h3>Welcome embed</h3>
            <label class="field"><span>Title</span><input type="text" data-key="w_title" value="${esc(str(w.welcome_embed_title))}" placeholder="Welcome {username}!"></label>
            <label class="field"><span>Description</span><textarea data-key="w_desc" rows="3" placeholder="Welcome to {servername}, {user}!">${esc(str(w.welcome_embed_description))}</textarea></label>
            <label class="field"><span>Footer</span><input type="text" data-key="w_footer" value="${esc(str(w.welcome_embed_footer))}" placeholder="Member #{member_count}"></label>
            <label class="field"><span>Outside content</span><textarea data-key="w_outside" rows="2" placeholder="Message sent above the embed.">${esc(str(w.welcome_outside_content))}</textarea></label>
            <label class="field"><span>Direct message</span><textarea data-key="w_welcome_dm" rows="2" placeholder="Optional welcome DM to the new member.">${esc(str(w.welcome_dm))}</textarea></label>
            <p class="hint">Variables: {user}, {mention}, {username}, {servername}, {member_count}.</p>
          </div>
          <div class="card sub-card">
            <h3>Goodbye embed</h3>
            <label class="field"><span>Description</span><textarea data-key="w_gb_desc" rows="3" placeholder="Goodbye {username}.">${esc(str(w.goodbye_embed_description))}</textarea></label>
            <label class="field"><span>Footer</span><input type="text" data-key="w_gb_footer" value="${esc(str(w.goodbye_embed_footer))}" placeholder="We will miss you"></label>
            <label class="field"><span>Outside content</span><textarea data-key="w_gb_outside" rows="2" placeholder="Message sent above the embed.">${esc(str(w.goodbye_outside_content))}</textarea></label>
          </div>
        </div>
        <h3 class="panel-sub">Live preview</h3>
        <div class="preview-grid">
          <div class="card preview-card"><h4>Welcome message</h4><div class="dc-preview" id="wPreviewWelcome"></div></div>
          <div class="card preview-card"><h4>Goodbye message</h4><div class="dc-preview" id="wPreviewGoodbye"></div></div>
        </div>
        <h3 class="panel-sub">Autoroles</h3>
        ${rolePicker("w_autoroles", asArray(state.roles).filter((role) => role && role.name !== "@everyone" && !role.managed).map((role) => ({
          value: String(role.id),
          label: role.name,
          sub: "#" + hexOf(role.color),
          swatch: hexOf(role.color),
          selected: autoRoles.has(String(role.id)),
        })))}
        <p class="hint">Roles given automatically when a member joins.</p>`;
    },

    automod() {
      const a = asObject(getSettings().automod);
      const extra = asObject(a._extra);
      const ext = Object.assign({}, extra, a);
      delete ext._extra;
      const storedWords = asObject(getSettings().automod).bad_words;
      const customWords = customBadWords(storedWords);
      const wordsOn = !Array.isArray(storedWords) || storedWords.length > 0;
      const financial = asObject(ext.financial_settings);
      const wl = asObject(ext.module_whitelist);
      const whitelistFor = (key) => asObject(wl[key]);
      const idOptions = (items) => asArray(items).map((item) => {
        const obj = asObject(item);
        return { value: String(obj.id), label: obj.name || obj.id, sub: obj.id ? "ID " + obj.id : "" };
      });
      const selectedIds = (values) => new Set(asArray(values).map(String));
      const whitelistEditor = (key) => {
        const entry = whitelistFor(key);
        return `
          <details class="am-wl">
            <summary>Whitelist</summary>
            <div class="am-wl-grid">
              <div class="field"><span>Users</span><input type="text" data-key="am_wl_users_${esc(key)}" value="${esc(parseIdList(entry.users).join(", "))}" placeholder="User IDs separated by commas"><em>User IDs skip this module.</em></div>
              ${rolePicker("am_wl_roles_" + key, idOptions(state.roles).map((option) => Object.assign(option, { selected: selectedIds(entry.roles).has(option.value) })))}
              ${channelPicker("am_wl_channels_" + key, idOptions(state.channels).filter((option) => ["text", "news", "voice", "forum"].indexOf(String(channelTypeMap[option.value] || "")) !== -1).map((option) => Object.assign(option, { selected: selectedIds(entry.channels).has(option.value) })))}
              ${channelPicker("am_wl_categories_" + key, idOptions(state.channels).filter((option) => String(channelTypeMap[option.value] || "") === "category").map((option) => Object.assign(option, { selected: selectedIds(entry.categories).has(option.value) })))}
            </div>
          </details>`;
      };
      const modules = AUTOMOD_MODULES.map(([key, label, icon], index) => {
        const punish = valueOf("am_punish_" + key) || String(asObject(ext.punishments)[key] || "delete");
        const thresh = ext.warn_thresholds && ext.warn_thresholds[key] != null ? ext.warn_thresholds[key] : (index < 4 ? 3 : 5);
        const escMode = asObject(ext.escalations)[key] || "timeout";
        const active = key === "bad_words" ? wordsOn : key === "mention_limit" ? checked("am_mention_limit_on") || (ext.mention_limit != null && Number(ext.mention_limit) < 1000000) : true;
        return `
          <div class="am-module" data-am-module="${esc(key)}">
            <div class="am-module-head">
              <span class="am-module-name">${iconSvg(icon)}<span>${esc(label)}</span></span>
              ${key === "bad_words"
                ? `<label class="switch"><input type="checkbox" data-key="am_bad_words_on"${active ? " checked" : ""}><span class="track"></span></label>`
                : key === "mention_limit"
                  ? `<label class="switch"><input type="checkbox" data-key="am_mention_limit_on"${active ? " checked" : ""}><span class="track"></span></label>`
                  : ""}
            </div>
            <div class="am-module-controls">
              <label class="field"><span>Action</span><select data-key="am_punish_${esc(key)}">${optionList(AUTOMOD_PUNISHMENTS, punish)}</select></label>
              <label class="field"><span>Warn threshold</span><input type="number" data-key="am_thresh_${esc(key)}" value="${esc(String(thresh))}" min="1" max="20"><em>Warnings before action.</em></label>
              <label class="field"><span>Escalation</span><select data-key="am_esc_${esc(key)}">${optionList(AUTOMOD_ESCALATIONS, escMode)}</select></label>
            </div>
            ${key === "bad_words" ? `<div class="am-module-extra"><label class="field"><span>Extra blocked words</span><textarea data-key="am_bad_words" rows="3" placeholder="One word per line or comma separated">${esc(customWords.join(", "))}</textarea><em>These words are added to the default bad words. List any phrase on its own line. Leave empty to use only the default bad words. Turn the switch off to disable the bad words filter.</em></label></div>` : ""}
            ${whitelistEditor(key)}
          </div>`;
      }).join("");
      return `
        <div class="switch-row">
          <span><b>Enable AutoMod</b><em>Master switch for all AutoMod modules.</em></span>
          <span class="switch"><input type="checkbox" data-key="am_enabled"${a.enabled !== false ? " checked" : ""}><span class="track"></span></span>
        </div>
        <div class="grid-2">
          <label class="field"><span>AutoMod log channel</span><select data-key="am_log_channel" data-channel-select>${channelOptions(a.log_channel == null ? "" : String(a.log_channel), ["text", "news"])}</select></label>
          <label class="field"><span>Mention limit per message</span><input type="number" data-key="am_mention_limit" value="${esc(String(a.mention_limit != null && Number(a.mention_limit) < 1000000 ? a.mention_limit : 5))}" min="1" max="50"></label>
        </div>
        ${rolePicker("am_ignored_roles", idOptions(state.roles).map((option) => { const item = Object.assign(option, { selected: asArray(a.ignored_roles).map(String).indexOf(option.value) !== -1 }); return item; }))}
        ${channelPicker("am_ignored_channels", idOptions(state.channels).map((option) => Object.assign(option, { selected: asArray(a.ignored_channels).map(String).indexOf(option.value) !== -1 })))}
        <h3 class="panel-sub">Modules</h3>
        <div class="am-grid">${modules}</div>
        <details class="details-card">
          <summary>AutoMod extra settings (JSON)</summary>
          <label class="field"><span>Advanced settings</span><textarea data-key="am_extra" data-json rows="8" spellcheck="false">${esc(JSON.stringify(extra, null, 2))}</textarea><em>Extra filters: link whitelist, anti-spam limits, caps percentage and financial settings.</em></label>
        </details>`;
    },

    logging() {
      const l = asObject(getSettings().logging);
      return `
        <div class="switch-row">
          <span><b>Enable logging</b><em>Send server events to the log channel.</em></span>
          <span class="switch"><input type="checkbox" data-key="log_enabled"${l.enabled !== false ? " checked" : ""}><span class="track"></span></span>
        </div>
        <label class="field"><span>Log channel</span><select data-key="log_channel" data-channel-select>${channelOptions(l.channel == null ? "" : String(l.channel), ["text", "news"])}</select></label>
        <h3 class="panel-sub">Events</h3>
        <div class="log-events">
          ${LOG_EVENTS.map(([key, label]) => `<label class="log-evt"><input type="checkbox" data-key="log_evt_${esc(key)}"${l[key] !== false ? " checked" : ""}><span>${esc(label)}</span></label>`).join("")}
        </div>`;
    },

    leveling() {
      const l = asObject(getSettings().leveling);
      const cfg = asObject(getSettings().level_up_config);
      const roleRows = asArray(l.level_roles).map((entry) => {
        const pair = asObject(entry);
        return { level: pair.level, role: pair.role || pair.role_id || "" };
      });
      const rowsHtml = roleRows.map((row) => levelRoleRow(row.level, row.role)).join("");
      return `
        <div class="switch-row">
          <span><b>Enable leveling</b><em>Members gain XP by chatting.</em></span>
          <span class="switch"><input type="checkbox" data-key="lv_enabled"${l.leveling_enabled ? " checked" : ""}><span class="track"></span></span>
        </div>
        <div class="grid-2">
          <label class="field"><span>Level-up channel</span><select data-key="lv_channel" data-channel-select>${channelOptions(l.level_channel == null ? "" : String(l.level_channel), ["text", "news"])}</select><em>Leave empty to use the current channel.</em></label>
          <label class="field"><span>Display mode</span><select data-key="lv_mode">${optionList([["both", "Embed and plain text"], ["embed", "Embed only"], ["plain", "Plain text only"]], cfg.display_mode || "both")}</select></label>
        </div>
        <div class="grid-2 panel-gap">
          <div class="card sub-card">
            <h3>Message content</h3>
            <label class="field"><span>Outside text</span><textarea data-key="lv_outside" rows="2" placeholder="GG {user}, you reached level {level}!">${esc(cfg.outside_text == null ? "GG {user}, you reached level {level}!" : String(cfg.outside_text))}</textarea></label>
            <label class="field"><span>Embed title</span><input type="text" data-key="lv_title" value="${esc(cfg.embed_title == null ? "Level up!" : String(cfg.embed_title))}"></label>
            <label class="field"><span>Embed description</span><textarea data-key="lv_desc" rows="2">${esc(cfg.embed_description == null ? "{user} reached level **{level}**!" : String(cfg.embed_description))}</textarea></label>
            <label class="field"><span>Embed footer</span><input type="text" data-key="lv_footer" value="${esc(cfg.embed_footer == null ? "{server}" : String(cfg.embed_footer))}"></label>
            <label class="field"><span>Embed color</span><input type="text" data-key="lv_color" value="${esc(cfg.embed_color || "#f5b942")}" placeholder="#f5b942" maxlength="7"></label>
            <p class="hint">Variables: {user}, {mention}, {username}, {level}, {xp}, {xp_needed}, {rank}, {server}.</p>
          </div>
          <div class="card preview-card"><h4>Live preview</h4><div class="dc-preview" id="lvPreview"></div></div>
        </div>
        <h3 class="panel-sub">Level roles</h3>
        <div id="lvRoleRows">${rowsHtml || levelRoleRow("", "")}</div>
        <button type="button" class="btn btn-ghost btn-sm" id="addLevelRole">+ Add level role</button>
        <div class="grid-2 panel-gap">
          ${rolePicker("lv_xp_bl", idOptions(state.roles).map((option) => Object.assign(option, { selected: asArray(l.xp_blacklist).map(String).indexOf(option.value) !== -1 })))}
          ${rolePicker("lv_xp_rbl", idOptions(state.roles).map((option) => Object.assign(option, { selected: asArray(l.xp_role_blacklist).map(String).indexOf(option.value) !== -1 })))}
        </div>
        <p class="hint">The first picker takes channel IDs for XP blacklist; the second takes role IDs.</p>`;
    },

    tickets() {
      const t = asObject(getSettings().tickets);
      const typeRows = Object.entries(asObject(t.ticket_type_roles)).map(([name, role]) => ({ name, role: String(role || "") }));
      const rowsHtml = typeRows.map((row) => ticketTypeRow(row.name, row.role)).join("");
      const staffRoles = new Set(asArray(t.ticket_staff_roles).map(String));
      return `
        <div class="grid-2">
          <label class="field"><span>Ticket category</span><input type="text" data-key="tk_category" value="${esc(t.ticket_category == null ? "Tickets" : String(t.ticket_category))}" placeholder="Tickets"><em>Category name for new tickets.</em></label>
          <label class="field"><span>Ticket log channel</span><select data-key="tk_log_channel" data-channel-select>${channelOptions(t.ticket_log_channel == null ? "" : String(t.ticket_log_channel), ["text", "news"])}</select></label>
        </div>
        ${rolePicker("tk_staff_roles", idOptions(state.roles).map((option) => Object.assign(option, { selected: staffRoles.has(option.value) })))}
        <h3 class="panel-sub">Ticket types</h3>
        <div id="tkTypeRows">${rowsHtml}</div>
        <button type="button" class="btn btn-ghost btn-sm" id="addTicketType">+ Add ticket type</button>
        <details class="details-card">
          <summary>Ticket categories (JSON)</summary>
          <label class="field"><span>Categories</span><textarea data-key="tk_categories" data-json rows="8" spellcheck="false">${esc(JSON.stringify(t.ticket_categories == null ? {} : t.ticket_categories, null, 2))}</textarea></label>
        </details>
        <details class="details-card">
          <summary>Ticket customization (JSON)</summary>
          <label class="field"><span>Customization</span><textarea data-key="tk_customization" data-json rows="8" spellcheck="false">${esc(JSON.stringify(t.ticket_customization == null ? {} : t.ticket_customization, null, 2))}</textarea></label>
        </details>`;
    },

    verification() {
      const v = asObject(getSettings().verification);
      const showType = String(v.verification_type || "button").toLowerCase();
      const channelId = v.verification_channel == null ? "" : String(v.verification_channel);
      const current = v.current_verification_channel == null ? "" : String(v.current_verification_channel);
      return `
        <div class="grid-2">
          <label class="field"><span>Verification type</span><select data-key="vf_type">${optionList([["button", "Button"], ["captcha", "Captcha"]], showType)}</select></label>
          <label class="field"><span>Log channel</span><select data-key="vf_log" data-channel-select>${channelOptions(v.verification_log_channel == null ? "" : String(v.verification_log_channel), ["text", "news"])}</select></label>
          <label class="field"><span>Verified role</span><select data-key="vf_role" data-role-select>${roleOptions(v.verification_role_id == null ? "" : String(v.verification_role_id))}</select></label>
          <label class="field"><span>Category name</span><input type="text" data-key="vf_category" value="${esc(v.verification_category == null ? "Verification" : String(v.verification_category))}" placeholder="Verification"></label>
          <label class="field"><span>Verification channel</span><select data-key="vf_channel" data-channel-select>${channelOptions(channelId, ["text", "news"])}</select><em>Channel where the verification prompt is posted.</em></label>
          <label class="field"><span>Voucher channel</span><select data-key="vf_voucher" data-channel-select>${channelOptions(current, ["text", "news"])}</select><em>Channel where pending verification requests are stored.</em></label>
        </div>`;
    },

    antinuke() {
      const a = asObject(getSettings().antinuke);
      const extra = asObject(asObject(a).extra);
      const ext = Object.assign({}, extra, a);
      delete ext.extra;
      delete ext._extra;
      const cfg = asObject(a.event_config);
      const globalUsers = new Set(asArray(a.global_whitelist).map(String));
      const globalRoles = new Set(asArray(a.global_whitelist_roles).map(String));
      const forbiddenChannels = new Set(asArray(a.forbidden_channels).map(String));
      const forbiddenCategories = new Set(asArray(a.forbidden_categories).map(String));
      return `
        <div class="switch-row">
          <span><b>Enable Anti-Nuke</b><em>Protect the server from mass destructive actions.</em></span>
          <span class="switch"><input type="checkbox" data-key="an_enabled"${a.enabled ? " checked" : ""}><span class="track"></span></span>
        </div>
        <div class="grid-3">
          <label class="field"><span>Punishment</span><select data-key="an_punishment">${optionList([["timeout", "Timeout"], ["kick", "Kick"], ["ban", "Ban"]], a.punishment || "timeout")}</select></label>
          <label class="field"><span>Timeout duration (minutes)</span><input type="number" data-key="an_duration" value="${esc(String(a.duration == null ? 60 : a.duration))}" min="1" max="1440"></label>
          <label class="field"><span>Log channel</span><select data-key="an_log_channel" data-channel-select>${channelOptions(a.log_channel == null ? "" : String(a.log_channel), ["text", "news"])}</select></label>
        </div>
        <div class="grid-2 panel-gap">
          <label class="field"><span>Global whitelist users</span><textarea data-key="an_gw_users" rows="2" placeholder="User IDs separated by commas">${esc(parseIdList(a.global_whitelist).join(", "))}</textarea><em>Users who skip all Anti-Nuke checks.</em></label>
          ${rolePicker("an_gwl_roles", idOptions(state.roles).map((option) => Object.assign(option, { selected: globalRoles.has(option.value) })))}
          ${channelPicker("an_forbidden_channels", idOptions(state.channels).filter((option) => ["text", "news", "voice", "forum"].indexOf(String(channelTypeMap[option.value] || "")) !== -1).map((option) => Object.assign(option, { selected: forbiddenChannels.has(option.value) })))}
          ${channelPicker("an_forbidden_categories", idOptions(state.channels).filter((option) => String(channelTypeMap[option.value] || "") === "category").map((option) => Object.assign(option, { selected: forbiddenCategories.has(option.value) })))}
        </div>
        <h3 class="panel-sub">Events</h3>
        <div class="an-events">
          ${ANTINUKE_EVENTS.map(([key, label, fallback]) => {
            const event = asObject(cfg[key]);
            const threshold = event.custom_threshold != null ? event.custom_threshold : (event.default_threshold || fallback);
            return `<div class="an-evt"><label class="log-evt"><input type="checkbox" data-key="an_evt_${esc(key)}"${event.enabled ? " checked" : ""}><span>${esc(label)}</span></label><label class="field"><span>Threshold</span><input type="number" data-key="an_thresh_${esc(key)}" value="${esc(String(threshold))}" min="1" max="50"></label></div>`;
          }).join("")}
        </div>
        <details class="details-card">
          <summary>Anti-Nuke extra settings (JSON)</summary>
          <label class="field"><span>Advanced settings</span><textarea data-key="an_extra" data-json rows="8" spellcheck="false">${esc(JSON.stringify(extra, null, 2))}</textarea><em>Extra protection options such as channel, role and webhook limits.</em></label>
        </details>`;
    },

    counting() {
      const c = asObject(getSettings().counting);
      const emojis = asObject(c.emojis);
      const milestones = asArray(c.milestones).join(", ");
      return `
        <div class="grid-2">
          <label class="field"><span>Counting channel</span><select data-key="cnt_channel" data-channel-select>${channelOptions(c.channel == null ? "" : String(c.channel), ["text", "news"])}</select><em>Only one counting channel per server.</em></label>
          <label class="field"><span>Milestones</span><input type="text" data-key="cnt_milestones" value="${esc(milestones)}" placeholder="100, 500, 1000"><em>Numbers separated by commas.</em></label>
        </div>
        <div class="grid-3">
          <label class="field"><span>Cooldown (seconds)</span><input type="number" data-key="cnt_cooldown" value="${esc(String(c.cooldown == null ? 2 : c.cooldown))}" min="0" max="60"></label>
          <label class="field"><span>Save limit</span><input type="number" data-key="cnt_save_limit" value="${esc(String(c.save_limit == null ? 3 : c.save_limit))}" min="-1" max="100"></label>
          <label class="field"><span>Save cooldown (seconds)</span><input type="number" data-key="cnt_save_cd" value="${esc(String(c.save_cooldown == null ? 3 : c.save_cooldown))}" min="0" max="600"></label>
        </div>
        <div class="switch-stack">
          <label class="switch-row"><span><b>Allow the same user twice</b><em>Off requires another member to count next.</em></span><span class="switch"><input type="checkbox" data-key="cnt_same_user"${c.allow_same_user ? " checked" : ""}><span class="track"></span></span></label>
          <label class="switch-row"><span><b>Reset on mistake</b><em>Reset the count when a wrong number is sent.</em></span><span class="switch"><input type="checkbox" data-key="cnt_reset"${c.reset_on_fail !== false ? " checked" : ""}><span class="track"></span></span></label>
        </div>
        <h3 class="panel-sub">Reaction emojis</h3>
        <div class="grid-3">
          <label class="field"><span>Correct</span><input type="text" data-key="cnt_em_correct" value="${esc(emojis.correct || "✅")}" maxlength="64"></label>
          <label class="field"><span>Wrong</span><input type="text" data-key="cnt_em_wrong" value="${esc(emojis.wrong || "❌")}" maxlength="64"></label>
          <label class="field"><span>Milestone</span><input type="text" data-key="cnt_em_milestone" value="${esc(emojis.milestone || "🎉")}" maxlength="64"></label>
          <label class="field"><span>High score</span><input type="text" data-key="cnt_em_high" value="${esc(emojis.high_score || "🏆")}" maxlength="64"></label>
          <label class="field"><span>Save</span><input type="text" data-key="cnt_em_save" value="${esc(emojis.save || "💾")}" maxlength="64"></label>
        </div>`;
    },

    jtc() {
      const j = asObject(getSettings().jtc);
      return `
        <div class="grid-2">
          <label class="field"><span>Join-to-create trigger channel</span><select data-key="jtc_trigger" data-channel-select>${channelOptions(j.jtc_channel == null ? "" : String(j.jtc_channel), ["voice"])}</select><em>Members join this voice channel to get their own room.</em></label>
          <label class="field"><span>Control panel channel</span><select data-key="jtc_panel" data-channel-select>${channelOptions(j.control_panel_channel == null ? "" : String(j.control_panel_channel), ["text", "news"])}</select><em>Channel where the room control panel is posted.</em></label>
          <label class="field"><span>Staff role</span><select data-key="jtc_staff" data-role-select>${roleOptions(j.staff_role_id == null ? "" : String(j.staff_role_id))}</select></label>
          <label class="field"><span>Room name template</span><input type="text" data-key="jtc_template" value="${esc(j.name_template == null ? "{username}'s Channel" : String(j.name_template))}" placeholder="{username}'s Channel"></label>
          <label class="field"><span>User limit</span><input type="number" data-key="jtc_limit" value="${esc(String(j.user_limit == null ? 0 : j.user_limit))}" min="0" max="99"><em>0 means no limit.</em></label>
        </div>`;
    },

    utilities() {
      const u = asObject(getSettings().utilities);
      return `
        <details class="details-card">
          <summary>Auto-translate settings (JSON)</summary>
          <label class="field"><span>Auto-translate</span><textarea data-key="ut_auto" data-json rows="8" spellcheck="false">${esc(JSON.stringify(u.autotranslate == null ? {} : u.autotranslate, null, 2))}</textarea></label>
        </details>
        <div class="grid-2 panel-gap">
          <label class="field"><span>Forum lock log channel</span><select data-key="ut_forum_log" data-channel-select>${channelOptions(u.forum_lock_log_channel == null ? "" : String(u.forum_lock_log_channel), ["text", "news"])}</select></label>
        </div>
        <details class="details-card">
          <summary>Forum auto-lock rules (JSON)</summary>
          <label class="field"><span>Rules</span><textarea data-key="ut_forum_lock" data-json rows="8" spellcheck="false">${esc(JSON.stringify(u.forum_auto_lock == null ? {} : u.forum_auto_lock, null, 2))}</textarea></label>
        </details>`;
    },
  };

  function ticketTypeRow(name, role) {
    return `<div class="row-item"><label class="field"><span>Type name</span><input type="text" class="tk-type-name" value="${esc(name || "")}" placeholder="General"></label><label class="field"><span>Role</span><select class="tk-type-role" data-role-select>${roleOptions(role || "")}</select></label><button type="button" class="icon-btn row-remove" aria-label="Remove ticket type">×</button></div>`;
  }

  function levelRoleRow(level, role) {
    return `<div class="row-item"><label class="field"><span>Level</span><input type="number" class="lv-level" value="${esc(level == null ? "" : String(level))}" min="1" max="1000" placeholder="5"></label><label class="field"><span>Role</span><select class="lv-role" data-role-select>${roleOptions(role || "")}</select></label><button type="button" class="icon-btn row-remove" aria-label="Remove level role">×</button></div>`;
  }

  function renderPanel(force) {
    renderCustomTabs();
    if (!state.tab) return;
    const settings = getSettings();
    const def = CUSTOM_PANELS[state.tab];
    if (def && def.settings && def.settings !== state.tab) state.tab = def.settings;
    const panel = byId("panel");
    panel.innerHTML = CUSTOM_PANELS[state.tab]
      ? renderCustomPanel(state.tab)
      : `<div class="card panel-card"><div class="panel-head"><div><h2>${esc(PANEL_TITLES[state.tab] || state.tab)}</h2><p>${esc(PANEL_DESCS[state.tab] || "")}</p></div></div><div class="panel-body">${(panels[state.tab] || (() => '<p class="hint">This section is read-only in this dashboard.</p>'))()}</div></div>`;
    if (state.tab === "general") syncCategoryNames();
    if (force) flushDeferredControls();
    restoreCollapsedSections();
    if (state.tab === "welcome") refreshWelcomePreviews();
    if (state.tab === "leveling") refreshLevelPreview();
    if (state.tab === "automod" && asObject(getSettings().automod).bad_words == null) {
      const sync = window.ZenithDashboardSync;
      if (sync && typeof sync.syncFromForm === "function") {
        try { state.dirty = true; sync.syncFromForm(); } catch (err) {}
      }
    }
  }

