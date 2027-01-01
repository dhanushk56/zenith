/* Zenith dashboard: extra modules (moderation, reports, reaction roles, invite tracking,
   notifications, economy, rules, extra owners, premium, no-prefix, mass roles). */
"use strict";

  const NOTIFY_LABELS = { youtube: "YouTube", twitch: "Twitch", kick: "Kick" };
  const NOTIFY_TYPES = {
    youtube: [["video", "Video"], ["short", "Short"], ["live", "Live"]],
    twitch: [["live", "Live"], ["offline", "Offline"]],
    kick: [["live", "Live"], ["offline", "Offline"]],
  };
  const NOTIFY_TYPE_LABELS = {
    video: "Video", short: "Short", live: "Live stream", offline: "Stream ended",
  };

  function moreTable(headers, rows, emptyText) {
    if (!rows.length) return `<p class="dash-empty">${esc(emptyText || "No data yet.")}</p>`;
    return (
      '<div class="table-wrap"><table class="data-table"><thead><tr>' +
      headers.map((label) => `<th>${esc(label)}</th>`).join("") +
      "</tr></thead><tbody>" +
      rows.map((cells) => "<tr>" + cells.map((cell) => `<td>${cell}</td>`).join("") + "</tr>").join("") +
      "</tbody></table></div>"
    );
  }

  function moreExpiry(value) {
    if (value == null || value === "") return "Permanent";
    const date = new Date(typeof value === "number" ? value * 1000 : value);
    return isNaN(date.getTime()) ? String(value) : date.toLocaleString();
  }

  function moreDuration(seconds) {
    const value = Math.max(0, Number(seconds) || 0);
    if (value >= 86400) return Math.floor(value / 86400) + "d";
    if (value >= 3600) return Math.floor(value / 3600) + "h";
    if (value >= 60) return Math.floor(value / 60) + "m";
    return value + "s";
  }

  /* ------------------------------------------------------------- moderation */
  function tabModeration(settings) {
    const moderation = asObject(settings.moderation);
    const jailed = asArray(moderation.jailed);
    const jailRows = jailed.length
      ? jailed.map((entry) => {
          const name = entry.name || "Member " + entry.id;
          const duration = entry.auto_unjail_at
            ? moreDuration(Math.max(0, Number(entry.auto_unjail_at) - Math.floor(Date.now() / 1000))) + " left"
            : "Permanent";
          return (
            '<div class="switch-row"><div>' +
              `<strong>${esc(name)}</strong><small>User ID ${esc(entry.id)} · ${esc(duration)}</small>` +
            "</div></div>"
          );
        }).join("")
      : '<p class="dash-empty">No members are currently jailed.</p>';
    return (
      `<div class="panel-card"><h3>${icon("gavel")} Moderation</h3>` +
        '<p class="pc-sub">Warns, timeouts, kicks, bans and jail run from Discord. Choose where moderation actions are logged and which role marks a jailed member.</p>' +
        '<div class="form-grid">' +
          channelSelect("md_log", "Moderation log channel", settings.mod_log_channel, settings, "Moderation actions and jails are logged here.") +
          roleSelect("md_jail_role", "Jail role", moderation.role_id, settings, { hint: "Members jailed in Discord get this role." }) +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("lock")} Jail</h3>` +
        `<p class="pc-sub">Currently jailed members: <strong>${esc(formatNumber(jailed.length))}</strong>. Use <code>/mod jail</code> and <code>/mod unjail</code> in Discord to change member jail state.</p>` +
        '<div class="switch-list">' + jailRows + "</div>" +
        '<div class="form-grid" style="margin-top:14px">' +
          channelSelect("md_jail_channel", "Jail lock channel", moderation.lock_channel, settings, "The only channel jailed members can view after lockdown.") +
        "</div>" +
        '<div class="card-actions">' +
          `<button type="button" class="btn btn-primary btn-sm" data-action="jail-lock">${icon("lock")} Start jail lockdown</button>` +
        "</div>" +
        '<div id="jailLockProgress" class="progress-card" hidden></div>' +
      "</div>" +
      saveActions("Save moderation settings")
    );
  }

  builders.moderation = function () {
    return {
      mod_log_channel: nullableValue(valueOf("md_log")),
      moderation: {
        role_id: nullableValue(valueOf("md_jail_role")),
        lock_channel: nullableValue(valueOf("md_jail_channel")),
      },
    };
  };

  /* ---------------------------------------------------------------- reports */
  function tabReports(settings) {
    return (
      `<div class="panel-card"><h3>${icon("alert")} Reports, suggestions and bugs</h3>` +
        '<p class="pc-sub">Members send these from Discord with <code>/rp report</code>, <code>/rp suggest</code> and <code>/rp bug</code>. Staff review and close them in the channels you pick.</p>' +
        '<div class="form-grid">' +
          channelSelect("rp_report", "Report channel", settings.report_channel, settings, "Member reports are posted here.") +
          channelSelect("rp_suggestion", "Suggestion channel", settings.suggestion_channel, settings, "Member suggestions are posted here.") +
          channelSelect("rp_bug", "Bug report channel", settings.bug_report_channel, settings, "Bug reports are posted here.") +
        "</div></div>" +
      saveActions("Save report channels")
    );
  }

  builders.reports = function () {
    return {
      report_channel: nullableValue(valueOf("rp_report")),
      suggestion_channel: nullableValue(valueOf("rp_suggestion")),
      bug_report_channel: nullableValue(valueOf("rp_bug")),
    };
  };

  /* ---------------------------------------------------------- reaction roles */
  function rrRoleRows(settings, panel) {
    const roles = asArray(panel.roles);
    if (!roles.length) return '<p class="dash-empty">No roles added to this panel yet.</p>';
    return roles
      .map((entry) => {
        const role = roleName(settings, entry.role_id) || "Deleted role (" + entry.role_id + ")";
        const title = panel.kind === "button" ? (entry.label || role) : (entry.emoji || role);
        const extra = panel.kind === "button" && entry.emoji ? entry.emoji + " " : "";
        return (
          '<div class="switch-row"><div>' +
            `<strong>${esc(extra + title)}</strong><small>${esc(role)}</small>` +
          '</div><div class="row-end">' +
            `<button type="button" class="btn btn-ghost btn-sm" data-action="rr-remove-role" data-msg="${esc(panel.message_id)}" data-key="${esc(entry.key)}">${icon("x")} Remove</button>` +
          "</div></div>"
        );
      })
      .join("");
  }

  function rrAddRoleFields(settings, panel) {
    const suffix = panel.message_id;
    const button = panel.kind === "button";
    return (
      '<div class="form-grid" style="margin-top:14px">' +
        roleSelect("rr_role_" + suffix, "Role", "", settings, { hint: "Role given to members who use this option." }) +
        (button
          ? textField("rr_label_" + suffix, "Button label", "", { maxlength: 80, placeholder: "Optional label. Defaults to the role name.", premium: true }) +
            textField("rr_emoji_" + suffix, "Button emoji", "", { placeholder: "Optional emoji", premium: true }) +
            fieldWrap("rr_style_" + suffix, "Button style", plainSelect("rr_style_" + suffix, "secondary", [["primary", "Primary"], ["secondary", "Secondary"], ["success", "Success"], ["danger", "Danger"]]), "Color of the button.", { premium: true })
          : textField("rr_emoji_" + suffix, "Emoji", "", { placeholder: "😀 or <:name:id>", hint: "Members react with this emoji to get the role." })) +
        `<div class="field"><label>&nbsp;</label><button type="button" class="btn btn-primary btn-sm" data-action="rr-add-role" data-msg="${esc(suffix)}">${icon("plus")} Add role</button></div>` +
      "</div>"
    );
  }

  function rrPanelCard(settings, panel) {
    const data = asObject(panel);
    const channel = channelName(settings, data.channel_id) || "Deleted channel (" + (data.channel_id || "?") + ")";
    const kindLabel = data.kind === "button"
      ? `<span class="premium-inline">${icon("crown", "premium-crown")}Button panel</span>`
      : "Reaction panel";
    return (
      `<div class="panel-card"><h3>${icon("tag")} ${esc(data.title || "Role panel")}</h3>` +
        `<p class="pc-sub">${kindLabel} in ${esc(channel)} · Message ID <code>${esc(data.message_id)}</code>${data.exclusive ? " · exclusive" : ""}</p>` +
        (data.description ? `<p class="pc-sub">${esc(data.description)}</p>` : "") +
        `<div class="switch-list">${rrRoleRows(settings, data)}</div>` +
        `<div class="card-actions"><button type="button" class="btn btn-danger btn-sm" data-action="rr-delete" data-msg="${esc(data.message_id)}">${icon("x")} Delete panel data</button></div>` +
        rrAddRoleFields(settings, data) +
      "</div>"
    );
  }

  function tabReactionRoles(settings) {
    const panels = asObject(settings.reaction_roles);
    const ids = Object.keys(panels);
    const cards = ids.map((id) => rrPanelCard(settings, panels[id])).join("");
    return (
      `<div class="panel-card"><h3>${icon("tag")} Role panels</h3>` +
        `<p class="pc-sub">Reaction panels work on every server. <span class="premium-inline">${icon("crown", "premium-crown")}Button panels need Premium.</span> Members pick their own roles from the panel message.</p>` +
      "</div>" +
      (ids.length ? cards : `<div class="panel-card"><p class="dash-empty">No role panels yet. Create one below, or use <code>/rr panel</code> in Discord.</p></div>`) +
      `<div class="panel-card"><h3>${icon("plus")} New role panel</h3>` +
        `<p class="pc-sub">The bot posts the panel message in the channel you pick. Add roles to it from the cards above. <span class="premium-inline">${icon("crown", "premium-crown")}Button role panels are Premium.</span></p>` +
        '<div class="form-grid">' +
          channelSelect("rr_new_channel", "Channel", "", settings, "Where the panel message is posted.", "Choose channel") +
          fieldWrap("rr_new_kind", "Panel type", plainSelect("rr_new_kind", "reaction", [["reaction", "Reaction roles"], ["button", "Button roles (Premium)"]]), "How members pick a role.") +
          textField("rr_new_title", "Embed title", "", { maxlength: 256, placeholder: "React to get roles!" }) +
          textField("rr_new_desc", "Embed description", "", { span: true, textarea: true, rows: 2, placeholder: "React to the emojis below to get a role." }) +
          switchRow("rr_new_exclusive", "Exclusive panel", "Members can hold only one role from this panel at a time.", false) +
        "</div>" +
        `<div class="form-actions"><button type="button" class="btn btn-primary" data-action="rr-create">${icon("plus")} Create panel</button></div>` +
      "</div>"
    );
  }

  /* ---------------------------------------------------------- invite tracking */
  function tabInviteTracking(settings) {
    const invites = asObject(settings.invites);
    const inviterRows = asArray(invites.inviters).map((entry) => [
      esc(entry.name || "Unknown member"),
      esc(formatNumber(entry.total || 0)),
      esc(formatNumber(entry.real || 0)),
      esc(formatNumber(entry.left || 0)),
      esc(formatNumber(entry.fake || 0)),
    ]);
    const messageRows = asArray(invites.message_stats).map((entry) => [
      esc(entry.name || "Unknown member"),
      esc(formatNumber(entry.total || 0)),
      esc(formatNumber(entry.week || 0)),
      esc(formatNumber(entry.today || 0)),
    ]);
    return (
      `<div class="panel-card"><h3>${icon("users")} Invite tracking</h3>` +
        '<p class="pc-sub">Zenith tracks who invited each member, who left, and how many messages members send. Members check their own stats with <code>/invites</code> and <code>/messages</code>.</p>' +
        '<div class="form-grid">' +
          channelSelect("iv_log", "Invite log channel", settings.invite_log_channel, settings, "Joins, leaves and invite updates are logged here.") +
        "</div></div>" +
      `<div class="panel-card"><h3>${icon("chart")} Top inviters</h3>` +
        `<p class="pc-sub">Tracked members: <strong>${esc(formatNumber(invites.tracked_members || 0))}</strong></p>` +
        moreTable(["Member", "Total", "Real", "Left", "Fake"], inviterRows, "No invite data yet.") +
      "</div>" +
      `<div class="panel-card"><h3>${icon("message")} Most active members</h3>` +
        moreTable(["Member", "Total", "This week", "Today"], messageRows, "No message stats yet.") +
      "</div>" +
      saveActions("Save invite tracking settings")
    );
  }

  builders["invite-tracking"] = function () {
    return { invite_log_channel: nullableValue(valueOf("iv_log")) };
  };

  /* ----------------------------------------------------------- notifications */
  function notificationCard(settings, platform, sub) {
    const types = asArray(sub.types);
    const rows = types.length
      ? types
          .map((entry) => {
            const channels = asArray(entry.channels)
              .map((cid) => channelName(settings, cid) || "Deleted channel (" + cid + ")")
              .join(", ");
            const extras = [];
            if (entry.message) extras.push("custom message");
            if (asArray(entry.filters).length) extras.push(asArray(entry.filters).length + " filter(s)");
            return (
              '<div class="switch-row"><div>' +
                `<strong>${esc(NOTIFY_TYPE_LABELS[entry.type] || entry.type)}</strong>` +
                `<small>${esc(channels || "No channels set")}${extras.length ? " · " + esc(extras.join(" · ")) : ""}</small>` +
              '</div><div class="row-end">' +
                `<button type="button" class="btn btn-ghost btn-sm" data-action="nt-remove-type" data-platform="${esc(platform)}" data-account="${esc(sub.account_id)}" data-type="${esc(entry.type)}">${icon("x")} Remove</button>` +
              "</div></div>"
            );
          })
          .join("")
      : '<p class="dash-empty">This account has no notification types.</p>';
    return (
      `<div class="panel-card"><h3>${icon("bell")} ${esc(sub.name || sub.account_id)} ${pill(true, NOTIFY_LABELS[platform] || platform, "")}</h3>` +
        `<div class="switch-list">${rows}</div>` +
        `<div class="card-actions"><button type="button" class="btn btn-danger btn-sm" data-action="nt-remove" data-platform="${esc(platform)}" data-account="${esc(sub.account_id)}">${icon("x")} Remove account</button></div>` +
      "</div>"
    );
  }

  function tabNotifications(settings) {
    const notifications = asObject(settings.notifications);
    const cards = [];
    ["youtube", "twitch", "kick"].forEach((platform) => {
      asArray(notifications[platform]).forEach((sub) => cards.push(notificationCard(settings, platform, asObject(sub))));
    });
    const typeOptions = NOTIFY_TYPES.youtube;
    return (
      `<div class="panel-card"><h3>${icon("bell")} Notifications</h3>` +
        '<p class="pc-sub">Zenith posts a message when a creator publishes a video or goes live. Add accounts here or with <code>/notification</code> in Discord.</p>' +
      "</div>" +
      (cards.length ? cards.join("") : `<div class="panel-card"><p class="dash-empty">No accounts tracked yet. Add your first one below.</p></div>`) +
      `<div class="panel-card"><h3>${icon("plus")} Add notification</h3>` +
        '<div class="form-grid">' +
          fieldWrap("nt_platform", "Platform", plainSelect("nt_platform", "youtube", [["youtube", "YouTube"], ["twitch", "Twitch"], ["kick", "Kick"]]), "Where the creator posts.") +
          channelSelect("nt_channel", "Discord channel", "", settings, "Where new posts and streams are announced.", "Choose channel") +
          fieldWrap("nt_type", "Notification type", plainSelect("nt_type", "video", typeOptions), "What to announce for this account.") +
          textField("nt_query", "Channel name, handle or link", "", { span: true, placeholder: "@MrBeast, twitch.tv/name or kick.com/name", hint: "Twitch and Kick need their API keys set on the bot." }) +
        "</div>" +
        `<div class="form-actions"><button type="button" class="btn btn-primary" data-action="nt-add">${icon("plus")} Add notification</button></div>` +
      "</div>"
    );
  }

  function syncNotificationTypes() {
    const platform = byId("nt_platform");
    const types = byId("nt_type");
    if (!platform || !types) return;
    const options = NOTIFY_TYPES[platform.value] || NOTIFY_TYPES.youtube;
    const current = types.value;
    types.innerHTML = options
      .map(([value, label]) => `<option value="${esc(value)}"${value === current ? " selected" : ""}>${esc(label)}</option>`)
      .join("");
    if (!options.some(([value]) => value === current)) types.value = options[0][0];
  }

  /* ---------------------------------------------------------------- economy */
  function tabEconomy(settings) {
    const economy = asObject(settings.economy);
    const boardRows = asArray(economy.leaderboard).map((entry) => [
      esc(entry.name || "Unknown member"),
      esc(formatNumber(entry.wallet || 0)),
      esc(formatNumber(entry.bank || 0)),
      esc(formatNumber(entry.total || 0)),
    ]);
    const shopRows = asArray(economy.shop).map((item) => [
      esc(item.name || item.key),
      esc(formatNumber(item.price || 0)),
      esc(item.category || "item"),
      esc(item.desc || ""),
    ]);
    return (
      `<div class="panel-card"><h3>${icon("coins")} Economy</h3>` +
        '<p class="pc-sub">Coins, jobs, bank and the shop are bot-wide. Members use <code>/balance</code>, <code>/daily</code>, <code>/work</code> and <code>/shop</code> in Discord.</p>' +
        moreTable(["Member", "Wallet", "Bank", "Total"], boardRows, "No economy data yet.") +
      "</div>" +
      `<div class="panel-card"><h3>${icon("gift")} Shop items</h3>` +
        moreTable(["Item", "Price", "Category", "Description"], shopRows, "The shop has no items.") +
      "</div>"
    );
  }

  /* ------------------------------------------------------------------ rules */
  function tabRules(settings) {
    const rules = asObject(settings.rules);
    const names = Object.keys(rules);
    const cards = names.length
      ? names
          .map((name) => {
            const panel = asObject(rules[name]);
            return (
              `<div class="panel-card"><h3>${icon("book")} ${esc(panel.title || name)}</h3>` +
                `<p class="pc-sub">Rules panel <code>${esc(name)}</code> · ${esc(formatNumber(panel.items || 0))} rule(s) · ${esc(formatNumber(panel.posted || 0))} posted message(s)</p>` +
                (panel.description ? `<p class="pc-sub">${esc(panel.description)}</p>` : "") +
                `<div class="card-actions"><button type="button" class="btn btn-danger btn-sm" data-action="rules-delete" data-name="${esc(name)}">${icon("x")} Delete panel</button></div>` +
              "</div>"
            );
          })
          .join("")
      : '<p class="dash-empty">No rules panels yet. Create and post them in Discord with <code>/rules</code> commands.</p>';
    return (
      `<div class="panel-card"><h3>${icon("book")} Rules panels</h3>` +
        '<p class="pc-sub">Saved rules panels live in the bot so members can open them from a dropdown. Deleting a panel removes the saved rules; the posted message stays in Discord.</p>' +
        cards +
      "</div>"
    );
  }

  /* ---------------------------------------------------------- extra owners */
  function tabExtraOwners(settings) {
    const canManage = !!settings.extra_owners_manage;
    const realOwner = asObject(settings.real_owner);
    const owners = asArray(settings.extra_owners);
    const intro =
      '<p class="pc-sub">Extra Owners get the same access as the server owner for Zenith commands that Administrator alone cannot use, such as anti-nuke and automod protection settings. ' +
      "The server owner and Extra Owners can see this list. Only the real server owner can add or remove Extra Owners, the same as <code>/extraowner</code> in Discord.</p>";
    const ownerRow =
      '<div class="switch-row"><div>' +
        `<strong>${esc(realOwner.name || "Server owner")}</strong><small>Real owner, ID ${esc(realOwner.id || "")}</small>` +
      '</div><div class="row-end">' + pill(true, "Owner", "") + "</div></div>";
    if (!canManage && settings.extra_owners_view) {
      const viewRows = owners.map((entry) =>
        '<div class="switch-row"><div>' +
          `<strong>${esc(entry.name || "Unknown member")}</strong><small>Extra Owner, ID ${esc(entry.id)}</small>` +
        "</div></div>"
      );
      return (
        `<div class="panel-card"><h3>${icon("crown")} Extra Owners</h3>` + intro +
          `<div class="switch-list">${ownerRow}${viewRows.length ? viewRows.join("") : '<p class="dash-empty">No Extra Owners set for this server.</p>'}</div>` +
          `<p class="dash-empty" style="margin-top:12px">${icon("lock")} You can see this list, but only the real server owner (${esc(realOwner.name || "the owner")}) can add or remove Extra Owners.</p>` +
        "</div>"
      );
    }
    if (!canManage) {
      return (
        `<div class="panel-card"><h3>${icon("crown")} Extra Owners</h3>` + intro +
          `<div class="switch-list">${ownerRow}</div>` +
          `<p class="dash-empty" style="margin-top:12px">${icon("lock")} Only the real server owner (${esc(realOwner.name || "the owner")}) can view and manage Extra Owners. Sign in with the owner account to change them.</p>` +
        "</div>"
      );
    }
    const rows = owners.map((entry) =>
      '<div class="switch-row"><div>' +
        `<strong>${esc(entry.name || "Unknown member")}</strong><small>Extra Owner, ID ${esc(entry.id)}</small>` +
      '</div><div class="row-end">' +
        `<button type="button" class="btn btn-ghost btn-sm" data-action="eo-remove" data-user="${esc(entry.id)}">${icon("x")} Remove</button>` +
      "</div></div>"
    );
    return (
      `<div class="panel-card"><h3>${icon("crown")} Extra Owners</h3>` + intro +
        `<div class="switch-list">${ownerRow}${rows.length ? rows.join("") : '<p class="dash-empty">No Extra Owners set for this server.</p>'}</div>` +
        '<div class="form-grid" style="margin-top:14px">' +
          textField("eo_new", "Member ID", "", { placeholder: "123456789012345678", hint: "Copy the member's Discord ID with Developer Mode on. They must be in this server." }) +
          `<div class="field"><label>&nbsp;</label><button type="button" class="btn btn-primary btn-sm" data-action="eo-add">${icon("plus")} Add Extra Owner</button></div>` +
        "</div>" +
      "</div>"
    );
  }

  /* ---------------------------------------------------------- custom profile */
  function tabCustomProfile(settings) {
    const cp = asObject(settings.custom_profile);
    const allowed = !!cp.allowed;
    const bioMax = Number(cp.bio_max) || 400;
    const avatar = cp.avatar_url
      ? `<img class="cp-preview cp-avatar" id="cp_avatar_preview" src="${esc(cp.avatar_url)}" alt="Current bot avatar for this server">`
      : '<div class="cp-preview cp-avatar cp-empty" id="cp_avatar_preview">Default</div>';
    const banner = cp.has_banner
      ? '<div class="cp-preview cp-banner cp-empty" id="cp_banner_preview">Custom banner set</div>'
      : '<div class="cp-preview cp-banner cp-empty" id="cp_banner_preview">Default</div>';
    const lock = allowed ? "" :
      `<div class="premium-lock-note">${icon("lock")} <span><strong>Premium feature.</strong> This server needs Premium to change the bot's profile. ` +
      "Ask the bot owner to activate it, then reload this page.</span></div>";
    return (
      `<div class="panel-card"><h3 class="premium-title">${icon("sparkle")} Custom Profile${icon("crown", "premium-crown")} ${pill(allowed, "Unlocked", "Premium")}</h3>` +
        '<p class="pc-sub">Give Zenith its own avatar, banner and bio in this server only. Other servers keep the default profile. This is the same as <code>/premium avatar</code>, <code>/premium banner</code> and <code>/premium bio</code>.</p>' +
        lock +
        `<fieldset class="premium-fieldset"${allowed ? "" : " disabled"}>` +
          '<div class="form-grid">' +
            `<div class="field"><label for="cp_avatar">Avatar</label>${avatar}` +
              '<input id="cp_avatar" type="file" accept="image/png,image/jpeg,image/gif,image/webp">' +
              '<span class="field-hint">Square images work best. Large images are resized for you.</span></div>' +
            `<div class="field"><label for="cp_banner">Banner</label>${banner}` +
              '<input id="cp_banner" type="file" accept="image/png,image/jpeg,image/gif,image/webp">' +
              '<span class="field-hint">A wide 16:9 image works best.</span></div>' +
            textField("cp_bio", "Bio", cp.bio || "", { textarea: true, rows: 3, span: true, placeholder: "A short bio for this server.", hint: `Up to ${bioMax} characters. Leave empty to remove it.` }) +
          "</div>" +
          '<div class="row-end" style="margin-top:14px;gap:10px;flex-wrap:wrap">' +
            `<button type="button" class="btn btn-primary btn-sm" data-action="cp-save">${icon("check")} Save profile</button>` +
            `<button type="button" class="btn btn-ghost btn-sm" data-action="cp-reset">${icon("refresh")} Reset to default</button>` +
          "</div>" +
        "</fieldset>" +
      "</div>"
    );
  }

  function cpReadImage(file, width, height, type) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error("Choose an image file."));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read that image."));
      reader.onload = () => {
        const raw = String(reader.result);
        // Animated GIFs keep their animation when small enough; everything else is resized.
        if (file.type === "image/gif" && file.size <= 3 * 1024 * 1024) return resolve(raw);
        const img = new Image();
        img.onerror = () => reject(new Error("Could not open that image."));
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          const scale = Math.max(width / img.width, height / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
          resolve(canvas.toDataURL(type, 0.9));
        };
        img.src = raw;
      };
      reader.readAsDataURL(file);
    });
  }

  async function cpSave(button) {
    const cp = asObject((state.cache[state.current] || {}).custom_profile);
    if (!cp.allowed) return toast("Custom Profile needs Premium on this server.", "err");
    const body = {};
    const avatarInput = byId("cp_avatar");
    const bannerInput = byId("cp_banner");
    try {
      if (avatarInput && avatarInput.files[0]) body.avatar = await cpReadImage(avatarInput.files[0], 512, 512, "image/png");
      if (bannerInput && bannerInput.files[0]) body.banner = await cpReadImage(bannerInput.files[0], 1280, 720, "image/jpeg");
    } catch (error) {
      return toast((error && error.message) || "Could not use that image.", "err");
    }
    const bio = valueOf("cp_bio").trim();
    if (bio.length > (Number(cp.bio_max) || 400)) return toast("The bio is too long.", "err");
    if (bio !== String(cp.bio || "").trim()) body.bio = bio;
    if (!Object.keys(body).length) return toast("Choose an image or change the bio first.", "err");
    moreActionRequest(apiJson(guildPath("/profile"), { method: "POST", body }), button, (data) => (data && data.message) || "Profile updated.");
  }

  /* ---------------------------------------------------------------- premium */
  function tabPremium(settings) {
    const premium = asObject(settings.premium);
    const active = !!premium.active;
    const tiers = asArray(premium.tiers);
    const currentTier = Number(premium.tier || 0);
    const limits = asObject(premium.limits);
    const limitRows = Object.keys(limits).map((key) => {
      const value = limits[key];
      const text = value === true ? "Yes" : value === false ? "No" : String(value);
      return `<div class="switch-row"><div><strong>${esc(key.replace(/_/g, " "))}</strong></div><div class="row-end">${pill(value === true || (typeof value === "number" && value > 0) || (typeof value === "string" && value !== ""), esc(text), "No")}</div></div>`;
    });
    return (
      `<div class="panel-card"><h3 class="premium-title">${icon("star")} Premium${icon("crown", "premium-crown")}</h3>` +
        `<p class="pc-sub">Plan for this server: ${pill(active, esc(premium.tier_name || "Premium"), "Free")}</p>` +
        '<div class="switch-list">' +
          `<div class="switch-row"><div><strong>Expires</strong></div><div class="row-end"><span>${esc(active ? moreExpiry(premium.expires_at) : "—")}</span></div></div>` +
          (premium.granted_by ? `<div class="switch-row"><div><strong>Granted by</strong></div><div class="row-end"><code>${esc(premium.granted_by)}</code></div></div>` : "") +
        "</div>" +
        (tiers.length
          ? '<h3 class="premium-title" style="margin-top:18px">' + icon("crown", "premium-crown") + " Limits by tier</h3>" +
            '<p class="pc-sub">Limits grow from Tier 1 to Tier 4. Welcome customization, the custom bot profile and priority support switch on at higher tiers.</p>' +
            `<div class="tier-block"><strong>Every tier includes</strong><ul class="feature-list">${asArray(premium.features).map((perk) => `<li>${md(perk)}</li>`).join("")}</ul></div>` +
            tiers.map((item) =>
              `<div class="tier-block${item.tier === currentTier ? " current" : ""}"><strong>${esc(item.name)}${item.tier === currentTier ? " (this server)" : ""}</strong>` +
              '<ul class="feature-list">' + asArray(item.perks).map((perk) => `<li>${md(perk)}</li>`).join("") + "</ul></div>"
            ).join("")
          : "") +
      "</div>" +
      `<div class="panel-card"><h3>${icon("sliders")} Current limits</h3><div class="switch-list">${limitRows.join("")}</div>` +
        '<p class="pc-sub" style="margin-top:12px">Ask the bot owner to activate Premium for this server with <code>/premium</code> commands in Discord.</p>' +
      "</div>"
    );
  }

  /* -------------------------------------------------------------- no-prefix */
  function tabNoPrefix(settings) {
    const noprefix = asObject(settings.noprefix);
    const enabled = !!noprefix.enabled;
    const canToggle = enabled || !!noprefix.has_grant || !!noprefix.premium_allowed;
    const grant = noprefix.has_grant
      ? (noprefix.expires_at == null ? "Permanent grant" : "Grant ends " + moreExpiry(noprefix.expires_at))
      : "No server grant";
    return (
      `<div class="panel-card"><h3 class="premium-title">${icon("terminal")} No-Prefix${icon("crown", "premium-crown")}</h3>` +
        '<p class="pc-sub">When no-prefix is on, members can run Zenith commands in this server without typing the prefix.</p>' +
        '<div class="switch-list">' +
          `<div class="switch-row"><div><strong>Server no-prefix</strong><small>Current state for this server.</small></div><div class="row-end">${pill(enabled)}</div></div>` +
          `<div class="switch-row"><div><strong>Server grant</strong><small>Owner grants and Premium both allow no-prefix.</small></div><div class="row-end"><span>${esc(grant)}</span></div></div>` +
          `<div class="switch-row"><div><strong class="premium-label">Premium no-prefix${icon("crown", "premium-crown")}</strong><small>Included with Premium.</small></div><div class="row-end">${pill(!!noprefix.premium_allowed)}</div></div>` +
        "</div>" +
        `<div class="form-actions"><button type="button" class="btn btn-primary" data-action="np-toggle"${canToggle ? "" : " disabled"}>${icon(enabled ? "x" : "check")} ${enabled ? "Turn no-prefix off" : "Turn no-prefix on"}</button></div>` +
        (canToggle ? "" : '<p class="pc-sub">This server has no no-prefix access. Ask the bot owner for a grant or activate Premium.</p>') +
      "</div>"
    );
  }

  /* ------------------------------------------------------------- mass roles */
  function tabMassRoles(settings) {
    const op = asObject(settings.mass_roles);
    const hasOp = Object.keys(op).length > 0;
    const state = op.cancelled ? "Cancelled" : op.done ? "Completed" : "In progress";
    const status = hasOp
      ? `<div class="panel-card"><h3>${icon("users")} Current operation</h3>` +
        '<div class="switch-list">' +
          `<div class="switch-row"><div><strong>Action</strong></div><div class="row-end"><span>${esc(op.mode === "remove" ? "Remove role" : "Add role")}</span></div></div>` +
          `<div class="switch-row"><div><strong>Role</strong></div><div class="row-end"><span>${esc(roleName(settings, op.role_id) || op.role_id || "Deleted role")}</span></div></div>` +
          `<div class="switch-row"><div><strong>Status</strong></div><div class="row-end">${pill(!!op.done && !op.cancelled, state, state)}</div></div>` +
          `<div class="switch-row"><div><strong>Progress</strong></div><div class="row-end"><span>${esc(formatNumber(op.processed || 0))}/${esc(formatNumber(op.total || 0))}${op.errors ? " · " + esc(op.errors) + " error(s)" : ""}</span></div></div>` +
        "</div>" +
        `<div class="card-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="mr-refresh">${icon("refresh")} Refresh status</button></div>` +
      "</div>"
      : "";
    scheduleMassPoll();
    return (
      status +
      `<div class="panel-card"><h3>${icon("users")} Mass roles</h3>` +
        '<p class="pc-sub">Add or remove one role for every matching member. The bot works through the list in the background. Progress refreshes while this tab stays open.</p>' +
        '<div class="form-grid">' +
          fieldWrap("mr_mode", "Action", plainSelect("mr_mode", "add", [["add", "Add role"], ["remove", "Remove role"]]), "What to do with the role.") +
          roleSelect("mr_role", "Role", "", settings, { none: "Choose role", hint: "Role to add or remove." }) +
          roleSelect("mr_filter", "Only members with this role", "", settings, { none: "Every member", hint: "Optional filter." }) +
          switchRow("mr_bots", "Include bots", "Also edit bot accounts.", false) +
        "</div>" +
        `<div class="form-actions"><button type="submit" class="btn btn-primary">${icon("users")} Start mass role change</button></div>` +
      "</div>"
    );
  }

  /* --------------------------------------------------------------- actions */
  let massPollTimer = null;

  function scheduleMassPoll() {
    if (massPollTimer) {
      clearTimeout(massPollTimer);
      massPollTimer = null;
    }
    if (!state.user || !state.current || state.tab !== "mass-roles") return;
    const cached = state.cache && state.cache[state.current];
    const op = cached && asObject(cached.mass_roles);
    if (!op || !Object.keys(op).length || op.done || op.cancelled) return;
    massPollTimer = setTimeout(pollMassRoles, 4000);
  }

  async function pollMassRoles() {
    massPollTimer = null;
    const guildId = state.current;
    if (!state.user || !guildId || state.tab !== "mass-roles") return;
    try {
      const settings = await fetchSettings(guildId);
      if (!state.user || state.current !== guildId) return;
      state.cache[guildId] = settings;
      renderWorkspace();
    } catch (error) {
      if (error && error.sessionExpired) failSession("Your Discord login expired. Sign in again.");
    }
  }

  async function refreshExtraSettings(message) {
    if (!state.current || !state.user) return;
    const guildId = state.current;
    try {
      const settings = await fetchSettings(guildId);
      if (!state.user || state.current !== guildId) return;
      state.cache[guildId] = settings;
      renderWorkspace();
      if (message) toast(message, "ok");
    } catch (error) {
      if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
      toast((error && error.message) || "Could not reload the server.", "err");
    }
  }

  async function moreActionRequest(promise, button, okMessage) {
    const original = button ? button.innerHTML : "";
    if (button) button.disabled = true;
    try {
      const data = await promise;
      await refreshExtraSettings(typeof okMessage === "function" ? okMessage(data) : okMessage);
    } catch (error) {
      if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
      toast((error && error.message) || "The action failed.", "err");
      if (button && button.isConnected) button.disabled = false;
      if (button && button.isConnected) button.innerHTML = original;
    }
  }

  function extraUserQuery() {
    return "?user_id=" + encodeURIComponent((state.user && state.user.id) || "");
  }

  function handleMoreClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    const msgId = target.dataset.msg || "";
    if (action === "rr-create") {
      const channelId = nullableValue(valueOf("rr_new_channel"));
      if (!channelId) return toast("Choose a channel for the panel.", "err");
      const body = {
        channel_id: channelId,
        kind: valueOf("rr_new_kind") || "reaction",
        title: valueOf("rr_new_title").trim() || null,
        description: valueOf("rr_new_desc").trim() || null,
        exclusive: checked("rr_new_exclusive"),
      };
      moreActionRequest(apiJson(guildPath("/reaction-roles"), { method: "POST", body }), target, "Role panel created.");
      return;
    }
    if (action === "rr-delete") {
      if (!window.confirm("Delete this role panel's saved data? The posted message stays in Discord.")) return;
      moreActionRequest(
        apiJson(`${guildPath("/reaction-roles")}/${encodeURIComponent(msgId)}${extraUserQuery()}`, { method: "DELETE" }),
        target, "Role panel deleted."
      );
      return;
    }
    if (action === "rr-remove-role") {
      const key = target.dataset.key || "";
      moreActionRequest(
        apiJson(`${guildPath("/reaction-roles")}/${encodeURIComponent(msgId)}/roles?key=${encodeURIComponent(key)}&user_id=${encodeURIComponent((state.user && state.user.id) || "")}`, { method: "DELETE" }),
        target, "Role removed from the panel."
      );
      return;
    }
    if (action === "rr-add-role") {
      const roleId = nullableValue(valueOf("rr_role_" + msgId));
      if (!roleId) return toast("Choose a role first.", "err");
      const body = { role_id: roleId, emoji: valueOf("rr_emoji_" + msgId).trim() || null };
      const labelEl = byId("rr_label_" + msgId);
      const styleEl = byId("rr_style_" + msgId);
      if (labelEl) body.label = labelEl.value.trim() || null;
      if (styleEl) body.style = styleEl.value;
      moreActionRequest(
        apiJson(`${guildPath("/reaction-roles")}/${encodeURIComponent(msgId)}/roles`, { method: "POST", body }),
        target, "Role added to the panel."
      );
      return;
    }
    if (action === "nt-add") {
      const platform = valueOf("nt_platform") || "youtube";
      const channelId = nullableValue(valueOf("nt_channel"));
      if (!channelId) return toast("Choose a channel for the notifications.", "err");
      const query = valueOf("nt_query").trim();
      if (!query) return toast("Add a channel name, handle or link.", "err");
      const body = { channel_id: channelId, query, type: valueOf("nt_type") || "video" };
      moreActionRequest(
        apiJson(`${guildPath("/notifications")}/${encodeURIComponent(platform)}`, { method: "POST", body }),
        target, (data) => (data && data.message) || "Notification added."
      );
      return;
    }
    if (action === "nt-remove" || action === "nt-remove-type") {
      const platform = target.dataset.platform || "";
      const account = target.dataset.account || "";
      const type = action === "nt-remove-type" ? (target.dataset.type || "all") : "all";
      moreActionRequest(
        apiJson(`${guildPath("/notifications")}/${encodeURIComponent(platform)}/${encodeURIComponent(account)}?type=${encodeURIComponent(type)}&user_id=${encodeURIComponent((state.user && state.user.id) || "")}`, { method: "DELETE" }),
        target, "Notification removed."
      );
      return;
    }
    if (action === "cp-save") {
      cpSave(target);
      return;
    }
    if (action === "cp-reset") {
      const cp = asObject((state.cache[state.current] || {}).custom_profile);
      if (!cp.allowed) return toast("Custom Profile needs Premium on this server.", "err");
      if (!window.confirm("Reset Zenith's avatar, banner and bio in this server to the default?")) return;
      moreActionRequest(apiJson(guildPath("/profile"), { method: "POST", body: { reset: true } }), target, "Profile reset to the default.");
      return;
    }
    if (action === "eo-add") {
      const targetId = valueOf("eo_new").trim();
      if (!/^\d{15,}$/.test(targetId)) return toast("Enter a valid member ID.", "err");
      moreActionRequest(
        apiJson(guildPath("/extra-owners"), { method: "POST", body: { target_id: targetId } }),
        target, "Extra Owner added."
      );
      return;
    }
    if (action === "eo-remove") {
      const userId = target.dataset.user || "";
      moreActionRequest(
        apiJson(`${guildPath("/extra-owners")}/${encodeURIComponent(userId)}${extraUserQuery()}`, { method: "DELETE" }),
        target, "Extra Owner removed."
      );
      return;
    }
    if (action === "np-toggle") {
      moreActionRequest(
        apiJson(guildPath("/noprefix/toggle"), { method: "POST", body: {} }),
        target, (data) => "No-prefix is now " + (data && data.enabled ? "on" : "off") + " for this server."
      );
      return;
    }
    if (action === "rules-delete") {
      const name = target.dataset.name || "";
      if (!window.confirm('Delete the rules panel "' + name + '"? This cannot be undone.')) return;
      moreActionRequest(
        apiJson(`${guildPath("/rules")}/${encodeURIComponent(name)}${extraUserQuery()}`, { method: "DELETE" }),
        target, "Rules panel deleted."
      );
      return;
    }
    if (action === "mr-refresh") {
      refreshExtraSettings();
      return;
    }
  }

  function handleMoreSubmit(event) {
    const form = event.target.closest("form[data-form]");
    if (!form) return;
    const kind = form.dataset.form;
    if (kind === "none") {
      event.preventDefault();
      return;
    }
    if (kind !== "mass-roles") return;
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const roleId = nullableValue(valueOf("mr_role"));
    if (!roleId) return toast("Choose a role first.", "err");
    const body = {
      mode: valueOf("mr_mode") || "add",
      role_id: roleId,
      filter_role_id: nullableValue(valueOf("mr_filter")),
      include_bots: checked("mr_bots"),
    };
    moreActionRequest(
      apiJson(guildPath("/mass-roles"), { method: "POST", body }),
      button, (data) => "Mass role change started for " + ((data && data.total) || 0) + " member(s)."
    );
  }

  if (el.panels) {
    el.panels.addEventListener("click", handleMoreClick);
    el.panels.addEventListener("submit", handleMoreSubmit);
    el.panels.addEventListener("change", (event) => {
      if (event.target && event.target.id === "nt_platform") syncNotificationTypes();
      const id = event.target && event.target.id;
      if ((id === "cp_avatar" || id === "cp_banner") && event.target.files && event.target.files[0]) {
        const preview = byId(id + "_preview");
        const file = event.target.files[0];
        if (preview && /^image\//.test(file.type)) {
          const url = URL.createObjectURL(file);
          if (preview.tagName === "IMG") preview.src = url;
          else { preview.textContent = ""; preview.style.backgroundImage = `url(${url})`; preview.classList.add("cp-has-image"); }
        }
      }
    });
  }
