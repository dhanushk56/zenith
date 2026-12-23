/* Vercel function: forwards dashboard API and OAuth calls to the bot.
   Set ZENITH_API_BASE in Vercel (for example http://23.134.124.183:19135).
   The browser only talks to this site over HTTPS, so the bot can stay on plain HTTP.
   Paths: /api/auth/* -> bot /auth/*, other /api/* -> bot /api/*.
   vercel.json sends every /api/* request to this function. */

const PREFIXES = ["/api/", "/auth/"];

function apiBase() {
  return String(process.env.ZENITH_API_BASE || "").trim().replace(/\/+$/, "");
}

function sendJson(res, status, detail) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify({ detail }));
}

async function readBody(req) {
  const raw = req.body;
  if (raw !== undefined && raw !== null) {
    if (typeof raw === "string" || Buffer.isBuffer(raw)) return raw;
    return JSON.stringify(raw);
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  return chunks.length ? Buffer.concat(chunks) : undefined;
}

module.exports = async function handler(req, res) {
  const base = apiBase();
  if (!base) return sendJson(res, 503, "Dashboard is not connected. Set ZENITH_API_BASE in Vercel.");

  let baseUrl;
  try { baseUrl = new URL(base); } catch { return sendJson(res, 503, "ZENITH_API_BASE is not a valid URL."); }

  let incoming;
  try { incoming = new URL(req.url || "/", "http://site.local"); } catch { return sendJson(res, 400, "Bad request."); }

  // vercel.json rewrites /api/* here as /api/bot?path=<rest>. Rebuild the original path
  // from that (and drop the helper parameter before calling the bot).
  let path = incoming.pathname;
  if (incoming.searchParams.has("path")) {
    path = "/api/" + String(incoming.searchParams.get("path")).replace(/^\/+/, "");
    incoming.searchParams.delete("path");
  }
  if (path.startsWith("/api/auth/")) path = path.slice(4);
  if (!PREFIXES.some((p) => path.startsWith(p))) return sendJson(res, 404, "Not found.");

  let target;
  try { target = new URL(path + incoming.search, baseUrl); } catch { return sendJson(res, 400, "Bad request."); }
  if (target.origin !== baseUrl.origin) return sendJson(res, 400, "Bad request.");

  const method = String(req.method || "GET").toUpperCase();
  const headers = {};
  if (req.headers.authorization) headers.authorization = req.headers.authorization;
  if (req.headers["content-type"]) {
    // The browser sends JSON as text/plain so Vercel does not parse and round
    // long Discord IDs. Forward the exact body as JSON to the bot.
    const type = String(req.headers["content-type"]);
    headers["content-type"] = /^text\/plain\b/i.test(type) ? "application/json" : type;
  }
  if (req.headers.accept) headers.accept = req.headers.accept;

  let body;
  if (method !== "GET" && method !== "HEAD") {
    try { body = await readBody(req); } catch { return sendJson(res, 400, "Could not read the request body."); }
  }

  let upstream;
  try {
    upstream = await fetch(target, { method, headers, body, redirect: "manual" });
  } catch {
    return sendJson(res, 502, "The bot is offline or cannot be reached. Try again soon.");
  }

  const out = {};
  const ct = upstream.headers.get("content-type");
  if (ct) out["content-type"] = ct;
  const location = upstream.headers.get("location");
  if (location) out.location = location;
  out["cache-control"] = "no-store";

  const payload = Buffer.from(await upstream.arrayBuffer());
  res.writeHead(upstream.status, out);
  res.end(method === "HEAD" ? undefined : payload);
};

// Keep the raw request body so long Discord IDs are not rounded by the parser.
module.exports.config = { api: { bodyParser: false } };
