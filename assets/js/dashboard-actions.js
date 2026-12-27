/* Zenith dashboard: giveaway, embed and application actions, event handlers and boot. */
"use strict";

  /* ------------------------------------------------------- giveaway actions */
  const GIVEAWAY_BOT_HINT = "The bot has no giveaway API route yet. Add dashboard_extra.py to utils/ on the bot, call dashboard_extra.install(ws_app) in main.py, and restart the bot.";
  const EMBED_BOT_HINT = "The bot has no embed API route yet. Add dashboard_extra.py to utils/ on the bot, call dashboard_extra.install(ws_app) in main.py, and restart the bot.";
  const isMissingRoute = (error) => !!(error && error.status === 404 && /^not found\.?$/i.test(String(error.message || "").trim()));
  const botErrorMessage = (error, hint, fallback) => {
    if (isMissingRoute(error)) return hint;
    return (error && error.message) || fallback;
  };

  function normalizeGiveaways(data) {
    const raw = Array.isArray(data) ? data : (data && (data.giveaways || data.items)) || data || {};
    const items = [];
    const pushGw = (gw, messageId) => {
      if (!gw || typeof gw !== "object") return;
      items.push(Object.assign({ message_id: messageId == null ? gw.message_id : messageId }, gw));
    };
    if (Array.isArray(raw)) {
      raw.forEach((entry) => {
        if (Array.isArray(entry) && entry.length >= 2) pushGw(entry[1], entry[0]);
        else if (entry && typeof entry === "object") pushGw(entry, entry.message_id);
      });
    } else if (raw && typeof raw === "object") {
      Object.keys(raw).forEach((key) => {
        const value = raw[key];
        if (!value || typeof value !== "object") return;
        if (value.prize || value.ended !== undefined || value.custom_id) {
          pushGw(value, value.message_id != null ? value.message_id : key);
        } else {
          Object.keys(value).forEach((inner) => {
            const gw = value[inner];
            if (gw && typeof gw === "object") pushGw(gw, inner);
          });
        }
      });
    }
    return items;
  }

  async function loadGiveaways() {
    const guildId = state.current;
    if (!guildId || !state.user) return;
    state.giveaways[guildId] = { loading: true, items: [], error: "" };
    updateGiveawayList();
    try {
      const data = await apiJson(guildPath("/giveaways") + "?user_id=" + encodeURIComponent(state.user.id));
      if (state.current !== guildId) return;
      state.giveaways[guildId] = { loading: false, items: normalizeGiveaways(data), error: "" };
    } catch (error) {
      if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
      if (state.current !== guildId) return;
      const message = botErrorMessage(error, GIVEAWAY_BOT_HINT, "Could not load giveaways.");
      state.giveaways[guildId] = { loading: false, items: [], error: message };
    }
    updateGiveawayList();
  }

  function updateGiveawayList() {
    const holder = byId("gwyList");
    if (!holder) return;
    holder.innerHTML = giveawayCardsHtml(getSettings());
  }

  async function handleGiveawaySubmit(form, button) {
    const prize = valueOf("gwy_prize").trim();
    if (!prize) throw new Error("Add a prize name first.");
    const channelId = nullableValue(valueOf("gwy_channel"));
    if (!channelId) throw new Error("Choose a channel for the giveaway.");
    const unit = valueOf("gwy_unit");
    const multiplier = unit === "minutes" ? 1 : unit === "days" ? 1440 : 60;
    const duration = parseIntOr("gwy_duration", 1, 1, 100000) * multiplier;
    const bonus = {};
    $$("#gwyBonusRows .row-item").forEach((row) => {
      const roleId = (row.querySelector(".gwy-bonus-role") || {}).value || "";
      const count = parseInt((row.querySelector(".gwy-bonus-count") || {}).value, 10);
      if (roleId && Number.isFinite(count) && count > 0) bonus[roleId] = Math.min(50, count);
    });
    const payload = {
      prize,
      channel_id: channelId,
      winners: parseIntOr("gwy_winners", 1, 1, 20),
      duration_minutes: duration,
      custom_text: valueOf("gwy_text").trim() || null,
      min_messages: parseIntOr("gwy_min_messages", 0, 0, 1000000),
      min_weekly_messages: parseIntOr("gwy_min_weekly", 0, 0, 1000000),
      min_daily_messages: parseIntOr("gwy_min_daily", 0, 0, 100000),
      required_roles: selectedValues("gwy_required_roles"),
      bypass_roles: selectedValues("gwy_bypass_roles"),
      bonus_roles: bonus,
    };
    const original = button.innerHTML;
    button.disabled = true;
    button.textContent = "Starting…";
    try {
      await apiJson(guildPath("/giveaways"), { method: "POST", body: payload });
      toast("Giveaway started. It is posted in the channel now.", "ok");
      state.giveaways[state.current] = null;
      renderWorkspace();
      if (state.tab === "giveaways") loadGiveaways();
    } catch (error) {
      if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
      toast(botErrorMessage(error, GIVEAWAY_BOT_HINT, "Could not start the giveaway."), "err");
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.innerHTML = original;
      }
    }
  }

  async function giveawayAction(button, action) {
    const id = button.dataset.id;
    if (!id) return;
    const original = button.innerHTML;
    button.disabled = true;
    try {
      const verb = action === "gwy-end" ? "end" : "reroll";
      await apiJson(`${guildPath("/giveaways")}/${encodeURIComponent(id)}/${verb}`, { method: "POST", body: {} });
      toast(action === "gwy-end" ? "Giveaway ended. Winners are posted in the channel." : "Winners rerolled.", "ok");
      state.giveaways[state.current] = null;
      await loadGiveaways();
    } catch (error) {
      if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
      toast(botErrorMessage(error, GIVEAWAY_BOT_HINT, "Could not update the giveaway."), "err");
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.innerHTML = original;
      }
    }
  }

  /* ---------------------------------------------------------- embed actions */
  function formValuesEmbed() {
    const draft = collectEmbedDraft();
    const requireUrl = (value, label) => {
      if (!value) return "";
      if (!/^https?:\/\//i.test(value)) throw new Error(label + " must start with http:// or https://.");
      return value;
    };
    const embed = {};
    const title = draft.title.trim();
    const description = draft.description.trim();
    if (title) embed.title = title;
    if (description) embed.description = description;
    if (draft.url) embed.url = requireUrl(draft.url, "Title URL");
    if (draft.color) {
      const hex = normHex(draft.color);
      if (!hex) throw new Error("Color must be a 6 digit hex value, for example #60c2fa.");
      embed.color = parseInt(hex.slice(1), 16);
    }
    if (draft.authorName.trim() || draft.authorIcon) {
      embed.author = { name: draft.authorName.trim() || "Zenith" };
      if (draft.authorIcon) embed.author.icon_url = requireUrl(draft.authorIcon, "Author icon URL");
    }
    if (draft.footerText.trim() || draft.footerIcon) {
      embed.footer = { text: draft.footerText.trim() };
      if (draft.footerIcon) embed.footer.icon_url = requireUrl(draft.footerIcon, "Footer icon URL");
    }
    if (draft.image) embed.image = { url: requireUrl(draft.image, "Large image URL") };
    if (draft.thumbnail) embed.thumbnail = { url: requireUrl(draft.thumbnail, "Thumbnail URL") };
    if (draft.fields.length) {
      embed.fields = draft.fields.map((field) => ({
        name: field.name.trim() || "Field",
        value: field.value.trim() || "-",
        inline: !!field.inline,
      }));
    }
    if (draft.timestamp) embed.timestamp = new Date().toISOString();
    const channelId = nullableValue(valueOf("emb_channel"));
    if (!channelId) throw new Error("Choose a channel to send the embed to.");
    if (!Object.keys(embed).length && !draft.content.trim()) {
      throw new Error("Add a message, title or description before sending.");
    }
    return {
      channel_id: channelId,
      content: draft.content.trim() ? draft.content : null,
      embed: Object.keys(embed).length ? embed : null,
    };
  }

  async function handleEmbedSubmit(form, button) {
    const payload = formValuesEmbed();
    const original = button.innerHTML;
    button.disabled = true;
    button.textContent = "Sending…";
    try {
      await apiJson(guildPath("/embed"), { method: "POST", body: payload });
      toast("Embed sent with Zenith.", "ok");
    } catch (error) {
      if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
      toast(botErrorMessage(error, EMBED_BOT_HINT, "Could not send the embed."), "err");
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.innerHTML = original;
      }
    }
  }

  /* ------------------------------------------------------ application actions */
  function setAppsError(message) {
    state.appsError = message || "";
    const panel = byId("tab-applications");
    if (!panel) return;
    const old = $(".apps-error", panel);
    if (old) old.remove();
    if (state.appsError) {
      const box = document.createElement("div");
      box.className = "form-error show apps-error";
      box.setAttribute("role", "alert");
      box.textContent = state.appsError;
      const card = $(".panel-card", panel);
      if (card) card.insertBefore(box, $(".app-list", panel));
    }
  }

  async function applicationAction(button, action) {
    const name = button.dataset.name;
    if (!name) return;
    const settings = getSettings();
    if (action === "app-edit") {
      state.appEdit = name;
      state.appsError = "";
      renderWorkspace();
      return;
    }
    if (action === "app-cancel") {
      state.appEdit = null;
      state.appsError = "";
      renderWorkspace();
      return;
    }
    if (action === "app-delete") {
      if (!window.confirm('Delete the application form "' + name + '"? This cannot be undone.')) return;
      button.disabled = true;
      try {
        await apiJson(`${guildPath("/applications")}/${encodeURIComponent(name)}`, { method: "DELETE" });
        const apps = Object.assign({}, asObject(settings.applications));
        delete apps[name];
        settings.applications = apps;
        state.appsError = "";
        renderWorkspace();
        toast("Application form deleted.", "ok");
      } catch (error) {
        if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
        setAppsError((error && error.message) || "Could not delete the form.");
        if (button.isConnected) button.disabled = false;
      }
      return;
    }
    if (action === "app-toggle") {
      const next = button.dataset.open === "true";
      button.disabled = true;
      try {
        await apiJson(`${guildPath("/applications")}/${encodeURIComponent(name)}`, { method: "PATCH", body: { open: next } });
        const apps = Object.assign({}, asObject(settings.applications));
        apps[name] = Object.assign({}, asObject(apps[name]), { open: next });
        settings.applications = apps;
        state.appsError = "";
        renderWorkspace();
        toast(next ? "Application form is open." : "Application form is closed.", "ok");
      } catch (error) {
        if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
        setAppsError((error && error.message) || "Could not update the form.");
        if (button.isConnected) button.disabled = false;
      }
      return;
    }
    if (action === "app-save") {
      let parsed;
      try {
        parsed = parseJsonField("app-edit-json", "Application form");
      } catch (error) {
        toast(error.message, "err");
        return;
      }
      button.disabled = true;
      try {
        const updated = await apiJson(`${guildPath("/applications")}/${encodeURIComponent(name)}`, {
          method: "PUT",
          body: parsed,
        });
        const apps = Object.assign({}, asObject(settings.applications));
        apps[name] = updated && typeof updated === "object" && !Array.isArray(updated) ? updated : parsed;
        settings.applications = apps;
        state.appEdit = null;
        state.appsError = "";
        renderWorkspace();
        toast("Application form saved.", "ok");
      } catch (error) {
        if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
        setAppsError((error && error.message) || "Could not save the form.");
        if (button.isConnected) button.disabled = false;
      }
    }
  }

  async function handleAppCreate(form, button) {
    const name = valueOf("app_new_name").trim();
    if (!name) throw new Error("Give the application form a name.");
    if (name.length > 80) throw new Error("Keep the form name under 80 characters.");
    const body = parseJsonField("app_new_json", "Application form");
    const payload = Object.assign({ name }, body);
    const original = button.innerHTML;
    button.disabled = true;
    button.textContent = "Creating…";
    try {
      const created = await apiJson(guildPath("/applications"), { method: "POST", body: payload });
      const settings = getSettings();
      const apps = Object.assign({}, asObject(settings.applications));
      apps[name] = created && typeof created === "object" && !Array.isArray(created) ? created : payload;
      settings.applications = apps;
      state.appEdit = null;
      state.appsError = "";
      renderWorkspace();
      toast("Application form created.", "ok");
    } catch (error) {
      if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
      if (error && error.status === 409) {
        toast("A form with this name already exists.", "err");
      } else {
        toast((error && error.message) || "Could not create the form.", "err");
      }
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.innerHTML = original;
      }
    }
  }

  /* ---------------------------------------------------------------- handlers */
  async function startJailLock(button) {
    const channelId = nullableValue(valueOf("md_jail_channel"));
    if (!channelId) {
      toast("Choose the jail log channel before starting lockdown.", "err");
      return;
    }
    const original = button.innerHTML;
    button.disabled = true;
    button.textContent = "Starting…";
    const holder = byId("jailLockProgress");
    if (holder) {
      holder.hidden = false;
      holder.textContent = "Starting paced jail lockdown…";
    }
    try {
      await apiJson(guildPath("/jail-lock"), {
        method: "POST",
        body: { channel_id: channelId },
      });
      toast("Jail lockdown started.", "ok");
      for (let attempt = 0; attempt < 120; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const status = await apiJson(guildPath("/jail-lock/status") + "?user_id=" + encodeURIComponent(state.user.id));
        if (holder) {
          holder.textContent = status.running
            ? `Locking channels: ${status.processed}/${status.total} checked, ${status.locked} locked`
            : status.report || "Jail lockdown finished.";
        }
        if (!status.running) break;
      }
    } catch (error) {
      if (error && error.sessionExpired) return failSession("Your Discord login expired. Sign in again.");
      toast((error && error.message) || "Could not start jail lockdown.", "err");
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.innerHTML = original;
      }
    }
  }

  function handlePanelClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    const panel = target.closest(".dash-panel");
    const panelId = panel ? panel.dataset.panel : "";
    if (action === "goto") {
      switchTab(target.dataset.tab);
      const head = $(".page-head");
      if (head) window.scrollTo({ top: head.offsetHeight - 20, behavior: "smooth" });
      return;
    }
    if (action === "remove-row") {
      const row = target.closest(".row-item");
      if (row) row.remove();
      refreshPreviewsFor(panelId);
      return;
    }
    if (action === "add-level-role") {
      const holder = byId("lvRoleRows");
      if (holder) holder.insertAdjacentHTML("beforeend", levelRoleRowHtml("", "", getSettings()));
      return;
    }
    if (action === "add-tk-type") {
      const holder = byId("tkTypeRows");
      if (holder) holder.insertAdjacentHTML("beforeend", ticketTypeRowHtml("", "", getSettings()));
      return;
    }
    if (action === "emb-add-field") {
      const holder = byId("embFields");
      if (!holder) return;
      if ($$(".emb-field-row", holder).length >= 25) {
        toast("Discord embeds can hold up to 25 fields.", "err");
        return;
      }
      holder.insertAdjacentHTML("beforeend", embFieldRowHtml({}));
      refreshEmbedPreview();
      return;
    }
    if (action === "add-gwy-bonus") {
      const holder = byId("gwyBonusRows");
      if (holder) holder.insertAdjacentHTML("beforeend", gwyBonusRowHtml(getSettings(), "", 2));
      return;
    }
    if (action === "gwy-refresh") {
      state.giveaways[state.current] = null;
      loadGiveaways();
      return;
    }
    if (action === "gwy-end" || action === "gwy-reroll") {
      giveawayAction(target, action);
      return;
    }
    if (action === "jail-lock") {
      startJailLock(target);
      return;
    }
    if (action.indexOf("app-") === 0) {
      applicationAction(target, action);
    }
  }

  function handlePanelSubmit(event) {
    const form = event.target.closest("form[data-form], form.dash-panel");
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const kind = form.dataset.form || (form.dataset.panel === "applications" ? "app-create" : "settings");
    if (kind === "settings") {
      const section = form.dataset.section || form.dataset.panel;
      const builder = builders[section];
      if (!builder) return;
      let data;
      try {
        data = builder();
      } catch (error) {
        toast((error && error.message) || "Check the form values and try again.", "err");
        return;
      }
      if (button) saveSettings(form, data, button);
      return;
    }
    if (kind === "giveaway") {
      if (!button) return;
      handleGiveawaySubmit(form, button).catch((error) => toast((error && error.message) || "Could not start the giveaway.", "err"));
      return;
    }
    if (kind === "embed") {
      if (!button) return;
      let promise;
      try {
        promise = handleEmbedSubmit(form, button);
      } catch (error) {
        toast((error && error.message) || "Check the embed values and try again.", "err");
        return;
      }
      promise.catch((error) => toast((error && error.message) || "Could not send the embed.", "err"));
      return;
    }
    if (kind === "app-create") {
      if (!button) return;
      handleAppCreate(form, button).catch((error) => {
        toast((error && error.message) || "Could not create the form.", "err");
      });
    }
  }

  /* --------------------------------------------------------------- listeners */
  if (el.disconnectBtn) {
    el.disconnectBtn.addEventListener("click", () => {
      if (auth) auth.logout({ redirect: false });
      resetWorkspace();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  if (el.reloadBtn) el.reloadBtn.addEventListener("click", reloadGuild);
  if (el.switchBtn) {
    el.switchBtn.addEventListener("click", () => {
      state.current = null;
      saveLast({ guild: null });
      showPicker();
    });
  }
  if (el.pickerDisconnectBtn && el.disconnectBtn) {
    el.pickerDisconnectBtn.addEventListener("click", () => el.disconnectBtn.click());
  }

  if (el.tabs) {
    el.tabs.addEventListener("change", (event) => {
      if (event.target && event.target.id === "dashTabSelect") switchTab(event.target.value);
    });
    el.tabs.addEventListener("input", (event) => {
      if (!event.target || event.target.id !== "dashNavSearch") return;
      const query = event.target.value.trim().toLowerCase();
      let shown = 0;
      $$(".dash-tab", el.tabs).forEach((button) => {
        const match = !query || button.dataset.label.indexOf(query) !== -1;
        button.hidden = !match;
        if (match) shown += 1;
      });
      $$(".dash-nav-group", el.tabs).forEach((group) => {
        group.hidden = !group.querySelector(".dash-tab:not([hidden])");
      });
      const empty = document.getElementById("dashNavEmpty");
      if (empty) empty.hidden = shown > 0;
    });
    el.tabs.addEventListener("click", (event) => {
      const button = event.target.closest(".dash-tab");
      if (button) switchTab(button.dataset.tab);
    });
  }

  if (el.panels) {
    el.panels.addEventListener("click", handlePanelClick);
    el.panels.addEventListener("submit", handlePanelSubmit);
    el.panels.addEventListener("input", (event) => {
      const panel = event.target.closest(".dash-panel");
      if (!panel) return;
      const id = panel.dataset.panel;
      if (id === "embed" || id === "welcome" || id === "leveling") refreshPreviewsFor(id);
    });
    el.panels.addEventListener("change", (event) => {
      const picker = event.target.closest ? event.target.closest("#am_wl_module") : null;
      if (picker) setAutoModWhitelistModule(picker.value);
    });
  }

  /* ------------------------------------------------------------------ boot */
  if (!auth) {
    showConnect();
    setConnectError("Login is not available right now.");
  } else {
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
  }
