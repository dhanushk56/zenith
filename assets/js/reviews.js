/* Zenith: reviews page. Uses the site-wide Discord login (ZenithAuth) and the bot's /api/reviews. */
(function () {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = window.zenithEsc || ((value) => String(value == null ? "" : value));
  const icon = (name, cls = "") => (window.zenithIcon ? window.zenithIcon(name, cls) : "");
  const auth = window.ZenithAuth;

  const el = {
    score: $("#revScore"),
    stars: $("#revStars"),
    bars: $("#revBars"),
    count: $("#revCount"),
    list: $("#reviewList"),
    form: $("#reviewForm"),
    prompt: $("#revLoginPrompt"),
    text: $("#revText"),
    picker: $("#starPicker"),
    submit: $("#revSubmit"),
    error: $("#revError"),
    note: $("#revNote"),
    posting: $("#revPosting"),
  };
  if (!el.list || !el.form) return;

  let rating = 5;
  let reviews = [];
  let loadError = "";
  let loaded = false;

  /* --------------------------------------------------------------- helpers */
  function starsHtml(value, size = "") {
    let html = "";
    for (let i = 1; i <= 5; i++) {
      html += `<svg class="ico ${i <= value ? "" : "off"} ${size}" aria-hidden="true"><use href="/assets/img/icons.svg#star-fill"></use></svg>`;
    }
    return html;
  }

  function timeAgo(value) {
    let then = 0;
    if (typeof value === "number") then = value < 1e12 ? value * 1000 : value;
    else if (typeof value === "string" && value) {
      const numeric = Number(value);
      then = Number.isFinite(numeric) ? (numeric < 1e12 ? numeric * 1000 : numeric) : Date.parse(value);
    }
    if (!Number.isFinite(then) || then <= 0) return "just now";
    const sec = Math.max(1, Math.floor((Date.now() - then) / 1000));
    const steps = [
      [31536000, "year"],
      [2592000, "month"],
      [604800, "week"],
      [86400, "day"],
      [3600, "hour"],
      [60, "minute"],
    ];
    for (const [size, label] of steps) {
      if (sec >= size) {
        const n = Math.floor(sec / size);
        return `${n} ${label}${n === 1 ? "" : "s"} ago`;
      }
    }
    return sec < 60 ? "just now" : `${sec} seconds ago`;
  }

  function currentUser() {
    return auth && auth.user ? auth.user : null;
  }

  function setError(message) {
    el.error.textContent = message || "";
    el.error.classList.toggle("show", !!message);
  }

  function setNote(message) {
    if (el.note) el.note.textContent = message || "";
  }

  function errorMessage(data, fallback) {
    if (!data) return fallback;
    return data.detail || data.error || data.message || fallback;
  }

  async function readError(res, fallback) {
    let message = fallback;
    try { message = errorMessage(await res.json(), fallback); } catch (_) {}
    return new Error(message);
  }

  /* -------------------------------------------------------------- rendering */
  function renderSummary() {
    const total = reviews.length;
    const sum = reviews.reduce((acc, review) => acc + (Number(review.rating) || 0), 0);
    const avg = total ? sum / total : 0;
    el.score.innerHTML = `<strong>${total ? avg.toFixed(1) : "0.0"}</strong><span>/ 5</span>`;
    el.stars.innerHTML = starsHtml(total ? Math.round(avg) : 0);

    const distribution = [0, 0, 0, 0, 0];
    reviews.forEach((review) => {
      const score = Math.round(Number(review.rating) || 0);
      if (score >= 1 && score <= 5) distribution[score - 1] += 1;
    });
    el.bars.innerHTML = [5, 4, 3, 2, 1]
      .map((star) => {
        const count = distribution[star - 1];
        const pct = total ? Math.round((count / total) * 100) : 0;
        return `<div class="rev-bar-row"><span>${star} ★</span><span class="rev-bar"><i style="width:${pct}%"></i></span><span>${count}</span></div>`;
      })
      .join("");
    el.count.innerHTML = `<strong>${total}</strong> review${total === 1 ? "" : "s"}`;
  }

  function reviewAvatar(review) {
    const name = String(review.username || "Member");
    const userId = review.userId != null ? String(review.userId) : review.user_id != null ? String(review.user_id) : "";
    const raw = review.userAvatar || review.avatar || review.avatar_url || review.avatarUrl || null;
    const initial = name.trim().slice(0, 1).toUpperCase() || "M";
    if (raw && auth && auth.avatarUrl) {
      return `<img src="${esc(auth.avatarUrl({ id: userId, avatar: raw }))}" alt="">`;
    }
    return esc(initial);
  }

  function normalizeReview(raw, user, fallbackRating, fallbackText) {
    const source = raw && typeof raw === "object" ? raw : {};
    const userId =
      source.userId != null
        ? String(source.userId)
        : source.user_id != null
          ? String(source.user_id)
          : user
            ? String(user.id)
            : "";
    return Object.assign({}, source, {
      userId,
      username: source.username || (user && user.username) || "Member",
      userAvatar: source.userAvatar || source.avatar || source.avatar_url || source.avatarUrl || (user && user.avatar) || null,
      rating: Number(source.rating || fallbackRating) || 0,
      text: source.text != null ? source.text : fallbackText || "",
      createdAt: source.createdAt || source.created_at || Date.now(),
    });
  }

  function canDeleteReview(review, user) {
    if (!user || String(review.userId || "") !== String(user.id)) return false;
    const created = Number(review.createdAt);
    if (!Number.isFinite(created) || created <= 0) return false;
    const createdMs = created < 1e12 ? created * 1000 : created;
    return Date.now() - createdMs <= 3 * 24 * 60 * 60 * 1000;
  }

  function renderReplies(review, user) {
    const replies = Array.isArray(review.replies) ? review.replies : [];
    const list = replies.map((reply) => {
      const username = String(reply.username || "Member");
      return (
        `<div class="review-reply">` +
          `<div class="review-reply-head"><strong>${esc(username)}</strong><small>${esc(timeAgo(reply.createdAt || reply.created_at))}</small></div>` +
          `<p>${esc(reply.text || "")}</p>` +
        "</div>"
      );
    }).join("");
    const replyForm = user
      ? `<form class="review-reply-form" data-review-reply="${esc(review.id)}">` +
          `<label class="sr-only" for="review-reply-${esc(review.id)}">Reply to ${esc(review.username || "this review")}</label>` +
          `<textarea id="review-reply-${esc(review.id)}" name="reply" maxlength="800" placeholder="Write a reply…" required></textarea>` +
          `<button type="submit" class="btn btn-ghost btn-sm">${icon("send")} Reply</button>` +
        "</form>"
      : '<p class="review-reply-login"><a href="/login?next=reviews">Sign in</a> to reply.</p>';
    return (
      `<div class="review-replies">` +
        `<h4>${icon("message")} Replies${replies.length ? ` (${replies.length})` : ""}</h4>` +
        (list || '<p class="review-reply-empty">No replies yet.</p>') +
        replyForm +
      "</div>"
    );
  }

  function renderList() {
    if (!loaded) {
      el.list.innerHTML = '<div class="review-empty"><strong>Loading reviews…</strong><span>Fetching the latest ratings from the bot.</span></div>';
      return;
    }
    if (loadError && !reviews.length) {
      el.list.innerHTML =
        `<div class="review-empty"><strong>Reviews are not available right now.</strong>` +
        `<span>${esc(loadError)}</span></div>`;
      return;
    }
    if (!reviews.length) {
      const signedIn = !!currentUser();
      el.list.innerHTML =
        `<div class="review-empty"><strong>No reviews yet.</strong>` +
        `<span>${signedIn ? "Be the first to share how Zenith works for your server. Use the form to leave a rating." : "Be the first to share how Zenith works for your server. Sign in with Discord and leave a rating."}</span></div>`;
      return;
    }
    el.list.innerHTML = reviews
      .map((review) => {
        const name = String(review.username || "Member");
        const when = review.createdAt ? timeAgo(review.createdAt) : "";
        const score = Math.round(Number(review.rating) || 0);
        const user = currentUser();
        const deleteButton = canDeleteReview(review, user)
          ? `<button type="button" class="btn btn-ghost btn-sm review-delete" data-review-delete="${esc(review.id)}">${icon("x")} Delete</button>`
          : "";
        return (
          `<article class="review-card">` +
            `<div class="review-head">` +
              `<span class="review-avatar">${reviewAvatar(review)}</span>` +
              `<div class="review-meta"><strong>${esc(name)}</strong><small>${esc(when)}</small></div>` +
              `<span class="rev-stars" aria-label="${Number(review.rating) || 0} out of 5 stars">${starsHtml(score)}</span>` +
            `</div>` +
            (review.text ? `<p class="review-text">${esc(review.text)}</p>` : "") +
            (deleteButton ? `<div class="review-actions">${deleteButton}</div>` : "") +
            renderReplies(review, user) +
          `</article>`
        );
      })
      .join("");
  }

  function renderAll() {
    renderSummary();
    renderList();
  }

  function renderPosting() {
    if (!el.posting) return;
    const user = currentUser();
    if (!user) {
      el.posting.innerHTML = "";
      return;
    }
    const name = String(user.username || "Discord user");
    const initial = name.trim().slice(0, 1).toUpperCase() || "D";
    const avatar =
      auth && auth.avatarUrl
        ? `<img src="${esc(auth.avatarUrl(user))}" alt="">`
        : `<span class="rev-posting-initial">${esc(initial)}</span>`;
    el.posting.innerHTML = `<span class="rev-posting-label">Posting as</span>${avatar}<strong>${esc(name)}</strong>`;
  }

  function renderAuth() {
    const signedIn = !!currentUser();
    if (el.prompt) el.prompt.hidden = signedIn;
    el.form.hidden = !signedIn;
    renderPosting();
    if (!signedIn) setError("");
  }

  /* ------------------------------------------------------------ star picker */
  function paintPicker() {
    Array.from(el.picker.querySelectorAll(".star-btn")).forEach((button, index) => {
      button.classList.toggle("on", index < rating);
      button.setAttribute("aria-pressed", index + 1 === rating ? "true" : "false");
    });
  }

  function buildPicker() {
    el.picker.innerHTML = "";
    for (let i = 1; i <= 5; i++) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "star-btn";
      button.dataset.value = String(i);
      button.setAttribute("aria-label", `Rate ${i} star${i === 1 ? "" : "s"}`);
      button.innerHTML = '<svg class="ico" aria-hidden="true"><use href="/assets/img/icons.svg#star-fill"></use></svg>';
      button.addEventListener("click", () => {
        rating = i;
        paintPicker();
      });
      el.picker.appendChild(button);
    }
    paintPicker();
  }

  /* --------------------------------------------------------------- loading */
  async function loadReviews() {
    loaded = false;
    loadError = "";
    renderList();
    try {
      const base = (auth && auth.apiBase) || "";
      let res = await fetch(base + "/api/reviews", { cache: "no-store" });
      if ((res.status === 401 || res.status === 403) && currentUser() && auth) {
        res = await auth.apiFetch("/api/reviews");
      }
      if (!res.ok) throw await readError(res, `Could not load reviews (${res.status}).`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("The reviews endpoint returned an unexpected response.");
      reviews = data.map((review) => normalizeReview(review));
      loadError = "";
      setNote("");
    } catch (error) {
      reviews = [];
      loadError = (error && error.message) || "Please try again later.";
      setNote(loadError);
    } finally {
      loaded = true;
      renderAll();
    }
  }

  async function deleteReview(button) {
    const reviewId = button.dataset.reviewDelete;
    const user = currentUser();
    if (!reviewId || !user || !auth) return;
    if (!window.confirm("Delete your review? This cannot be undone.")) return;
    button.disabled = true;
    try {
      const res = await auth.apiFetch(`/api/reviews/${encodeURIComponent(reviewId)}?user_id=${encodeURIComponent(user.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw await readError(res, `Could not delete the review (${res.status}).`);
      reviews = reviews.filter((review) => String(review.id) !== String(reviewId));
      renderAll();
      if (window.zenithToast) window.zenithToast("Review deleted.", "ok");
    } catch (error) {
      button.disabled = false;
      const message = (error && error.message) || "Could not delete the review.";
      if (window.zenithToast) window.zenithToast(message, "err");
      else setNote(message);
    }
  }

  async function submitReply(form) {
    const reviewId = form.dataset.reviewReply;
    const input = form.elements.reply;
    const text = String(input && input.value || "").trim();
    const user = currentUser();
    if (!reviewId || !user || !auth) return;
    if (!text) {
      if (input) input.focus();
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    const original = button ? button.innerHTML : "";
    if (button) {
      button.disabled = true;
      button.textContent = "Sending…";
    }
    try {
      const res = await auth.apiFetch(`/api/reviews/${encodeURIComponent(reviewId)}/reply`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw await readError(res, `Could not post your reply (${res.status}).`);
      const reply = await res.json();
      const review = reviews.find((item) => String(item.id) === String(reviewId));
      if (review) {
        if (!Array.isArray(review.replies)) review.replies = [];
        review.replies.push(reply);
        renderAll();
      }
      if (window.zenithToast) window.zenithToast("Reply posted.", "ok");
    } catch (error) {
      const message = (error && error.message) || "Could not post your reply.";
      if (window.zenithToast) window.zenithToast(message, "err");
      else setNote(message);
    } finally {
      if (button && button.isConnected) {
        button.disabled = false;
        button.innerHTML = original;
      }
    }
  }

  el.list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-review-delete]");
    if (button) deleteReview(button);
  });
  el.list.addEventListener("submit", (event) => {
    const form = event.target.closest("form[data-review-reply]");
    if (!form) return;
    event.preventDefault();
    submitReply(form);
  });

  /* ---------------------------------------------------------------- submit */
  el.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setError("");
    const user = currentUser();
    if (!user) {
      renderAuth();
      return;
    }
    const text = el.text.value.trim();
    if (!rating || rating < 1 || rating > 5) {
      setError("Pick a rating from 1 to 5 stars.");
      return;
    }
    if (rating < 3 && !text) {
      setError("Please write a short review when your rating is under 3 stars.");
      return;
    }

    const original = el.submit.innerHTML;
    el.submit.disabled = true;
    el.submit.textContent = "Posting…";
    setNote("");
    try {
      const payload = {
        user_id: String(user.id),
        username: user.username,
        avatar: user.avatar || null,
        rating,
        text,
      };
      const res = await auth.apiFetch("/api/reviews", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const fallback = res.status === 401
          ? "Your Discord login expired. Sign in again."
          : `Could not post the review (${res.status}).`;
        throw await readError(res, fallback);
      }
      let saved = null;
      try { saved = await res.json(); } catch (_) {}
      const review = normalizeReview(saved && saved.review ? saved.review : saved, user, rating, text);
      reviews.unshift(review);
      loadError = "";
      el.text.value = "";
      rating = 5;
      paintPicker();
      loaded = true;
      renderAll();
      if (window.zenithToast) window.zenithToast("Review posted.", "ok");
      if (!auth.user) renderAuth();
    } catch (error) {
      setError((error && error.message) || "Could not post the review.");
      if (!currentUser()) renderAuth();
    } finally {
      el.submit.disabled = false;
      el.submit.innerHTML = original;
    }
  });

  /* ------------------------------------------------------------------ boot */
  buildPicker();
  renderAuth();
  loaded = false;
  renderAll();

  function boot() {
    renderAuth();
    loadReviews();
  }

  if (auth) {
    auth.ready.then(() => {
      boot();
      if (auth.onChange) {
        auth.onChange((user) => {
          renderAuth();
          if (!user) setError("");
          loadReviews();
        });
      }
    });
  } else {
    boot();
  }
})();
