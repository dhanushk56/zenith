'use strict';
// Page: /commands
module.exports = {
  title: "Commands — Zenith",
  description: "Browse every Zenith command: moderation, AutoMod, anti-nuke, tickets, applications, welcome, leveling, economy, games, giveaways, notifications and utilities.",
  active: "commands",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  scripts: ["/assets/js/commands-data.js","/assets/js/commands-data-2.js","/assets/js/commands.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Documentation</span>
        <h1 class="page-title">All <span class="grad-silver">Commands</span></h1>
        <p class="page-lede">Default prefix <code>!!</code> — slash commands are listed here as <code>/name</code>. When a prefix command exists too, it appears under the name. Pick a category, or search for a command.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:14px">
      <div class="container">
        <div class="cmd-toolbar">
          <div class="search-box">
            <svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#search"></use></svg>
            <input class="search-input" id="cmdSearch" type="search" placeholder="Search commands…" aria-label="Search commands" autocomplete="off" spellcheck="false">
            <span class="search-key" aria-hidden="true">/</span>
          </div>
          <div class="chip-row" id="cmdChips" role="group" aria-label="Filter commands by category"></div>
        </div>
        <div class="cmd-meta" id="cmdMeta" style="margin-top:16px"></div>
        <div class="cmd-list" id="cmdList"></div>
        <div class="cmd-more" id="cmdMore" hidden></div>
        <p class="cmd-footnote">Owner-only and TopGG modules are private and not listed. Descriptions come from the bot's own slash command definitions; prefix versions are matched from the prefix command tree.</p>
      </div>
    </section>
  `
};
