/* Zenith dashboard: applications, verification, anti-nuke, counting, join to create, giveaways, embed and utilities panels. */
"use strict";

  function tabApplications(settings) {
    const apps = asObject(settings.applications);
    const names = Object.keys(apps);
    const errorBox = state.appsError
      ? `<div class="form-error show" role="alert">${esc(state.appsError)}</div>`
      : "";

    const cards = names.length
      ? names
          .map((name) => {
            const app = asObject(apps[name]);
            const open = app.open === true;
            const editing = state.appEdit === name;
            const questions = asArray(app.questions).length || asArray(app.fields).length;
            const meta = [];
            if (questions) meta.push(questions + " question" + (questions === 1 ? "" : "s"));
            if (app.role_id) meta.push("Role: " + (roleName(settings, app.role_id) || app.role_id));
            if (app.log_channel) meta.push("Logs: " + (channelName(settings, app.log_channel) || app.log_channel));
            if (app.description) meta.push(app.description);
            if (editing) {
              return (
                `<div class="app-card editing">` +
                  `<div class="app-head"><strong>${esc(name)}</strong>${pill(open, "Open", "Closed")}</div>` +
                  `<textarea id="app-edit-json" class="json-area" rows="10" aria-label="Application form JSON">${esc(JSON.stringify(app, null, 2))}</textarea>` +
                  `<div class="card-actions">` +
                    `<button type="button" class="btn btn-primary btn-sm" data-action="app-save" data-name="${esc(name)}">${icon("check")} Save form</button>` +
                    `<button type="button" class="btn btn-ghost btn-sm" data-action="app-cancel">Cancel</button>` +
                  `</div>` +
                `</div>`
              );
            }
            return (
              `<div class="app-card">` +
                `<div class="app-head"><strong>${esc(name)}</strong>${pill(open, "Open", "Closed")}</div>` +
                (meta.length ? `<p class="app-meta">${esc(meta.join(" · "))}</p>` : '<p class="app-meta">No details set.</p>') +
                `<div class="card-actions">` +
                  `<button type="button" class="btn btn-ghost btn-sm" data-action="app-toggle" data-name="${esc(name)}" data-open="${open ? "false" : "true"}">${open ? "Close form" : "Open form"}</button>` +
                  `<button type="button" class="btn btn-ghost btn-sm" data-action="app-edit" data-name="${esc(name)}">${icon("code")} Edit JSON</button>` +
                  `<button type="button" class="btn btn-danger btn-sm" data-action="app-delete" data-name="${esc(name)}">${icon("x")} Delete</button>` +
                `</div>` +
              `</div>`
            );
          })
          .join("")
      : '<p class="dash-empty">No application forms yet. Create one below, or use <code>/apply</code> in Discord.</p>';

    return (
      `<div class="panel-card"><h3>${icon("clipboard")} Application forms</h3>` +
        '<p class="pc-sub">Open, close, edit or delete forms. Changes here go straight to the bot and apply to the next application.</p>' +
        errorBox +
        `<div class="app-list">${cards}</div>` +
      "</div>" +
      `<div class="panel-card"><h3>${icon("plus")} New application form</h3>` +
        '<p class="pc-sub">Give the form a name and a JSON body. The quickest way is to start from the template and add questions under <code>questions</code>.</p>' +
        '<div class="form-grid">' +
          textField("app_new_name", "Form name", "", { placeholder: "Staff application", maxlength: 80 }) +
          textField("app_new_json", "Form JSON", APP_TEMPLATE, { span: true, textarea: true, rows: 7, mono: true, hint: "Keep valid JSON. The form name comes from the field on the left." }) +
        "</div>" +
        '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon("plus") + " Create form</button></div>" +
      "</div>"
    );
  }

  function tabVerification(settings) {
    return (
      `<div class="panel-card"><h3>${icon("check-circle")} Verification</h3>` +
        '<p class="pc-sub">Members pick the verification role to unlock the server. Put the verification channel in its own category so only verified members can see the rest.</p>' +
        '<div class="form-grid">' +
          roleSelect("vf_role", "Verification role", settings.verification_role_id, settings, { hint: "The role given when a member verifies." }) +
          channelSelect("vf_log", "Verification log channel", settings.verification_log_channel, settings, "Where verification joins and leaves are logged.") +
          textField("vf_category", "Verification category", settings.verification_category || "", { placeholder: "Verification", hint: "Name of the category that holds the verify channel. Leave empty to keep the current one." }) +
        "</div></div>" +
      saveActions("Save verification settings")
    );
  }

  function tabAntinuke(settings) {
    const anti = asObject(settings.antinuke);
    const events = asObject(anti.event_config);
    const gwl = asArray(anti.global_whitelist);
    const eventRows = ANTINUKE_EVENTS.map(([key, label, fallback]) => {
      const conf = asObject(events[key]);
      const on = conf.enabled === undefined ? true : !!conf.enabled;
      const threshold = conf.custom_threshold != null ? conf.custom_threshold : (conf.default_threshold != null ? conf.default_threshold : fallback);
      return (
        `<div class="mod-row an-row">` +
          `<label class="an-event"><input type="checkbox" id="an_evt_${key}"${on ? " checked" : ""}><span>${esc(label)}</span></label>` +
          `<input id="an_thresh_${key}" type="number" min="1" max="50" value="${esc(threshold)}" aria-label="${esc(label)} threshold">` +
        `</div>`
      );
    }).join("");

    const locked = settings.antinuke_manage === false;
    const body = (
      `<div class="panel-card"><h3>${icon("shield-off")} Anti-Nuke protection</h3>` +
        '<p class="pc-sub">Anti-Nuke watches for mass destructive actions and punishes the member who does them. Keep your owner and trusted bots in the whitelist.</p>' +
        '<div class="switch-list">' +
          switchRow("an_enabled", "Enable Anti-Nuke", "Watch server events and act when a threshold is crossed.", !!anti.enabled) +
        "</div>" +
        '<div class="form-grid" style="margin-top:16px">' +
          channelSelect("an_log_channel", "Anti-Nuke log channel", anti.log_channel, settings, "Where Anti-Nuke alerts and actions are logged.") +
          fieldWrap("an_punishment", "Default punishment", plainSelect("an_punishment", anti.punishment || "timeout", ANTINUKE_PUNISH), "Action taken on the member who crosses a threshold.") +
          textField("an_duration", "Timeout length (minutes)", anti.duration == null ? 60 : anti.duration, { type: "number", min: 1, max: 1440, hint: "Used when the punishment is Timeout." }) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("sliders")} Event thresholds</h3>` +
        '<p class="pc-sub">Each event has a switch and a threshold. When a member does the event more times than the threshold in a short window, Anti-Nuke acts.</p>' +
        '<div class="mod-head an-head"><span>Event</span><span>Limit</span></div>' +
        `<div class="mod-table">${eventRows}</div>` +
      "</div>" +
      `<div class="panel-card"><h3>${icon("users")} Global whitelist</h3>` +
        '<p class="pc-sub">Members and bots in this list are never punished by Anti-Nuke.</p>' +
        '<div class="form-grid">' +
          textField("an_gw_users", "Whitelisted user IDs", gwl.join(", "), { span: true, textarea: true, rows: 3, hint: "Separate IDs with commas or new lines." }) +
          `<div class="field span-2"><label>Whitelisted roles</label>${roleChecks("an_gwl_roles", settings, asArray(anti.global_whitelist_roles))}</div>` +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("lock")} Forbidden areas</h3>` +
        '<p class="pc-sub">Anti-Nuke treats destructive changes in these channels and categories as suspicious.</p>' +
        '<div class="form-grid">' +
          `<div class="field span-2"><label>Forbidden channels</label>${channelChecks("an_forbidden_channels", settings, asArray(anti.forbidden_channels))}</div>` +
          `<div class="field span-2"><label>Forbidden categories</label>${checkGrid("an_forbidden_categories", (settings.categories || []).map((cat) => ({ id: cat.id, name: cat.name })), asArray(anti.forbidden_categories), { tall: true, empty: "The bot did not send a category list. Use the JSON field below." })}</div>` +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("code")} Advanced Anti-Nuke settings</h3>` +
        '<p class="pc-sub">Per-user and per-role whitelists, honeypot data and any other stored fields as JSON.</p>' +
        textField("an_extra", "Extra Anti-Nuke settings (JSON)", extraJson(anti, ANTINUKE_KNOWN), { span: true, textarea: true, rows: 7, mono: true }) +
      "</div>" +
      (locked ? "" : saveActions("Save Anti-Nuke settings"))
    );
    if (!locked) return body;
    return (
      `<div class="panel-card"><h3>${icon("lock")} Owner only</h3>` +
        '<p class="pc-sub">Only the server owner, a designated Extra Owner or the bot owner can change Anti-Nuke, including who is whitelisted. You can look at the settings here, but they are read-only for you.</p></div>' +
      `<fieldset disabled style="border:0;margin:0;padding:0;min-width:0">${body}</fieldset>`
    );
  }

  function tabCounting(settings) {
    const counting = asObject(settings.counting);
    const emojis = asObject(counting.emojis);
    const milestones = asArray(counting.milestones);
    const saveLimit = counting.save_limit == null ? 3 : counting.save_limit;

    return (
      '<div class="tile-grid">' +
        `<div class="tile"><div class="tile-label">Current count</div><div class="tile-value cyan">${esc(formatNumber(counting.count || 0))}</div><div class="tile-sub">Next number: ${esc(formatNumber((Number(counting.count) || 0) + 1))}</div></div>` +
        `<div class="tile"><div class="tile-label">High score</div><div class="tile-value">${esc(formatNumber(counting.high_score || 0))}</div><div class="tile-sub">Best run so far</div></div>` +
        `<div class="tile"><div class="tile-label">Checkpoint</div><div class="tile-value">${esc(formatNumber(counting.checkpoint || 0))}</div><div class="tile-sub">Count resumes here after a fail</div></div>` +
        `<div class="tile"><div class="tile-label">Channel</div><div class="tile-value">${esc(channelName(settings, counting.channel) || "Off")}</div><div class="tile-sub">Counting channel</div></div>` +
      "</div>" +
      `<div class="panel-card"><h3>${icon("layers")} Counting channel</h3>` +
        '<p class="pc-sub">Members count up in order, one number per message. Use <code>/counting</code> in Discord to set checkpoints and view stats.</p>' +
        '<div class="form-grid">' +
          channelSelect("cnt_channel", "Counting channel", counting.channel, settings, "Messages in this channel must be the next number, or the bot removes them.") +
        "</div>" +
        '<div class="switch-list" style="margin-top:14px">' +
          switchRow("cnt_same_user", "Allow the same member twice in a row", "Let one member send two numbers in a row.", !!counting.allow_same_user) +
          switchRow("cnt_reset", "Reset on a wrong number", "Send the count back to the checkpoint, or to zero, when a member fails.", counting.reset_on_fail !== false) +
        "</div>" +
        '<div class="form-grid" style="margin-top:16px">' +
          textField("cnt_cooldown", "Count cooldown (seconds)", counting.cooldown == null ? 2 : counting.cooldown, { type: "number", min: 0, max: 60, hint: "Minimum time between counts from the same member." }) +
          textField("cnt_save_limit", "Saves per member", saveLimit, { type: "number", min: -1, max: 100, hint: "Use -1 for unlimited saves." }) +
          textField("cnt_save_cd", "Save cooldown (seconds)", counting.save_cooldown == null ? 3 : counting.save_cooldown, { type: "number", min: 0, max: 600, hint: "Wait time between saves from the same member." }) +
          textField("cnt_milestones", "Milestones", milestones.join(", "), { hint: "Comma separated numbers that get a celebration message." }) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("sparkle")} Emojis</h3>` +
        '<p class="pc-sub">Reactions the bot adds. Custom emojis work too, for example <code>&lt;:confirm:123456789&gt;</code>.</p>' +
        '<div class="form-grid">' +
          textField("cnt_em_correct", "Correct number", emojis.correct || "") +
          textField("cnt_em_wrong", "Wrong number", emojis.wrong || "") +
          textField("cnt_em_milestone", "Milestone", emojis.milestone || "") +
          textField("cnt_em_high", "New high score", emojis.high_score || "") +
          textField("cnt_em_save", "Save used", emojis.save || "") +
        "</div></div>" +
      saveActions("Save counting settings")
    );
  }

  function tabJtc(settings) {
    const jtc = asObject(settings.jtc);
    const voiceChannels = asArray(settings.voice_channels);
    const triggerField = voiceChannels.length
      ? selectField(
          "jtc_trigger",
          "Trigger voice channel",
          jtc.jtc_channel,
          voiceChannels.map((channel) => ({ id: channel.id, name: channel.name })),
          { hint: "Members join this voice channel to get their own channel." }
        )
      : textField("jtc_trigger", "Trigger voice channel ID", jtc.jtc_channel || "", {
          placeholder: "123456789012345678",
          hint: "The bot did not send a voice channel list. Paste the trigger channel ID. Use /jtc setup in Discord to post the control panel.",
        });
    const active = Object.keys(asObject(jtc.channels)).length;

    return (
      `<div class="panel-card"><h3>${icon("users")} Join to Create</h3>` +
        '<p class="pc-sub">Members join a trigger voice channel and the bot creates a private channel for them. Owners can rename, lock and limit their channel from the control panel.</p>' +
        '<div class="form-grid">' +
          triggerField +
          channelSelect("jtc_panel", "Control panel channel", jtc.control_panel_channel, settings, "Where the persistent Join to Create panel is posted.") +
          roleSelect("jtc_staff", "Staff role", jtc.staff_role_id, settings, { hint: "This role gets full permissions on every Join to Create channel." }) +
          textField("jtc_template", "Channel name template", jtc.name_template || "{username}'s Channel", { hint: "Use {username} for the member's display name." }) +
          textField("jtc_limit", "Default user limit", jtc.user_limit == null ? 0 : jtc.user_limit, { type: "number", min: 0, max: 99, hint: "0 means unlimited. Members can change their own limit from the panel." }) +
        "</div>" +
        `<p class="pc-sub" style="margin-top:14px">Active temporary channels: <strong>${esc(active)}</strong>. Use <code>/jtc panel</code> in Discord to repost the control panel after changing the channel.</p>` +
      "</div>" +
      saveActions("Save Join to Create settings")
    );
  }

  function gwyBonusRowHtml(settings, roleId, bonus) {
    return (
      `<div class="row-item gwy-bonus-row">` +
        `<select class="gwy-bonus-role" aria-label="Bonus role">${roleOptions(settings, roleId, "Choose role")}</select>` +
        `<input class="gwy-bonus-count" type="number" min="1" max="50" value="${esc(bonus || 2)}" aria-label="Bonus entries">` +
        `<button type="button" class="icon-btn" data-action="remove-row" aria-label="Remove bonus role">${icon("x")}</button>` +
      `</div>`
    );
  }

  function giveawayCardsHtml(settings) {
    const entry = state.giveaways[state.current];
    if (!entry || entry.loading) return '<p class="pc-sub">Loading giveaways from the bot…</p>';
    if (entry.error) {
      return (
        `<div class="form-error show" role="alert">${esc(entry.error)}</div>` +
        `<button type="button" class="btn btn-ghost btn-sm" data-action="gwy-refresh">${icon("refresh")} Try again</button>`
      );
    }
    const items = entry.items || [];
    if (!items.length) return '<p class="dash-empty">No giveaways on this server yet. Start the first one below.</p>';
    const sorted = items.slice().sort((a, b) => Number(!!a.ended) - Number(!!b.ended) || String(a.ends_at || "").localeCompare(String(b.ends_at || "")));
    return (
      '<div class="gwy-list">' +
      sorted
        .map((gw) => {
          const ended = !!gw.ended;
          const entries = asArray(gw.entries).length;
          const winners = asArray(gw.winner_ids);
          const id = gw.custom_id || "";
          const channel = channelName(settings, gw.channel_id);
          const when = gw.ends_at ? formatWhen(gw.ends_at, ended) : "";
          return (
            `<div class="gwy-card${ended ? " ended" : ""}">` +
              `<div class="gwy-head"><strong>${esc(gw.prize || "Giveaway")}</strong>${pill(!ended, "Active", "Ended")}</div>` +
              `<p class="gwy-meta">ID ${esc(id || "unknown")} · ${esc(channel || "Deleted channel")} · ${esc(entries + " entr" + (entries === 1 ? "y" : "ies"))} · ${esc(formatNumber(gw.winners || 1))} winner${Number(gw.winners) === 1 ? "" : "s"}${when ? " · " + esc(when) : ""}</p>` +
              (ended && winners.length
                ? `<p class="gwy-winners">Winner${winners.length === 1 ? "" : "s"}: ${winners.map((wid) => `<@${esc(wid)}>`).join(", ")}</p>`
                : "") +
              (gw.custom_text ? `<p class="gwy-text">${esc(gw.custom_text)}</p>` : "") +
              `<div class="card-actions">` +
                `<button type="button" class="btn btn-ghost btn-sm" data-action="gwy-end" data-id="${esc(id)}"${ended || !id ? " disabled" : ""}>${icon("check")} End now</button>` +
                `<button type="button" class="btn btn-ghost btn-sm" data-action="gwy-reroll" data-id="${esc(id)}"${!ended || !id ? " disabled" : ""}>${icon("refresh")} Reroll winners</button>` +
              `</div>` +
            `</div>`
          );
        })
        .join("") +
      "</div>"
    );
  }

  function formatWhen(iso, ended) {
    const date = new Date(iso);
    if (isNaN(date.getTime())) return "";
    if (ended) return "ended " + date.toLocaleString();
    const diff = date.getTime() - Date.now();
    if (diff <= 0) return "ending now";
    const minutes = Math.floor(diff / 60000);
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    const mins = minutes % 60;
    const parts = [];
    if (days) parts.push(days + "d");
    if (hours) parts.push(hours + "h");
    if (mins || !parts.length) parts.push(mins + "m");
    return "ends in " + parts.join(" ");
  }

  function tabGiveaways(settings) {
    return (
      `<div class="panel-card"><h3>${icon("gift")} Active and past giveaways</h3>` +
        `<p class="pc-sub">Giveaways run on the bot, so they keep working when this page is closed. Free servers can run 2 at once. <span class="premium-inline">${icon("crown", "premium-crown")}Premium servers can run up to 5.</span></p>` +
        `<div id="gwyList">${giveawayCardsHtml(settings)}</div>` +
      "</div>" +
      `<div class="panel-card"><h3>${icon("plus")} Start a giveaway</h3>` +
        '<p class="pc-sub">The bot posts the giveaway embed with Enter and Entries buttons in the channel you pick.</p>' +
        '<div class="form-grid">' +
          textField("gwy_prize", "Prize", "", { span: true, maxlength: 200, placeholder: "Nitro Classic" }) +
          channelSelect("gwy_channel", "Channel", "", settings, "Where the giveaway is posted.", "Choose channel") +
          textField("gwy_winners", "Winners", 1, { type: "number", min: 1, max: 20, hint: "Between 1 and 20." }) +
          fieldWrap("gwy_duration", "Duration", `<div class="inline-fields"><input id="gwy_duration" type="number" min="1" max="100000" value="1"><select id="gwy_unit" aria-label="Duration unit"><option value="minutes">Minutes</option><option value="hours" selected>Hours</option><option value="days">Days</option></select></div>`, "How long the giveaway stays open. Use /gwy end to finish early.") +
          textField("gwy_text", "Custom text", "", { span: true, textarea: true, rows: 2, hint: "Extra description shown in the giveaway embed. Optional." }) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("sliders")} Entry requirements</h3>` +
        '<p class="pc-sub">All fields are optional. Leave them at zero or empty to let every member enter.</p>' +
        '<div class="form-grid">' +
          textField("gwy_min_messages", "Minimum total messages", 0, { type: "number", min: 0, max: 1000000 }) +
          textField("gwy_min_weekly", "Minimum weekly messages", 0, { type: "number", min: 0, max: 1000000 }) +
          textField("gwy_min_daily", "Minimum daily messages", 0, { type: "number", min: 0, max: 100000 }) +
        "</div>" +
        '<div class="form-grid" style="margin-top:14px">' +
          `<div class="field span-2"><label>Required roles</label>${roleChecks("gwy_required_roles", settings, [])}</div>` +
          `<div class="field span-2"><label>Bypass roles</label>${roleChecks("gwy_bypass_roles", settings, [])}<span class="field-hint">Members with these roles skip every requirement above. They still need a required role if one is listed.</span></div>` +
        "</div>" +
        '<label class="row-label">Bonus entries by role</label>' +
        `<div class="row-list" id="gwyBonusRows">${gwyBonusRowHtml(settings, "", 2)}</div>` +
        `<button type="button" class="btn btn-ghost btn-sm" data-action="add-gwy-bonus">${icon("plus")} Add bonus role</button>` +
      "</div>" +
      '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon("gift") + " Start giveaway</button></div>"
    );
  }

  function embFieldRowHtml(field) {
    const f = asObject(field);
    return (
      `<div class="row-item emb-field-row">` +
        `<input class="emb-f-name" type="text" maxlength="256" value="${esc(f.name || "")}" placeholder="Field name" aria-label="Field name">` +
        `<textarea class="emb-f-value" rows="2" maxlength="1024" placeholder="Field value" aria-label="Field value">${esc(f.value || "")}</textarea>` +
        `<label class="mini-check"><input type="checkbox" class="emb-f-inline"${f.inline ? " checked" : ""}><span>Inline</span></label>` +
        `<button type="button" class="icon-btn" data-action="remove-row" aria-label="Remove field">${icon("x")}</button>` +
      `</div>`
    );
  }

  function tabEmbed(settings) {
    return (
      `<div class="panel-card"><h3>${icon("wand")} Embed builder</h3>` +
        '<p class="pc-sub">Design the message on the left and watch the preview on the right. The bot posts it as a real Discord embed, with the bot as the author. Use Discord markdown in text fields: <code>**bold**</code>, <code>*italic*</code>, <code>__underline__</code>, <code>~~strike~~</code> and <code>`code`</code>.</p>' +
        '<div class="split-layout embed-layout">' +
          "<div>" +
            `<div class="form-grid">` +
              channelSelect("emb_channel", "Send to channel", "", settings, "The bot needs View Channel and Send Messages here.", "Choose channel") +
              textField("emb_content", "Message outside the embed", "", { span: true, textarea: true, rows: 2, placeholder: "Optional text sent above the embed. Supports pings.", hint: "Leave empty to send only the embed." }) +
              textField("emb_title", "Title", "", { span: true, maxlength: 256, placeholder: "Server update" }) +
              textField("emb_url", "Title URL", "", { placeholder: "https://example.com", hint: "Optional link when a member clicks the title." }) +
              textField("emb_color", "Color", "#60c2fa", { placeholder: "#60c2fa", hint: "Six digit hex color, for example #60c2fa." }) +
              textField("emb_desc", "Description", "", { span: true, textarea: true, rows: 4, placeholder: "Write your announcement here." }) +
              textField("emb_author", "Author name", "", { placeholder: "Optional" }) +
              textField("emb_author_icon", "Author icon URL", "", { placeholder: "https://example.com/icon.png" }) +
              textField("emb_footer", "Footer text", "", { placeholder: "Optional" }) +
              textField("emb_footer_icon", "Footer icon URL", "", { placeholder: "https://example.com/icon.png" }) +
              textField("emb_image", "Large image URL", "", { placeholder: "https://example.com/image.png" }) +
              textField("emb_thumbnail", "Thumbnail URL", "", { placeholder: "https://example.com/thumb.png" }) +
              `<div class="field span-2"><label class="mini-check"><input type="checkbox" id="emb_timestamp"><span>Add the current time to the footer</span></label></div>` +
            "</div>" +
            '<label class="row-label">Fields</label>' +
            `<div class="row-list" id="embFields">${embFieldRowHtml({})}</div>` +
            `<button type="button" class="btn btn-ghost btn-sm" data-action="emb-add-field">${icon("plus")} Add field</button>` +
            '<p class="field-hint">Up to 25 fields. Inline fields sit side by side when there is room.</p>' +
          "</div>" +
          `<div class="preview-col"><span class="preview-label">Live preview</span><div class="dc-preview" id="embPreview"></div>` +
            '<span class="field-hint">Preview only. The bot sends the real embed to Discord.</span></div>' +
        "</div></div>" +
      '<div class="form-actions"><button type="submit" class="btn btn-primary">' + icon("send") + " Send embed</button></div>"
    );
  }

  function tabUtilities(settings) {
    return (
      `<div class="panel-card"><h3>${icon("globe")} Auto-translate</h3>` +
        '<p class="pc-sub">Auto-translate settings as JSON. Each channel or language entry is stored by channel ID. Keep this as <code>{}</code> to turn auto-translate off.</p>' +
        textField("ut_auto", "Auto-translate settings (JSON)", JSON.stringify(asObject(settings.autotranslate), null, 2), { span: true, textarea: true, rows: 8, mono: true }) +
      "</div>" +
      `<div class="panel-card"><h3>${icon("lock")} Forum auto-lock</h3>` +
        '<p class="pc-sub">Forum posts with no new activity are locked after a set time. Set the log channel and the per-forum rules as JSON.</p>' +
        '<div class="form-grid">' +
          channelSelect("ut_forum_log", "Forum lock log channel", settings.forum_lock_log_channel, settings, "Where forum auto-lock events are logged.") +
        "</div>" +
        '<div class="form-grid" style="margin-top:14px">' +
          textField("ut_forum_lock", "Forum auto-lock rules (JSON)", JSON.stringify(asObject(settings.forum_auto_lock), null, 2), { span: true, textarea: true, rows: 8, mono: true, hint: "One entry per forum channel ID with the hours before lock." }) +
        "</div></div>" +
      saveActions("Save utility settings")
    );
  }

