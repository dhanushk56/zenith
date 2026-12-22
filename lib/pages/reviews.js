'use strict';
// Page: /reviews
module.exports = {
  title: "Reviews — Zenith",
  description: "Read and write reviews for Zenith, the all-in-one Discord bot.",
  active: "reviews",
  footer: "full",
  scripts: ["/assets/js/reviews.js"],
  main: `
    <section class="page-head">
      <div class="container">
        <span class="eyebrow">Community</span>
        <h1 class="page-title">Member <span class="grad-silver">Reviews</span></h1>
        <p class="page-lede">Ratings from servers that use Zenith. Share how the bot works for your community — reviews under 3 stars need a short note.</p>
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
            <form class="rev-form" id="reviewForm" novalidate>
              <h3>Write a review</h3>
              <p>Tell other server owners what Zenith does well — and what could be better.</p>
              <div class="form-grid">
                <div class="field span-2">
                  <label for="revName">Display name</label>
                  <input id="revName" type="text" maxlength="32" placeholder="How should your name appear?" autocomplete="nickname">
                </div>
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
