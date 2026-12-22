/* Zenith — commands browser (search, category filter, show more) */
(function () {
  "use strict";

  const PAGE_SIZE = 48;
  const commands = window.ZENITH_COMMANDS || [];
  const categories = window.ZENITH_CATEGORIES || [];
  const prefix = (window.ZENITH && window.ZENITH.prefix) || "!!";

  const state = { category: "All", query: "", limit: PAGE_SIZE };

  const el = {
    search: document.getElementById("cmdSearch"),
    chips: document.getElementById("cmdChips"),
    list: document.getElementById("cmdList"),
    meta: document.getElementById("cmdMeta"),
    more: document.getElementById("cmdMore"),
  };
  if (!el.list) return;

  const counts = {};
  categories.forEach((c) => { counts[c] = 0; });
  commands.forEach((cmd) => { counts[cmd.c] = (counts[cmd.c] || 0) + 1; });

  function buildChips() {
    const all = [["All", commands.length]].concat(categories.map((c) => [c, counts[c] || 0]));
    el.chips.innerHTML = all.map(([name, count]) => (
      `<button type="button" class="chip${name === state.category ? " active" : ""}" data-cat="${window.zenithEsc(name)}" aria-pressed="${name === state.category}">` +
      `${window.zenithEsc(name)}<span class="chip-count">${count}</span></button>`
    )).join("");
  }

  function matches(cmd) {
    if (state.category !== "All" && cmd.c !== state.category) return false;
    const q = state.query.trim().toLowerCase();
    if (!q) return true;
    const hay = `${cmd.n} ${cmd.d} ${cmd.c} ${cmd.p || ""} ${prefix}${cmd.p || ""}`.toLowerCase();
    return q.split(/\s+/).every((token) => hay.includes(token));
  }

  function rowHtml(cmd) {
    const name = window.zenithEsc(cmd.n);
    const prefixChip = cmd.p
      ? `<span class="cmd-prefix" title="Prefix command"><em>${window.zenithEsc(prefix)}</em>${window.zenithEsc(cmd.p)}</span>`
      : "";
    return (
      `<article class="cmd-row">` +
        `<div class="cmd-id">` +
          `<span class="cmd-name"><span class="slash">/</span>${name}</span>` +
          prefixChip +
        `</div>` +
        `<span class="cmd-cat">${window.zenithEsc(cmd.c)}</span>` +
        `<p class="cmd-desc">${window.zenithEsc(cmd.d || "No description.")}</p>` +
      `</article>`
    );
  }

  function render() {
    const filtered = commands.filter(matches);
    const visible = filtered.slice(0, state.limit);

    if (!filtered.length) {
      el.list.innerHTML =
        `<div class="cmd-empty"><strong>No commands match your search.</strong>` +
        `<span>Try a different word, or pick another category above.</span></div>`;
    } else {
      el.list.innerHTML = visible.map(rowHtml).join("");
    }

    const total = commands.length;
    const filterBits = [];
    if (state.category !== "All") filterBits.push(state.category);
    if (state.query.trim()) filterBits.push(`“${state.query.trim()}”`);
    el.meta.innerHTML =
      `<span>Showing <strong>${filtered.length}</strong> of <strong>${total}</strong> commands` +
      (filterBits.length ? ` · ${window.zenithEsc(filterBits.join(" · "))}` : "") +
      `</span>` +
      `<span>Default prefix <strong>${window.zenithEsc(prefix)}</strong> · slash commands shown as <strong>/name</strong></span>`;

    const remaining = filtered.length - visible.length;
    if (remaining > 0) {
      el.more.hidden = false;
      el.more.innerHTML = `<button type="button" class="btn btn-ghost" id="cmdMoreBtn">Show ${Math.min(remaining, PAGE_SIZE)} more <span style="opacity:.6">(${remaining} left)</span></button>`;
      document.getElementById("cmdMoreBtn").addEventListener("click", () => {
        state.limit += PAGE_SIZE;
        render();
      });
    } else {
      el.more.hidden = true;
      el.more.innerHTML = "";
    }

    document.querySelectorAll("#cmdChips .chip").forEach((chip) => {
      const active = chip.dataset.cat === state.category;
      chip.classList.toggle("active", active);
      chip.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  buildChips();

  el.chips.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.category = chip.dataset.cat;
    state.limit = PAGE_SIZE;
    render();
  });

  if (el.search) {
    el.search.addEventListener("input", () => {
      state.query = el.search.value;
      state.limit = PAGE_SIZE;
      render();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && document.activeElement !== el.search && !/input|textarea|select/i.test((document.activeElement || {}).tagName || "")) {
        e.preventDefault();
        el.search.focus();
      }
      if (e.key === "Escape" && document.activeElement === el.search && el.search.value) {
        el.search.value = "";
        state.query = "";
        state.limit = PAGE_SIZE;
        render();
      }
    });
  }

  render();
})();
