/* Zenith — shared site behaviour (nav, reveal, stats, toasts) */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const cfg = window.ZENITH || {};

  window.zenithIcon = (name, cls = "") =>
    `<svg class="ico ${cls}" aria-hidden="true"><use href="assets/img/icons.svg#${name}"></use></svg>`;

  window.zenithEsc = (value) =>
    String(value == null ? "" : value).replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));

  const onReady = (fn) => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  };

  /* ---------------------------------------------------------------- toasts */
  function toast(message, type = "") {
    let wrap = $(".toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "toast-wrap";
      wrap.setAttribute("role", "status");
      wrap.setAttribute("aria-live", "polite");
      document.body.appendChild(wrap);
    }
    const icon = type === "ok" ? "check-circle" : type === "err" ? "alert" : "sparkle";
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.innerHTML = zenithIcon(icon) + "<span></span>";
    el.lastElementChild.textContent = message;
    wrap.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 300);
    }, 4200);
  }
  window.zenithToast = toast;

  /* --------------------------------------------------------------- helpers */
  window.zenithApiBase = function () {
    let base = (cfg.apiBase || "").trim();
    if (!base) {
      try { base = sessionStorage.getItem("zenith_api") || ""; } catch (_) { base = ""; }
    }
    return base.replace(/\/+$/, "");
  };

  /* ------------------------------------------------------------------- nav */
  function initNav() {
    const nav = $("#siteNav");
    if (!nav) return;
    const toggle = $("#navToggle");
    const drop = $(".nav-drop");
    const dropBtn = $(".nav-drop-btn");

    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const closeMobile = () => {
      nav.classList.remove("open");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    };

    if (toggle) {
      toggle.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    if (dropBtn && drop) {
      dropBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = drop.classList.toggle("open");
        dropBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    document.addEventListener("click", (e) => {
      if (drop && !drop.contains(e.target)) {
        drop.classList.remove("open");
        if (dropBtn) dropBtn.setAttribute("aria-expanded", "false");
      }
      if (nav.classList.contains("open") && !nav.contains(e.target)) closeMobile();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMobile();
        if (drop) drop.classList.remove("open");
        if (dropBtn) dropBtn.setAttribute("aria-expanded", "false");
      }
    });
    $$(".nav-links a").forEach((a) => a.addEventListener("click", closeMobile));
  }

  /* ---------------------------------------------------------------- reveal */
  function initReveal() {
    const items = $$(".reveal");
    if (!items.length) return;
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach((el) => io.observe(el));
  }

  /* ----------------------------------------------------------------- stats */
  const formatNumber = (n) => {
    const num = Number(n);
    return Number.isFinite(num) ? num.toLocaleString("en-US") : "0";
  };

  function animateNumber(el, target) {
    const start = performance.now();
    const duration = 550;
    const end = Number(target);
    if (!Number.isFinite(end) || end <= 0) { el.textContent = formatNumber(end); return; }
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatNumber(Math.round(end * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  async function refreshStats() {
    $$("[data-command-count]").forEach((el) => {
      el.textContent = String((window.ZENITH_COMMANDS || []).length);
    });

    const pills = $$("[data-status-pill]");
    const setPill = (text, online) => {
      pills.forEach((pill) => {
        pill.classList.toggle("online", online === true);
        const label = pill.querySelector("span");
        if (label) label.textContent = text;
      });
    };
    const setStat = (key, value) => {
      $$(`[data-stat="${key}"]`).forEach((el) => {
        if (typeof value === "number") animateNumber(el, value);
        else el.textContent = value;
      });
    };

    const base = zenithApiBase();
    if (!base) {
      setPill("Bot status unavailable", null);
      return;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch(base + "/api/status", { signal: ctrl.signal, cache: "no-store" });
      if (!res.ok) throw new Error("status " + res.status);
      const data = await res.json();
      if (data && data.online) {
        setStat("servers", data.servers || 0);
        setStat("users", data.users || 0);
        setStat("uptime", data.uptime || "0s");
        setPill("Bot online", true);
      } else {
        setPill("Bot offline", false);
      }
    } catch (_) {
      setPill("Bot status unavailable", null);
    } finally {
      clearTimeout(timer);
    }
  }

  onReady(() => {
    initNav();
    initReveal();
    $$("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });
    refreshStats();
    document.addEventListener("zenith:refresh-stats", refreshStats);
  });
})();
