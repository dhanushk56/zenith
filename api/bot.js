/* Vercel function: forwards dashboard API and OAuth calls to the bot.
   Set ZENITH_API_BASE in Vercel (for example http://23.134.124.183:19135).
   The browser only talks to this site over HTTPS, so the bot can stay on plain HTTP.
   Paths: /api/auth/* -> bot /auth/*, other /api/* -> bot /api/*.
   The public /api/auth/callback path also works when the bot exposes its
   callback as /auth/discord/callback instead of /auth/callback.
   The public host and HTTPS scheme are forwarded so an OAuth handler can build
   redirect_uri values on this site instead of the bot's private address.
   vercel.json sends every /api/* request and the Discord callback to this function. */

const http = require("http");
const https = require("https");

const PREFIXES = ["/api/", "/auth/"];
const HOST_PATTERN = /^(?:[a-z0-9-]+(?:\.[a-z0-9-]+)*|\[[0-9a-f:]+\])(?::\d{1,5})?$/i;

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

function firstHeader(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw || "").split(",")[0].trim();
}

function upstreamRequest(target, method, headers, body) {
  return new Promise((resolve, reject) => {
    const client = target.protocol === "https:" ? https : http;
    const request = client.request(target, { method, headers }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => resolve({
        status: response.statusCode || 502,
        headers: response.headers,
        payload: Buffer.concat(chunks),
      }));
      response.on("error", reject);
    });
    request.on("error", reject);
    request.end(body);
  });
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

  let target;
  try { target = new URL(path + incoming.search, baseUrl); } catch { return sendJson(res, 400, "Bad request."); }
  if (target.origin !== baseUrl.origin) return sendJson(res, 404, "Not found.");

  // Check the normalized path after URL resolution, so /api/../openapi.json and
  // encoded variants cannot leave the allowed /api/ and /auth/ areas.
  let targetPath;
  try { targetPath = decodeURIComponent(target.pathname); } catch { return sendJson(res, 400, "Bad request."); }
  if (targetPath.includes("\\") || targetPath.split("/").includes("..")) return sendJson(res, 404, "Not found.");
  if (!PREFIXES.some((p) => targetPath.startsWith(p))) return sendJson(res, 404, "Not found.");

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

  // Tell the bot which public site the visitor used. Node fetch ignores a Host
  // header, so use http.request below to set both Host and the forwarded headers.
  let publicHost = firstHeader(req.headers["x-forwarded-host"]) || firstHeader(req.headers.host);
  if (!HOST_PATTERN.test(publicHost)) publicHost = firstHeader(req.headers.host);
  if (!HOST_PATTERN.test(publicHost)) publicHost = "";
  const forwardedProto = firstHeader(req.headers["x-forwarded-proto"]).toLowerCase();
  const publicProto = forwardedProto === "http" || forwardedProto === "https" ? forwardedProto : "https";
  if (publicHost) {
    headers.host = publicHost;
    headers["x-forwarded-host"] = publicHost;
  }
  headers["x-forwarded-proto"] = publicProto;
  headers["accept-encoding"] = "identity";

  let body;
  if (method !== "GET" && method !== "HEAD") {
    try { body = await readBody(req); } catch { return sendJson(res, 400, "Could not read the request body."); }
    if (body !== undefined) headers["content-length"] = Buffer.byteLength(body);
  }

  let upstream;
  try {
    upstream = await upstreamRequest(target, method, headers, body);
    // Some bot builds moved the callback to /auth/discord/callback. Keep the
    // public /api/auth/callback URL working with either bot route.
    if (upstream.status === 404 && (method === "GET" || method === "HEAD") && targetPath === "/auth/callback") {
      const fallback = new URL("/auth/discord/callback" + incoming.search, baseUrl);
      upstream = await upstreamRequest(fallback, method, headers, body);
    }
  } catch {
    return sendJson(res, 502, "The bot is offline or cannot be reached. Try again soon.");
  }

  const out = {};
  const ct = upstream.headers["content-type"];
  if (ct) out["content-type"] = Array.isArray(ct) ? ct[0] : ct;
  const location = upstream.headers.location;
  if (location) out.location = Array.isArray(location) ? location[0] : location;
  out["cache-control"] = "no-store";

  res.writeHead(upstream.status, out);
  res.end(method === "HEAD" ? undefined : upstream.payload);
};

// Keep the raw request body so long Discord IDs are not rounded by the parser.
module.exports.config = { api: { bodyParser: false } };
