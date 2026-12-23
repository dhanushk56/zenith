/* Vercel function that renders every site page (see vercel.json rewrites).
   URLs are clean: /commands, /dashboard, ... with no .html in the address bar. */
const { renderPage } = require("../lib/layout.js");
const routes = require("../lib/routes.js");
const proxy = require("./[...path].js");

module.exports = function handler(req, res) {
  let path = "";
  let incoming = null;
  try {
    incoming = new URL(req.url || "/", "http://site.local");
    path = incoming.searchParams.get("path") || "";
  } catch { /* fall through to 404 */ }
  const rawPath = path.replace(/^\/+/, "");

  // Safety net: if the router ever sends an /api/ or /auth/ call here, hand it
  // to the bot proxy instead of showing a page-not-found screen.
  if (incoming && /^(api|auth)\//i.test(rawPath)) {
    incoming.searchParams.delete("path");
    req.url = "/" + rawPath + incoming.search;
    return proxy(req, res);
  }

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
