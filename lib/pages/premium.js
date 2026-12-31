'use strict';
// Page: /premium
module.exports = {
  title: "Premium | Zenith",
  description: "Compare the four Zenith Premium tiers. Limits for panels, prefixes, giveaways and channels grow from Tier 1 to Tier 4.",
  active: "premium",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Premium</span>
        <h1 class="page-title">Zenith <span class="grad-silver">Premium</span></h1>
        <p class="page-lede">Four premium tiers, granted per server. Limits grow with the tier, and welcome customization, the custom bot profile and priority support switch on at higher tiers.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:16px">
      <div class="container">
        <div class="plan-grid plan-grid-5">
          <article class="plan-card reveal">
            <h3 class="plan-name">Standard</h3>
            <div class="plan-price"><strong>Free</strong><span>for every server</span></div>
            <p class="plan-desc">Everything a community needs to get started: moderation, AutoMod, tickets, economy, games and more.</p>
            <ul class="plan-list"><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>1 server prefix</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to 5 reaction-role panels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to 2 active giveaways</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Up to 25 questions per application</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Welcome messages, embeds and auto-roles</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>All core moderation, AutoMod, economy, games and utility commands</span></li></ul>
            <a class="btn btn-ghost" href="/invite"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Add Zenith</a>
          </article>
          <article class="plan-card reveal" style="--d:60ms">
            
            <h3 class="plan-name">Tier 1</h3>
            <div class="plan-price"><strong>Per server</strong><span>contact the owner to activate</span></div>
            <ul class="plan-list"><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Server-wide no-prefix</strong> commands</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Voice XP</strong> for leveling</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Activity charts</strong> (pie, bar, line and more)</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>2 prefixes</strong></span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>6</strong> reaction-role panels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>1</strong> button-role panel</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>3</strong> giveaways at once</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>40</strong> application questions</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>1</strong> media-only channel</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>3</strong> counter channels</span></li></ul>
            <a class="btn btn-primary" href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#crown"></use></svg> Get Tier 1</a>
          </article>
          <article class="plan-card reveal" style="--d:120ms">
            
            <h3 class="plan-name">Tier 2</h3>
            <div class="plan-price"><strong>Per server</strong><span>contact the owner to activate</span></div>
            <ul class="plan-list"><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Everything in Tier 1</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Welcome customization</strong> (color, image/GIF, member icon)</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>3 prefixes</strong></span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>8</strong> reaction-role panels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>2</strong> button-role panels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>3</strong> giveaways at once</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>60</strong> application questions</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>2</strong> media-only channels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>5</strong> counter channels</span></li></ul>
            <a class="btn btn-primary" href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#crown"></use></svg> Get Tier 2</a>
          </article>
          <article class="plan-card reveal" style="--d:180ms">
            
            <h3 class="plan-name">Tier 3</h3>
            <div class="plan-price"><strong>Per server</strong><span>contact the owner to activate</span></div>
            <ul class="plan-list"><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Everything in Tier 2</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Custom bot profile</strong> (avatar, banner, bio)</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>4 prefixes</strong></span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>11</strong> reaction-role panels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>5</strong> button-role panels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>4</strong> giveaways at once</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>100</strong> application questions</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>3</strong> media-only channels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>8</strong> counter channels</span></li></ul>
            <a class="btn btn-primary" href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#crown"></use></svg> Get Tier 3</a>
          </article>
          <article class="plan-card featured reveal" style="--d:240ms">
            <span class="plan-flag">Everything</span>
            <h3 class="plan-name">Tier 4</h3>
            <div class="plan-price"><strong>Per server</strong><span>contact the owner to activate</span></div>
            <ul class="plan-list"><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span>Everything in Tier 3</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>Priority support</strong> from the developers</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>5 prefixes</strong></span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>15</strong> reaction-role panels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>8</strong> button-role panels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>5</strong> giveaways at once</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>150</strong> application questions</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>7</strong> media-only channels</span></li><li><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#check"></use></svg><span><strong>10</strong> counter channels</span></li></ul>
            <a class="btn btn-primary" href="https://discord.gg/sEJ6FwHGJw" target="_blank" rel="noopener"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#crown"></use></svg> Get Tier 4</a>
          </article>
        </div>

        <div class="prem-note reveal">
          <svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#alert"></use></svg>
          <span><strong>How activation works:</strong> Premium comes in four tiers per server. Limits start low at Tier 1 and grow up to Tier 4, and a few features (welcome customization, custom bot profile, priority support) switch on at higher tiers. To turn one on, contact the bot owner or ask in the support server. Check a server any time with <code>/premium status</code>.</span>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:40px">
      <div class="container">
        <div class="section-head reveal">
          <span class="eyebrow">Compare</span>
          <h2 class="section-title">Free and <span class="grad-silver">Premium tiers</span></h2>
          <p class="section-sub">Every limit below comes from the bot's own premium configuration.</p>
        </div>
        <div class="cmp-wrap reveal">
          <div class="cmp-scroll">
            <table class="cmp-table">
              <thead><tr><th scope="col">Feature</th><th scope="col">Free</th><th scope="col" class="col-prem">Tier 1</th><th scope="col" class="col-prem">Tier 2</th><th scope="col" class="col-prem">Tier 3</th><th scope="col" class="col-prem">Tier 4</th></tr></thead>
              <tbody><tr><td class="cmp-feature">Server prefixes</td><td>1</td><td class="col-prem">2</td><td class="col-prem">3</td><td class="col-prem">4</td><td class="col-prem">5</td></tr><tr><td class="cmp-feature">Reaction-role panels</td><td>5</td><td class="col-prem">6</td><td class="col-prem">8</td><td class="col-prem">11</td><td class="col-prem">15</td></tr><tr><td class="cmp-feature">Button-role panels (/br)</td><td><span class='no'>No</span></td><td class="col-prem">1</td><td class="col-prem">2</td><td class="col-prem">5</td><td class="col-prem">8</td></tr><tr><td class="cmp-feature">Active giveaways at once</td><td>2</td><td class="col-prem">3</td><td class="col-prem">3</td><td class="col-prem">4</td><td class="col-prem">5</td></tr><tr><td class="cmp-feature">Questions per application</td><td>25</td><td class="col-prem">40</td><td class="col-prem">60</td><td class="col-prem">100</td><td class="col-prem">150</td></tr><tr><td class="cmp-feature">Media-only channels</td><td><span class='no'>No</span></td><td class="col-prem">1</td><td class="col-prem">2</td><td class="col-prem">3</td><td class="col-prem">7</td></tr><tr><td class="cmp-feature">Counter channels</td><td><span class='no'>No</span></td><td class="col-prem">3</td><td class="col-prem">5</td><td class="col-prem">8</td><td class="col-prem">10</td></tr><tr><td class="cmp-feature">Server-wide no-prefix commands</td><td><span class='no'>No</span></td><td class="col-prem">Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td></tr><tr><td class="cmp-feature">Voice XP</td><td><span class='no'>No</span></td><td class="col-prem">Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td></tr><tr><td class="cmp-feature">Activity charts (/chart)</td><td><span class='no'>No</span></td><td class="col-prem">Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td></tr><tr><td class="cmp-feature">Welcome customization (color, image/GIF, member icon)</td><td><span class='no'>No</span></td><td class="col-prem"><span class='no'>No</span></td><td class="col-prem">Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td></tr><tr><td class="cmp-feature">Custom bot profile (avatar, banner, bio)</td><td><span class='no'>No</span></td><td class="col-prem"><span class='no'>No</span></td><td class="col-prem"><span class='no'>No</span></td><td class="col-prem">Yes</td><td class="col-prem">Yes</td></tr><tr><td class="cmp-feature">Priority support from the developers</td><td><span class='no'>No</span></td><td class="col-prem"><span class='no'>No</span></td><td class="col-prem"><span class='no'>No</span></td><td class="col-prem"><span class='no'>No</span></td><td class="col-prem">Yes</td></tr><tr><td class="cmp-feature">Core moderation, AutoMod, tickets, economy, games</td><td>Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td><td class="col-prem">Yes</td></tr></tbody>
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
        <div class="prem-cmds reveal"><div class="cmd-chip"><code>/premium status</code><span>Check this server's premium tier.</span></div><div class="cmd-chip"><code>/premium perks</code><span>List what each tier unlocks.</span></div><div class="cmd-chip"><code>/premium avatar</code><span>Set a custom bot avatar for this server.</span></div><div class="cmd-chip"><code>/premium banner</code><span>Set a custom bot banner for this server.</span></div><div class="cmd-chip"><code>/premium bio</code><span>Set a custom bot bio for this server.</span></div><div class="cmd-chip"><code>!!prem · !!premperks</code><span>Prefix shortcuts for status and perks.</span></div></div>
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
