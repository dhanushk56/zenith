/* Zenith: global Discord login.
   One session is shared by the navbar, the dashboard and the reviews page.
   OAuth is handled by the bot: /api/auth/discord -> /auth#oauth_token=... */
(function () {
  "use strict";

  const SESSION_KEY = "zenith_auth";
  const NEXT_KEY = "zenith_login_next";
  const RETURN_KEY = "zenith_login_return";
  const LEGACY_DASH_KEY = "zenith_dash";
  const LEGACY_API_KEY = "zenith_api";
  const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
  const DEFAULT_NEXT = "/reviews";

  const apiBase = () => {
    const base = window.ZENITH && window.ZENITH.apiBase;
    return String(base || "").trim().replace(/\/+$/, "");
  };
  const esc = (value) => (window.zenithEsc ? window.zenithEsc(value) : String(value == null ? "" : value));
  const ico = (name, cls) => (window.zenithIcon ? window.zenithIcon(name, cls) : "");

  const state = { user: null, token: null, loading: true };
  let resolveReady;
  const ready = new Promise((resolve) => { resolveReady = resolve; });

  /* ------------------------------------------------------------- storage */
  function readSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (!saved || !saved.token || !saved.user || !saved.user.id) return null;
      if (!saved.savedAt || Date.now() - saved.savedAt > MAX_AGE) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      const user = normalizeUser(saved.user);
      if (!user) return null;
      return { token: String(saved.token), user };
    } catch (_) {
      return null;
    }
  }

  function readLegacySession() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(LEGACY_DASH_KEY) || "null");
      if (!saved || !saved.token || saved.userId == null) return null;
      return {
        token: String(saved.token),
        user: normalizeUser({ id: saved.userId, username: saved.username || "Discord user" }),
      };
    } catch (_) {
      return null;
    }
  }

  function writeSession(token, user) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user, savedAt: Date.now() }));
    } catch (_) {}
  }

  function saveSession(token, user) {
    state.token = token;
    state.user = user;
    state.loading = false;
    writeSession(token, user);
    try {
      sessionStorage.removeItem(LEGACY_DASH_KEY);
      sessionStorage.removeItem(LEGACY_API_KEY);
    } catch (_) {}
    emit();
  }

  function clearSession() {
    state.token = null;
    state.user = null;
    state.loading = false;
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(LEGACY_DASH_KEY);
      sessionStorage.removeItem(LEGACY_API_KEY);
    } catch (_) {}
    emit();
  }

  function emit() {
    renderAccount();
    document.dispatchEvent(new CustomEvent("zenith:auth", { detail: { user: state.user } }));
  }

  /* --------------------------------------------------------------- profile */
  function normalizeUser(raw) {
    if (!raw) return null;
    const id = raw.id != null ? String(raw.id) : raw.user_id != null ? String(raw.user_id) : "";
    if (!id) return null;
    const username = String(raw.username || raw.global_name || raw.globalName || raw.name || "Discord user");
    const avatar = raw.avatar || raw.avatar_url || raw.avatarUrl || raw.userAvatar || null;
    return { id, username, avatar: avatar ? String(avatar) : null };
  }

  function avatarUrl(user) {
    if (!user) return "";
    if (user.avatar && /^https?:\/\//i.test(user.avatar)) return user.avatar;
    if (user.avatar && user.id) return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`;
    let index = 0;
    try { index = Number((BigInt(String(user.id)) >> 22n) % 6n); } catch (_) { index = 0; }
    return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
  }

  function initialOf(user) {
    const name = String((user && user.username) || "Z").trim();
    return (name.charAt(0) || "Z").toUpperCase();
  }

  /* --------------------------------------------------------------- helpers */
  function currentPage() {
    return location.pathname + location.search;
  }

  function authView() {
    return (document.body && document.body.getAttribute("data-auth-view")) || "";
  }

  function safeNext(value, fallback) {
    const fallbackValue = fallback === undefined ? DEFAULT_NEXT : fallback;
    if (typeof value !== "string" || !value.trim()) return fallbackValue;
    try {
      const url = new URL(value.trim(), location.href);
      if (url.origin !== location.origin) return fallbackValue;
      let last = url.pathname.split("/").pop() || "";
      try { last = decodeURIComponent(last); } catch (_) {}
      if (last === "auth.html" || last === "auth" || last === "login.html" || last === "login") return fallbackValue;
      return url.pathname + url.search + url.hash;
    } catch (_) {
      return fallbackValue;
    }
  }

  function nextFromQuery() {
    // The login link is plain /login. Where the visitor came from is kept in
    // sessionStorage (an old ?next= link still works too).
    try {
      const fromUrl = new URLSearchParams(location.search).get("next");
      if (fromUrl) return safeNext(fromUrl, DEFAULT_NEXT);
      return safeNext(sessionStorage.getItem(RETURN_KEY), DEFAULT_NEXT);
    } catch (_) {
      return DEFAULT_NEXT;
    }
  }

  function loginHref() {
    return "/login";
  }

  // Remember the current page when a Login link is clicked, so the address stays /login.
  document.addEventListener("click", (event) => {
    const link = event.target && event.target.closest ? event.target.closest("a.nav-login") : null;
    if (!link || authView()) return;
    try { sessionStorage.setItem(RETURN_KEY, currentPage()); } catch (_) {}
  });

  function detailFrom(data, fallback) {
    if (!data) return fallback;
    return data.detail || data.error || data.message || fallback;
  }

  async function fetchWithTimeout(url, options = {}, ms = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
      return await fetch(url, Object.assign({ cache: "no-store" }, options, { signal: controller.signal }));
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchMe(token) {
    let res;
    try {
      res = await fetchWithTimeout(apiBase() + "/api/auth/me", {
        headers: { Authorization: "Bearer " + token, Accept: "application/json" },
      });
    } catch (err) {
      if (err && err.name === "AbortError") {
        const timeout = new Error("The bot did not respond. Try again soon.");
        timeout.network = true;
        throw timeout;
      }
      const offline = new Error("Could not reach the bot. Try again soon.");
      offline.network = true;
      throw offline;
    }
    if (!res.ok) {
      let message = res.status === 401 || res.status === 403
        ? "Your Discord login could not be verified. Please try again."
        : res.status === 404
          ? "Login is not available right now."
          : "Could not verify your Discord login (" + res.status + ").";
      try { message = detailFrom(await res.json(), message); } catch (_) {}
      const error = new Error(message);
      error.status = res.status;
      throw error;
    }
    let data = null;
    try { data = await res.json(); } catch (_) {}
    const user = normalizeUser(data && data.user ? data.user : data);
    if (!user) {
      const error = new Error("Discord did not return a user profile.");
      error.status = 502;
      throw error;
    }
    return user;
  }

  /* ------------------------------------------------------------- oauth flow */
  async function startLogin(next) {
    const target = safeNext(next, currentPage());
    let data;
    try {
      const res = await fetchWithTimeout(apiBase() + "/api/status");
      if (!res.ok) {
        let message = "Login is not available right now.";
        try { message = detailFrom(await res.json(), message); } catch (_) {}
        const error = new Error(message);
        error.status = res.status;
        throw error;
      }
      data = await res.json();
    } catch (err) {
      if (err && err.status) throw err;
      if (err && err.name === "AbortError") throw new Error("The bot did not respond. Try again soon.");
      throw new Error("Could not reach the bot. Try again soon.");
    }
    if (!data || !(data.online === true || data.status === "online")) {
      throw new Error("The bot is offline or starting up. Try again soon.");
    }
    try { sessionStorage.setItem(NEXT_KEY, target); } catch (_) {}
    const returnTo = location.origin + "/auth";
    location.assign(apiBase() + "/api/auth/discord?return_to=" + encodeURIComponent(returnTo));
  }

  function logout(options = {}) {
    const token = state.token;
    const redirect = options.redirect !== false;
    clearSession();
    if (token) {
      fetch(apiBase() + "/api/auth/logout", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        keepalive: true,
        cache: "no-store",
      }).catch(() => {});
    }
    if (redirect) location.assign("/");
  }

  function apiFetch(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (state.token) headers.set("Authorization", "Bearer " + state.token);
    if (typeof options.body === "string" && !headers.has("Content-Type")) {
      // Send JSON as plain text so the Vercel body parser does not round long IDs.
      // api/bot.js changes this header to application/json before calling the bot.
      headers.set("Content-Type", "text/plain;charset=UTF-8");
    }
    return fetch(apiBase() + path, Object.assign({ cache: "no-store" }, options, { headers })).then(async (res) => {
      if (res.status === 401 && state.token) {
        let data = null;
        try { data = await res.clone().json(); } catch (_) {}
        const detail = data && (data.detail || data.error || data.message);
        if (typeof detail === "string" && /^your login expired\b/i.test(detail.trim())) clearSession();
      }
      return res;
    });
  }

  /* ------------------------------------------------------------------ nav */
  function accountDesktopHtml() {
    if (state.loading) return '<span class="account-skeleton" aria-hidden="true"></span>';
    if (!state.user) {
      return `<a class="btn btn-ghost btn-sm nav-login" href="${esc(loginHref())}">Login</a>`;
    }
    const user = state.user;
    const avatar = esc(avatarUrl(user));
    return (
      `<div class="account-menu">` +
        `<button type="button" class="account-btn" aria-haspopup="menu" aria-expanded="false" aria-label="Account menu for ${esc(user.username)}">` +
          `<img class="account-avatar" src="${avatar}" alt="">` +
          `<span class="account-name">${esc(user.username)}</span>` +
          ico("chevron-down", "account-chev") +
        `</button>` +
        `<div class="account-drop" role="menu">` +
          `<div class="account-drop-head">` +
            `<img class="account-avatar" src="${avatar}" alt="">` +
            `<div><strong>${esc(user.username)}</strong><span>Signed in with Discord</span></div>` +
          `</div>` +
          `<a href="/dashboard" role="menuitem">${ico("sliders")} Dashboard</a>` +
          `<a href="/reviews" role="menuitem">${ico("star")} Reviews</a>` +
          `<button type="button" class="account-logout" role="menuitem" data-zenith-logout>${ico("x")} Logout</button>` +
        `</div>` +
      `</div>`
    );
  }

  function accountMobileHtml() {
    if (state.loading) return '<span class="account-skeleton" aria-hidden="true"></span>';
    if (!state.user) {
      return `<a class="btn btn-ghost btn-block nav-login" href="${esc(loginHref())}">${ico("discord")} Login with Discord</a>`;
    }
    const user = state.user;
    return (
      `<div class="account-mobile-row">` +
        `<img class="account-avatar account-avatar-lg" src="${esc(avatarUrl(user))}" alt="">` +
        `<div class="account-mobile-info"><strong>${esc(user.username)}</strong><span>Signed in with Discord</span></div>` +
        `<button type="button" class="account-mobile-logout" data-zenith-logout>${ico("x")} Logout</button>` +
      `</div>`
    );
  }

  function injectNav() {
    const actions = document.querySelector(".nav-actions");
    const links = document.querySelector(".nav-links");
    if (actions && !actions.querySelector(".nav-account-desktop")) {
      const box = document.createElement("div");
      box.className = "nav-account-desktop";
      const toggle = actions.querySelector(".nav-toggle");
      actions.insertBefore(box, toggle || null);
    }
    if (links && !links.querySelector(".nav-account-mobile")) {
      const box = document.createElement("div");
      box.className = "nav-account-mobile";
      links.appendChild(box);
    }
  }

  function closeAccountMenus(except) {
    document.querySelectorAll(".account-menu.open").forEach((menu) => {
      if (menu === except) return;
      menu.classList.remove("open");
      const btn = menu.querySelector(".account-btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  }

  function wireAccountEvents() {
    document.addEventListener("click", (event) => {
      const logoutBtn = event.target.closest && event.target.closest("[data-zenith-logout]");
      if (logoutBtn) {
        event.preventDefault();
        logout();
        return;
      }
      const accountBtn = event.target.closest && event.target.closest(".account-btn");
      if (accountBtn) {
        const menu = accountBtn.closest(".account-menu");
        const open = menu.classList.toggle("open");
        accountBtn.setAttribute("aria-expanded", open ? "true" : "false");
        closeAccountMenus(menu);
        return;
      }
      if (!event.target.closest || !event.target.closest(".account-menu")) closeAccountMenus();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeAccountMenus();
    });
  }

  function renderAccount() {
    const desktop = document.querySelector(".nav-account-desktop");
    const mobile = document.querySelector(".nav-account-mobile");
    if (desktop) desktop.innerHTML = accountDesktopHtml();
    if (mobile) mobile.innerHTML = accountMobileHtml();
    // On desktop the account dropdown already has Dashboard and Reviews, so the nav hides its own copies.
    document.documentElement.classList.toggle("is-signed-in", !!state.user);
  }

  /* ----------------------------------------------------------- login pages */
  function wireLoginView() {
    const btn = document.getElementById("loginDiscordBtn");
    const errEl = document.getElementById("loginError");
    const showError = (message) => {
      if (!errEl) return;
      errEl.textContent = message || "";
      errEl.classList.toggle("show", !!message);
    };
    let errorCode = "";
    try { errorCode = new URLSearchParams(location.search).get("error") || ""; } catch (_) {}
    if (errorCode === "auth_failed") showError("Discord sign-in failed. Please try again.");
    else if (errorCode) showError("Please sign in to continue.");

    if (!btn) return;
    btn.addEventListener("click", async () => {
      showError("");
      const original = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = "Connecting…";
      try {
        await startLogin(nextFromQuery());
      } catch (err) {
        showError((err && err.message) || "Could not start Discord login. Try again.");
        btn.disabled = false;
        btn.innerHTML = original;
      }
    });
  }

  function callbackErrorText(code) {
    const value = String(code || "").toLowerCase();
    if (value === "access_denied" || value === "cancelled" || value === "canceled") return "Discord sign-in was cancelled.";
    return "Discord sign-in failed. Please try again.";
  }

  async function handleCallback() {
    state.loading = false;
    const titleEl = document.querySelector(".login-title");
    const statusEl = document.getElementById("authStatus");
    const errEl = document.getElementById("authError");
    const retryEl = document.getElementById("authRetry");
    const spinner = document.querySelector(".auth-spinner");
    const showError = (message, title) => {
      if (titleEl) titleEl.textContent = title || "Couldn't sign you in";
      if (statusEl) statusEl.textContent = "Sign-in did not finish.";
      if (errEl) {
        errEl.textContent = message;
        errEl.classList.add("show");
      }
      if (retryEl) retryEl.hidden = false;
      if (spinner) spinner.hidden = true;
    };

    let params;
    try { params = new URLSearchParams(location.hash.replace(/^#/, "")); } catch (_) { params = new URLSearchParams(); }
    const token = params.get("oauth_token");
    const oauthError = params.get("oauth_error");
    try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {}

    if (oauthError) {
      const value = String(oauthError).toLowerCase();
      const cancelled = value === "access_denied" || value === "cancelled" || value === "canceled";
      showError(callbackErrorText(oauthError), cancelled ? "Sign-in cancelled" : "Couldn't sign you in");
      renderAccount();
      resolveReady();
      return;
    }
    if (!token) {
      showError("No sign-in response was found. Please start again from the login page.");
      renderAccount();
      resolveReady();
      return;
    }

    try {
      if (statusEl) statusEl.textContent = "Verifying your Discord account…";
      const user = await fetchMe(token);
      saveSession(token, user);
      let next = DEFAULT_NEXT;
      try {
        next = safeNext(sessionStorage.getItem(NEXT_KEY), DEFAULT_NEXT);
        sessionStorage.removeItem(NEXT_KEY);
      } catch (_) {}
      if (statusEl) statusEl.textContent = "Login complete. Opening your page…";
      location.replace(next);
    } catch (err) {
      showError((err && err.message) || "Could not verify your Discord login. Please try again.");
      renderAccount();
    } finally {
      resolveReady();
    }
  }

  async function validateStored(token) {
    try {
      const user = await fetchMe(token);
      if (state.token !== token) return;
      state.user = user;
      writeSession(token, user);
      renderAccount();
      document.dispatchEvent(new CustomEvent("zenith:auth", { detail: { user } }));
    } catch (err) {
      if ((err && (err.status === 401 || err.status === 403)) && state.token === token) {
        clearSession();
      }
    }
  }

  /* ------------------------------------------------------------------ boot */
  function init() {
    injectNav();
    wireAccountEvents();
    renderAccount();

    const view = authView();
    if (view === "callback") {
      handleCallback();
      return;
    }
    if (view === "login") wireLoginView();

    let stored = readSession();
    if (!stored) {
      const legacy = readLegacySession();
      if (legacy) {
        saveSession(legacy.token, legacy.user);
        stored = legacy;
      }
    }

    if (!stored) {
      state.loading = false;
      renderAccount();
      resolveReady();
      return;
    }

    state.token = stored.token;
    state.user = stored.user;
    state.loading = false;
    renderAccount();
    validateStored(stored.token).then(() => {
      if (view === "login" && state.user) {
        location.replace(nextFromQuery());
        return;
      }
      resolveReady();
    });
  }

  window.addEventListener("storage", (event) => {
    if (event.key !== SESSION_KEY) return;
    const stored = readSession();
    if (stored) {
      state.token = stored.token;
      state.user = stored.user;
      state.loading = false;
      renderAccount();
      document.dispatchEvent(new CustomEvent("zenith:auth", { detail: { user: state.user } }));
    } else if (state.token || state.user) {
      state.token = null;
      state.user = null;
      renderAccount();
      document.dispatchEvent(new CustomEvent("zenith:auth", { detail: { user: null } }));
    }
  });

  window.ZenithAuth = {
    ready,
    apiBase: apiBase(),
    get user() { return state.user; },
    get token() { return state.token; },
    startLogin,
    logout,
    apiFetch,
    avatarUrl,
    initialOf,
    loginHref,
    safeNext,
    onChange(callback) {
      if (typeof callback !== "function") return () => {};
      const handler = (event) => callback(event.detail ? event.detail.user : state.user);
      document.addEventListener("zenith:auth", handler);
      return () => document.removeEventListener("zenith:auth", handler);
    },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
