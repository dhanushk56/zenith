/* Zenith — reviews page (demo storage in localStorage, or the bot's /api/reviews when connected) */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const esc = window.zenithEsc;
  const DEMO_KEY = "zenith_reviews_demo";

  const el = {
    score: $("#revScore"), stars: $("#revStars"), bars: $("#revBars"), count: $("#revCount"),
    list: $("#reviewList"), form: $("#reviewForm"), name: $("#revName"), text: $("#revText"),
    picker: $("#starPicker"), submit: $("#revSubmit"), error: $("#revError"), note: $("#revNote"),
  };
  if (!el.list || !el.form) return;

  let rating = 5;
  let reviews = [];
  let remote = null; // {base, token, userId} when a dashboard session is active

  /* --------------------------------------------------------------- helpers */
  function starsHtml(value, size = "") {
    let html = "";
    for (let i = 1; i <= 5; i++) {
      html += `<svg class="ico ${i <= value ? "" : "off"} ${size}" aria-hidden="true"><use href="/assets/img/icons.svg#star-fill"></use></svg>`;
    }
    return html;
  }
  function timeAgo(ts) {
    const then = Number(ts) || 0;
    if (!then) return "just now";
    const sec = Math.max(1, Math.floor((Date.now() - then) / 1000));
    const steps = [[31536000, "year"], [2592000, "month"], [604800, "week"], [86400, "day"], [3600, "hour"], [60, "minute"]];
    for (const [size, label] of steps) {
      if (sec >= size) {
        const n = Math.floor(sec / size);
        return `${n} ${label}${n === 1 ? "" : "s"} ago`;
      }
    }
    return sec < 60 ? "just now" : `${sec} seconds ago`;
  }
  function readDemo() {
    try {
      const raw = JSON.parse(localStorage.getItem(DEMO_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) { return []; }
  }
  function writeDemo(list) {
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(list.slice(0, 50))); } catch (_) {}
  }
  function demoSession() {
    try {
      const saved = JSON.parse(sessionStorage.getItem("zenith_dash") || "null");
      if (saved && saved.token && saved.userId) return saved;
    } catch (_) {}
    return null;
  }

  /* -------------------------------------------------------------- rendering */
  function renderSummary() {
    const total = reviews.length;
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const avg = total ? sum / total : 0;
    el.score.innerHTML = `<strong>${total ? avg.toFixed(1) : "0.0"}</strong><span>/ 5</span>`;
    const rounded = Math.round(avg);
    el.stars.innerHTML = starsHtml(total ? rounded : 0);
    const dist = [0, 0, 0, 0, 0];
    reviews.forEach((r) => { const v = Math.round(Number(r.rating) || 0); if (v >= 1 && v <= 5) dist[v - 1] += 1; });
    el.bars.innerHTML = [5, 4, 3, 2, 1].map((star) => {
      const n = dist[star - 1];
      const pct = total ? Math.round((n / total) * 100) : 0;
      return `<div class="rev-bar-row"><span>${star} ★</span><span class="rev-bar"><i style="width:${pct}%"></i></span><span>${n}</span></div>`;
    }).join("");
    el.count.innerHTML = `<strong>${total}</strong> review${total === 1 ? "" : "s"}${remote ? " from the bot API" : " in this browser"}`;
  }

  function renderList() {
    if (!reviews.length) {
      el.list.innerHTML =
        `<div class="review-empty"><strong>No reviews yet.</strong>` +
        `<span>Be the first to share how Zenith works for your server. Use the form to leave a rating.</span></div>`;
      return;
    }
    el.list.innerHTML = reviews.map((r) => {
      const name = String(r.username || "Member");
      const initial = name.trim().slice(0, 1).toUpperCase() || "M";
      const avatar = r.userAvatar ? `<img src="${esc(r.userAvatar)}" alt="">` : esc(initial);
      const when = r.createdAt ? timeAgo(r.createdAt) : "";
      return (
        `<article class="review-card">` +
          `<div class="review-head">` +
            `<span class="review-avatar">${avatar}</span>` +
            `<div class="review-meta"><strong>${esc(name)}</strong><small>${esc(when)}</small></div>` +
            `<span class="rev-stars" aria-label="${Number(r.rating) || 0} out of 5 stars">${starsHtml(Math.round(Number(r.rating) || 0))}</span>` +
          `</div>` +
          (r.text ? `<p class="review-text">${esc(r.text)}</p>` : "") +
        `</article>`
      );
    }).join("");
  }

  function renderAll() {
    renderSummary();
    renderList();
  }

  /* --------------------------------------------------------------- star picker */
  function paintPicker() {
    Array.from(el.picker.querySelectorAll(".star-btn")).forEach((btn, idx) => {
      btn.classList.toggle("on", idx < rating);
      btn.setAttribute("aria-pressed", idx + 1 === rating ? "true" : "false");
    });
  }
  function buildPicker() {
    el.picker.innerHTML = "";
    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "star-btn";
      btn.dataset.value = String(i);
      btn.setAttribute("aria-label", `Rate ${i} star${i === 1 ? "" : "s"}`);
      btn.innerHTML = `<svg class="ico" aria-hidden="true"><use href="/assets/img/icons.svg#star-fill"></use></svg>`;
      btn.addEventListener("click", () => { rating = i; paintPicker(); });
      el.picker.appendChild(btn);
    }
    paintPicker();
  }

  function setError(msg) {
    el.error.textContent = msg || "";
    el.error.classList.toggle("show", !!msg);
  }

  /* ------------------------------------------------------------------- submit */
  el.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setError("");
    const username = el.name.value.trim();
    const text = el.text.value.trim();
    if (username.length < 2) return setError("Enter a display name with at least 2 characters.");
    if (!rating || rating < 1 || rating > 5) return setError("Pick a rating from 1 to 5 stars.");
    if (rating < 3 && !text) return setError("Please write a short review when your rating is under 3 stars.");

    const old = el.submit.innerHTML;
    el.submit.disabled = true;
    el.submit.textContent = "Posting…";
    try {
      if (remote) {
        const review = {
          user_id: String(remote.userId), username, rating,
          text, avatar: null,
        };
        const res = await fetch((remote.base || "") + "/api/reviews", {
          method: "POST",
          headers: { "content-type": "application/json", Authorization: "Bearer " + remote.token },
          body: JSON.stringify(review),
        });
        if (!res.ok) {
          let detail = "Could not post the review (" + res.status + ").";
          try { detail = (await res.json()).detail || detail; } catch (_) {}
          throw new Error(detail);
        }
        const saved = await res.json();
        reviews.unshift(saved);
        window.zenithToast("Review posted to the bot API.", "ok");
      } else {
        const review = {
          id: "local-" + Date.now(), userId: "local", username, userAvatar: null,
          rating, text, createdAt: Date.now(),
        };
        reviews.unshift(review);
        writeDemo(reviews);
        window.zenithToast("Review saved in this browser (demo mode).", "ok");
      }
      el.text.value = "";
      renderAll();
    } catch (err) {
      setError(err.message || "Could not post the review.");
    } finally {
      el.submit.disabled = false;
      el.submit.innerHTML = old;
    }
  });

  /* --------------------------------------------------------------------- boot */
  async function boot() {
    buildPicker();
    const saved = demoSession();
    if (saved) {
      try {
        const res = await fetch((saved.base || "") + "/api/reviews", { headers: { Authorization: "Bearer " + saved.token } });
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list)) {
            remote = saved;
            reviews = list;
            el.note.textContent = "Reviews load from and save to your bot's /api/reviews endpoint.";
            renderAll();
            return;
          }
        }
      } catch (_) { /* fall through to demo mode */ }
    }
    reviews = readDemo();
    el.note.textContent = "Demo mode: reviews are stored in this browser only. Sign in on the Dashboard page to share reviews through your bot.";
    renderAll();
  }

  boot();
})();
