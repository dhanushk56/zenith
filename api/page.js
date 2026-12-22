/* Vercel function that renders every site page (see vercel.json rewrites).
   URLs are clean: /commands, /dashboard, ... with no .html in the address bar. */
const { renderPage } = require("../lib/layout.js");
const routes = require("../lib/routes.js");

module.exports = function handler(req, res) {
  let path = "";
  try {
    path = new URL(req.url || "/", "http://site.local").searchParams.get("path") || "";
  } catch { /* fall through to 404 */ }
  path = path.replace(/^\/+|\/+$/g, "").toLowerCase();

  const method = String(req.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET, HEAD");
    return res.end("Method Not Allowed");
  }

  const known = Object.prototype.hasOwnProperty.call(routes, path) && path !== "notFound";
  const page = known ? routes[path] : routes.notFound;

  res.statusCode = known ? 200 : 404;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", known
    ? "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400"
    : "public, max-age=0, s-maxage=60");
  res.end(method === "HEAD" ? undefined : renderPage(page));
};
