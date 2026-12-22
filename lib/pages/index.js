'use strict';
// Page: /
module.exports = {
  title: "Zenith — The all-in-one Discord bot",
  description: "Zenith is a Discord bot for moderation, AutoMod, anti-nuke, tickets, applications, economy, games, leveling, giveaways and creator notifications.",
  active: "index",
  footer: "full",
  headScripts: ["/assets/js/commands-data.js","/assets/js/commands-data-2.js"],
  headScriptsAfter: ["/assets/js/auth.js"],
  main: `
    <section class="hero">
      <div class="container hero-inner">
        <div class="hero-emblem">
          <img src="/assets/img/logo.svg" alt="Zenith emblem" width="168" height="168">
        </div>
        <h1 class="brand-title">Zenith</h1>
        <p class="hero-tagline">The all-in-one <span class="grad-cyan">Discord bot</span></p>
        <p class="hero-lede">Moderation, AutoMod, tickets, applications, economy, games, leveling and creator notifications — one bot to run your whole server.</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="/invite"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Add to Discord</a>
          <a class="btn btn-ghost btn-lg" href="/commands"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#terminal"></use></svg> View Commands</a>
        </div>

        <div class="hero-visual reveal">
          <div class="hv-glow" aria-hidden="true"></div>
          <div class="bot-window" role="img" aria-label="Preview of Zenith's server control panel and command responses">
            <div class="bw-bar">
              <span class="bw-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="bw-title"><img src="/assets/img/logo.svg" alt="" width="20" height="20"> Zenith <em>•</em> Control Center</span>
              <span class="bw-status"><i></i> Online</span>
            </div>
            <div class="bw-body">
              <aside class="bw-side">
                <div class="bw-server">
                  <div class="bw-server-icon">ZC</div>
                  <div><strong>Zenith Community</strong><span>1,284 members</span></div>
                </div>
                <ul class="bw-toggles">
                  <li><span class="bw-ico"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#shield"></use></svg></span><div><strong>AutoMod</strong><small>Spam, invites, caps, bad words</small></div><span class="pill">On</span></li>
                  <li><span class="bw-ico"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#sparkle"></use></svg></span><div><strong>Welcome</strong><small>Embed greeting and DM</small></div><span class="pill">On</span></li>
                  <li><span class="bw-ico"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#chart"></use></svg></span><div><strong>Leveling</strong><small>XP, ranks, role rewards</small></div><span class="pill">On</span></li>
                  <li><span class="bw-ico"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#ticket"></use></svg></span><div><strong>Tickets</strong><small>Panels, forms, transcripts</small></div><span class="pill">On</span></li>
                  <li><span class="bw-ico"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#bolt"></use></svg></span><div><strong>Anti-Nuke</strong><small>Honeypots and escalation</small></div><span class="pill">Armed</span></li>
                </ul>
              </aside>
              <div class="bw-main">
                <div class="bw-cmd">
                  <span class="bw-avatar">Z</span>
                  <div class="bw-bubble">
                    <div class="bw-line"><code>/mod kick</code><span class="bw-arg">@spammer</span></div>
                    <p>Member kicked. Reason: Spam.</p>
                  </div>
                </div>
                <div class="bw-cmd">
                  <span class="bw-avatar">Z</span>
                  <div class="bw-bubble">
                    <div class="bw-line"><code>/tkt manage setup</code></div>
                    <p>Ticket panel posted to #support.</p>
                  </div>
                </div>
                <div class="bw-cmd">
                  <span class="bw-avatar">Z</span>
                  <div class="bw-bubble">
                    <div class="bw-line"><code>/premium status</code></div>
                    <p>Zenith Community has Premium. Every perk is unlocked.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="hv-chip hv-chip-a"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#shield"></use></svg> Anti-Nuke armed</div>
          <div class="hv-chip hv-chip-b"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#bolt"></use></svg> <span><span data-command-count>360</span> slash commands</span></div>
        </div>

        <a class="scroll-cue" href="#capabilities">Scroll to explore <span aria-hidden="true"></span></a>
      </div>
    </section>

    <section class="section-tight" aria-label="Live bot statistics">
      <div class="container">
        <div class="stats-band reveal">
          <div class="stat"><div class="stat-num" data-stat="servers">—</div><div class="stat-label">Active Servers</div></div>
          <div class="stat"><div class="stat-num" data-stat="users">—</div><div class="stat-label">Global Users</div></div>
          <div class="stat"><div class="stat-num" data-stat="uptime">—</div><div class="stat-label">System Uptime</div></div>
          <div class="stat"><div class="stat-num cyan" data-command-count>360</div><div class="stat-label">Slash Commands</div></div>
        </div>
      </div>
    </section>

    <section class="section" id="capabilities">
      <div class="container">
        <div class="section-head reveal">
          <span class="eyebrow">Core Capabilities</span>
          <h2 class="section-title">Everything Your <span class="grad-silver">Server Needs</span></h2>
          <p class="section-sub">From the first welcome message to the last ticket transcript — Zenith covers the whole server.</p>
        </div>
        <div class="feature-grid">
        <article class="feature-card reveal" style="--d:0ms">
          <div class="fc-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#shield"></use></svg></div>
          <h3 class="fc-title">Moderation &amp; Anti-Nuke</h3>
          <p class="fc-text">Kick, ban, timeout, warn, jail, purge and lock channels with full case logs. Anti-Nuke watches mass bans, channel and role deletes, and plants honeypot channels to catch rogue admins.</p>
          <div class="fc-tags"><span class="fc-tag">Moderation</span><span class="fc-tag">Anti-Nuke</span><span class="fc-tag">Honeypots</span></div>
        </article>
        <article class="feature-card reveal" style="--d:60ms">
          <div class="fc-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#bolt"></use></svg></div>
          <h3 class="fc-title">Smart AutoMod</h3>
          <p class="fc-text">Six filters out of the box: anti-spam, invites, links, caps, bad words and mention limits. Add per-module whitelists, warning thresholds and escalation up to timeout or kick.</p>
          <div class="fc-tags"><span class="fc-tag">6 filters</span><span class="fc-tag">Whitelists</span><span class="fc-tag">Escalation</span></div>
        </article>
        <article class="feature-card reveal" style="--d:120ms">
          <div class="fc-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#ticket"></use></svg></div>
          <h3 class="fc-title">Tickets &amp; Applications</h3>
          <p class="fc-text">Custom ticket panels with categories, form fields, staff roles, transcripts and auto-close. Build application forms with up to 100 questions, manager roles and review logs.</p>
          <div class="fc-tags"><span class="fc-tag">Custom panels</span><span class="fc-tag">Forms</span><span class="fc-tag">Transcripts</span></div>
        </article>
        <article class="feature-card reveal" style="--d:180ms">
          <div class="fc-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#sparkle"></use></svg></div>
          <h3 class="fc-title">Welcome, Goodbye &amp; Roles</h3>
          <p class="fc-text">Greet new members with embeds, banners or GIFs and a direct message. Assign auto-roles on join, send a clean goodbye when members leave, and post rules or role panels.</p>
          <div class="fc-tags"><span class="fc-tag">Embeds</span><span class="fc-tag">Auto-roles</span><span class="fc-tag">DM greeting</span></div>
        </article>
        <article class="feature-card reveal" style="--d:240ms">
          <div class="fc-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#chart"></use></svg></div>
          <h3 class="fc-title">Leveling &amp; Counting</h3>
          <p class="fc-text">Members earn XP on a cooldown, climb the leaderboard and unlock role rewards. Run a counting channel with saves, checkpoints, milestones and reset-on-fail rules.</p>
          <div class="fc-tags"><span class="fc-tag">XP &amp; ranks</span><span class="fc-tag">Role rewards</span><span class="fc-tag">Counting game</span></div>
        </article>
        <article class="feature-card reveal" style="--d:300ms">
          <div class="fc-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#coins"></use></svg></div>
          <h3 class="fc-title">Economy &amp; Games</h3>
          <p class="fc-text">Daily rewards, jobs, bank, shop, loans and gambling. Challenge friends to chess, checkers, Ludo, 2048, Tic-Tac-Toe and unscramble, or run a trivia round in the channel.</p>
          <div class="fc-tags"><span class="fc-tag">Coins &amp; shop</span><span class="fc-tag">Six games</span><span class="fc-tag">Leaderboards</span></div>
        </article>
        <article class="feature-card reveal" style="--d:360ms">
          <div class="fc-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#gift"></use></svg></div>
          <h3 class="fc-title">Giveaways &amp; Reaction Roles</h3>
          <p class="fc-text">Timed giveaways with entry requirements, early end and rerolls. Post reaction or button role panels so members pick their own roles without asking staff.</p>
          <div class="fc-tags"><span class="fc-tag">Giveaways</span><span class="fc-tag">Reaction panels</span><span class="fc-tag">Button roles</span></div>
        </article>
        <article class="feature-card reveal" style="--d:420ms">
          <div class="fc-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#bell"></use></svg></div>
          <h3 class="fc-title">Notifications &amp; Translation</h3>
          <p class="fc-text">Announce new YouTube videos plus Twitch and Kick streams with keyword filters and custom messages. Translate text, channels or full conversations automatically.</p>
          <div class="fc-tags"><span class="fc-tag">YouTube · Twitch · Kick</span><span class="fc-tag">Auto-translate</span><span class="fc-tag">Keyword filters</span></div>
        </article>
        <article class="feature-card reveal" style="--d:480ms">
          <div class="fc-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#gear"></use></svg></div>
          <h3 class="fc-title">Setup, Logging &amp; Utilities</h3>
          <p class="fc-text">Custom prefixes, join-to-create voice rooms, forum auto-lock, invite tracking, message stats, verification, reports, embeds, rules, polls, reminders, AFK and server lookups.</p>
          <div class="fc-tags"><span class="fc-tag">Logging</span><span class="fc-tag">Join to Create</span><span class="fc-tag">Invite tracking</span></div>
        </article>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:20px">
      <div class="container">
        <div class="section-head reveal">
          <span class="eyebrow">The Zenith Advantage</span>
          <h2 class="section-title">Why Choose <span class="grad-silver">Zenith?</span></h2>
          <p class="section-sub">Thoughtful details that make managing a community easier every day.</p>
        </div>
        <div class="adv-grid">
        <article class="adv-card reveal" style="--d:0ms">
          <div class="adv-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#sparkle"></use></svg></div>
          <div>
            <h3 class="adv-title">Clean Components V2 cards</h3>
            <p class="adv-text">Every reply uses Discord's Components V2 card layout instead of a plain embed. Confirmations, errors and help pages read the same on desktop and mobile.</p>
          </div>
        </article>
        <article class="adv-card reveal" style="--d:50ms">
          <div class="adv-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#layers"></use></svg></div>
          <div>
            <h3 class="adv-title">Built for busy servers</h3>
            <p class="adv-text">Per-module AutoMod whitelists, honeypot anti-nuke channels, extra owners, jail system and escalation rules keep large communities under control.</p>
          </div>
        </article>
        <article class="adv-card reveal" style="--d:100ms">
          <div class="adv-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#server"></use></svg></div>
          <div>
            <h3 class="adv-title">A dashboard you host</h3>
            <p class="adv-text">Zenith ships with its own FastAPI dashboard API for server settings, status, applications and reviews — locked behind an API secret and a CORS allowlist.</p>
          </div>
        </article>
        <article class="adv-card reveal" style="--d:150ms">
          <div class="adv-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#send"></use></svg></div>
          <div>
            <h3 class="adv-title">One bot, every channel</h3>
            <p class="adv-text">Tickets, reviews, invite tracking, level-ups, stream alerts and AutoMod logs each go to the channel you choose. Nothing is hard-coded.</p>
          </div>
        </article>
        <article class="adv-card reveal" style="--d:200ms">
          <div class="adv-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#clock"></use></svg></div>
          <div>
            <h3 class="adv-title">Set up in minutes</h3>
            <p class="adv-text">Invite Zenith, run <code>/help</code> and pick a module. Sensible defaults work right away, and every module can be toggled off when you do not need it.</p>
          </div>
        </article>
        <article class="adv-card reveal" style="--d:250ms">
          <div class="adv-icon"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#crown"></use></svg></div>
          <div>
            <h3 class="adv-title">Free core, fair premium</h3>
            <p class="adv-text">Moderation, AutoMod, tickets, economy, games and utilities are free. One optional Premium plan raises limits and adds a custom bot profile and priority support.</p>
          </div>
        </article>
        </div>
      </div>
    </section>

<section class="section">
  <div class="container">
    <div class="cta-band reveal">
      <img class="cta-emblem" src="/assets/img/logo.svg" alt="" width="74" height="74">
      <h2 class="cta-title">Bring <span class="grad-silver">Zenith</span> to your server</h2>
      <p class="cta-text">Join the communities already using Zenith for moderation, tickets, leveling, games and more. Setup takes minutes.</p>
      <div class="cta-actions">
        <a class="btn btn-primary btn-lg" href="/invite"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Add to Discord</a>
        <a class="btn btn-ghost btn-lg" href="/commands"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#terminal"></use></svg> View Commands</a>
      </div>
    </div>
  </div>
</section>
  `
};
