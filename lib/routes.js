'use strict';
/* Route table: clean URL (no .html) -> page module in lib/pages.
   Static requires so Vercel bundles every page into the function. */
module.exports = {
  "": require("./pages/index.js"),
  "commands": require("./pages/commands.js"),
  "dashboard": require("./pages/dashboard.js"),
  "premium": require("./pages/premium.js"),
  "reviews": require("./pages/reviews.js"),
  "partners": require("./pages/partners.js"),
  "support": require("./pages/support.js"),
  "faq": require("./pages/faq.js"),
  "invite": require("./pages/invite.js"),
  "privacy": require("./pages/privacy.js"),
  "terms": require("./pages/terms.js"),
  "login": require("./pages/login.js"),
  "auth": require("./pages/auth.js")
};
module.exports.notFound = require("./pages/404.js");
