/* Zenith dashboard: runtime fixes that match the bot defaults. */
"use strict";

(function () {
  var baseApplyLevelVars = applyLevelVars;
  applyLevelVars = function (text, settings) {
    var guild = (settings && settings.guild) || {};
    var safe = String(text == null ? "" : text).replace(/\{server\}/g, guild.name || "Your Server");
    return baseApplyLevelVars(safe, settings);
  };

  var baseRenderWorkspace = renderWorkspace;
  renderWorkspace = function () {
    baseRenderWorkspace();
    var settings = state.cache[state.current];
    if (!settings || !el.panels) return;

    var html = el.panels.innerHTML;
    html = html
      .replace(
        "The bot posts it as a real Discord embed, with the bot as the author.",
        "The bot posts it as a real Discord embed in the channel you pick."
      )
      .replace(
        "Use -1 for unlimited saves.",
        "Use -1 for unlimited saves, or 0 to turn saves off."
      )
      .replace(
        "Keep this as <code>{}</code> to turn auto-translate off.",
        "Saving merges these keys into the data the bot already has."
      )
      .replace(
        "Timeouts use the server default length.",
        "Timeout length grows with the warn count."
      )
      .replace(
        '<p class="pc-sub">Placeholders: <code>{user}</code>, <code>{username}</code>, <code>{level}</code>, <code>{xp}</code>, <code>{xp_needed}</code>, <code>{rank}</code>, <code>{servername}</code>.</p>',
        '<p class="pc-sub">Placeholders: <code>{user}</code>, <code>{level}</code>, <code>{xp}</code>, <code>{xp_needed}</code>, <code>{rank}</code>, <code>{server}</code>.</p>'
      );
    if (html !== el.panels.innerHTML) el.panels.innerHTML = html;

    var automod = asObject(settings.automod);
    var automodOn = automod.enabled !== false;
    var amSwitch = byId("am_enabled");
    if (amSwitch) amSwitch.checked = automodOn;

    var badWordsOn = Object.prototype.hasOwnProperty.call(automod, "bad_words")
      ? asArray(automod.bad_words).length > 0
      : true;
    var limitValue = Number(automod.mention_limit == null ? 5 : automod.mention_limit);
    var mentionOn = !(Number.isFinite(limitValue) && limitValue >= 1000000);
    var count = [
      automod.anti_spam !== false,
      automod.anti_invite !== false,
      automod.anti_links === true,
      automod.caps_filter !== false,
      badWordsOn,
      mentionOn,
    ].filter(Boolean).length;

    Array.prototype.forEach.call(el.panels.querySelectorAll("#tab-overview .tile"), function (tile) {
      var label = tile.querySelector(".tile-label");
      if (!label || label.textContent !== "AutoMod") return;
      var value = tile.querySelector(".tile-value");
      var sub = tile.querySelector(".tile-sub");
      if (value) value.textContent = automodOn ? "On" : "Off";
      if (sub) sub.textContent = count + "/6 filters enabled";
    });

    Array.prototype.forEach.call(el.panels.querySelectorAll("#tab-overview .switch-row"), function (row) {
      var name = row.querySelector("strong");
      if (!name || name.textContent !== "AutoMod") return;
      var pill = row.querySelector(".pill");
      if (!pill) return;
      pill.textContent = automodOn ? "On" : "Off";
      pill.classList.toggle("off", !automodOn);
    });

    var cfg = asObject(settings.level_up_config);
    if (["embed", "plain", "both"].indexOf(cfg.display_mode) === -1) {
      var mode = byId("lv_mode");
      if (mode) mode.value = "both";
    }

    var autoTab = el.panels.querySelector("#tab-automod");
    var wlTop = autoTab && autoTab.querySelector(".am-wl-top");
    if (wlTop && wlTop.closest) {
      var wlCard = wlTop.closest(".panel-card");
      if (wlCard && wlCard.parentElement === autoTab && autoTab.firstElementChild !== wlCard) {
        autoTab.insertBefore(wlCard, autoTab.firstElementChild);
      }
    }
    if (typeof setAutoModWhitelistModule === "function") {
      setAutoModWhitelistModule(state.amWhitelistModule || AUTOMOD_MODULES[0][0]);
    }
    switchTab(state.tab);
  };
})();
