'use strict';
// Page: /reviews
module.exports = {
  title: "Reviews | Zenith",
  description: "See what server owners say about Zenith, and leave your own review.",
  active: "reviews",
  footer: "full",
  headScriptsAfter: ["/assets/js/auth.js"],
  scripts: ["/assets/js/reviews.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Community</span>
        <h1 class="page-title">Member <span class="grad-silver">Reviews</span></h1>
        <p class="page-lede">Ratings from servers that use Zenith. Share how the bot works for your community. Reviews under 3 stars need a short note.</p>
      </div>
    </section>

    <section class="section-tight" style="padding-top:14px">
      <div class="container">
        <div class="rev-layout">
          <aside class="rev-summary" aria-label="Review summary">
            <div class="rev-score" id="revScore"><strong>0.0</strong><span>/ 5</span></div>
            <div class="rev-stars" id="revStars" aria-hidden="true"></div>
            <div class="rev-bars" id="revBars"></div>
            <div class="rev-count" id="revCount"><strong>0</strong> reviews</div>
          </aside>

          <div class="rev-main">
            <div class="rev-auth-card" id="revLoginPrompt">
              <span class="rev-auth-icon" aria-hidden="true"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg></span>
              <div class="rev-auth-copy">
                <h3>Sign in to write a review</h3>
                <p>Use your Discord account so readers know who wrote the review.</p>
              </div>
              <a class="btn btn-primary" href="login.html?next=reviews.html"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#discord"></use></svg> Login with Discord</a>
            </div>

            <form class="rev-form" id="reviewForm" hidden novalidate>
              <div class="rev-form-head">
                <div>
                  <h3>Write a review</h3>
                  <p>Tell other server owners what Zenith does well and what could be better.</p>
                </div>
                <div class="rev-posting" id="revPosting"></div>
              </div>
              <div class="form-grid">
                <div class="field span-2">
                  <span class="field-label" id="ratingLabel">Your rating</span>
                  <div class="star-picker" id="starPicker" role="group" aria-labelledby="ratingLabel"></div>
                </div>
                <div class="field span-2">
                  <label for="revText">Your review</label>
                  <textarea id="revText" maxlength="800" placeholder="What do you use Zenith for? Tickets, AutoMod, leveling, games…"></textarea>
                  <span class="field-hint">Required when your rating is under 3 stars. Up to 800 characters.</span>
                </div>
              </div>
              <div class="form-error" id="revError" role="alert"></div>
              <div class="rev-form-foot">
                <button type="submit" class="btn btn-primary" id="revSubmit"><svg class="ico " aria-hidden="true"><use href="/assets/img/icons.svg#send"></use></svg> Post review</button>
                <span class="rev-form-note" id="revNote"></span>
              </div>
            </form>

            <div class="review-grid" id="reviewList" aria-live="polite"></div>
          </div>
        </div>
      </div>
    </section>
  `
};
