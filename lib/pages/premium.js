'use strict';
// Page: /premium
module.exports = {
  title: "Premium — Zenith",
  description: "Zenith Premium: 5 prefixes, 15 reaction-role panels, button role panels, 5 giveaways, 100 application questions, welcome customization, no-prefix commands, a custom bot profile and priority support.",
  active: "premium",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Premium</span>
        <h1 class="page-title">Zenith <span class="grad-silver">Premium</span></h1>
        <p class="page-lede">One plan, every premium perk. Premium is granted per server — unlock higher limits, a custom bot profile and priority support.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:16px">
      <div class="container">
        <div class="plan-grid">
          <article class="plan-card reveal">
            <h3 class="plan-name">Standard</h3>
            <div class="plan-price"><strong>Free</strong><span>for every server</span></div>
            <p class="plan-desc">Everything a community needs to get started — moderation, AutoMod, tickets, economy, games and more.</p>
            <ul class="plan-list"><li class=""><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>1 server prefix</span></li><li class=""><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to 5 reaction-role panels</span></li><li class=""><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to 2 active giveaways</span></li><li class=""><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to 25 questions per application</span></li><li class=""><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Welcome messages, embeds and auto-roles</span></li><li class=""><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>All core moderation, AutoMod, economy, games and utility commands</span></li><li class="muted"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#x"></use></svg><span>Button-style role panels</span></li><li class="muted"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#x"></use></svg><span>No-prefix commands</span></li><li class="muted"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#x"></use></svg><span>Custom bot profile (avatar, banner, bio)</span></li></ul>
            <a class="btn btn-ghost" href="/invite"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Add Zenith</a>
          </article>
          <article class="plan-card featured reveal" style="--d:90ms">
            <span class="plan-flag">Per server</span>
            <h3 class="plan-name">Premium</h3>
            <div class="plan-price"><strong>All perks</strong><span>contact the owner to activate</span></div>
            <p class="plan-desc">Higher limits, welcome customization, no-prefix commands and a custom bot profile for your server.</p>
            <ul class="plan-list"><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to <strong>5 prefixes</strong> per server</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to <strong>15 reaction-role panels</strong></span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Button-style role panels</strong> with /br</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to <strong>5 giveaways</strong> at once</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to <strong>100 questions</strong> per application</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Welcome customization</strong>: color, image or GIF, member icon</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>No-prefix commands</strong> for the whole server</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Custom bot profile</strong>: avatar, banner and bio in your server</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Priority support</strong> tickets</span></li></ul>
            <a class="btn btn-primary" href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#crown"></use></svg> Get Premium</a>
          </article>
        </div>

        <div class="prem-note reveal">
          <svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#alert"></use></svg>
          <span><strong>How activation works:</strong> Premium has no tiers — a server either has it or it doesn't. To turn it on, contact the bot owner or ask in the support server. Check a server any time with <code>/premium status</code>.</span>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:40px">
      <div class="container">
        <div class="section-head reveal">
          <span class="eyebrow">Compare</span>
          <h2 class="section-title">Standard vs <span class="grad-silver">Premium</span></h2>
          <p class="section-sub">Every limit below comes from the bot's own premium configuration.</p>
        </div>
        <div class="cmp-wrap reveal">
          <div class="cmp-scroll">
            <table class="cmp-table">
              <thead><tr><th scope="col">Feature</th><th scope="col">Standard</th><th scope="col" class="col-prem">Premium</th></tr></thead>
              <tbody><tr><td class="cmp-feature">Server prefixes</td><td>1</td><td class="col-prem">5</td></tr><tr><td class="cmp-feature">Reaction-role panels</td><td>5</td><td class="col-prem">15</td></tr><tr><td class="cmp-feature">Button-style role panels (/br)</td><td><span class='no'>—</span></td><td class="col-prem">Included</td></tr><tr><td class="cmp-feature">Active giveaways at once</td><td>2</td><td class="col-prem">5</td></tr><tr><td class="cmp-feature">Questions per application</td><td>25</td><td class="col-prem">100</td></tr><tr><td class="cmp-feature">Welcome customization (color, image/GIF, member icon)</td><td><span class='no'>—</span></td><td class="col-prem">Included</td></tr><tr><td class="cmp-feature">No-prefix commands</td><td><span class='no'>—</span></td><td class="col-prem">Included</td></tr><tr><td class="cmp-feature">Custom bot profile (avatar, banner, bio)</td><td><span class='no'>—</span></td><td class="col-prem">Included</td></tr><tr><td class="cmp-feature">Priority support tickets</td><td><span class='no'>—</span></td><td class="col-prem">Included</td></tr><tr><td class="cmp-feature">Core moderation, AutoMod, tickets, economy, games</td><td>Included</td><td class="col-prem">Included</td></tr></tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:24px">
      <div class="container">
        <div class="section-head reveal">
          <span class="eyebrow">Commands</span>
          <h2 class="section-title">Premium <span class="grad-silver">Commands</span></h2>
          <p class="section-sub">Check your plan, review the perks and brand the bot for your server.</p>
        </div>
        <div class="prem-cmds reveal"><div class="cmd-chip"><code>/premium status</code><span>Check whether this server has Premium.</span></div><div class="cmd-chip"><code>/premium perks</code><span>List everything Premium unlocks.</span></div><div class="cmd-chip"><code>/premium avatar</code><span>Set a custom bot avatar for this server.</span></div><div class="cmd-chip"><code>/premium banner</code><span>Set a custom bot banner for this server.</span></div><div class="cmd-chip"><code>/premium bio</code><span>Set a custom bot bio for this server.</span></div><div class="cmd-chip"><code>!!prem · !!premperks</code><span>Prefix shortcuts for status and perks.</span></div></div>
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
