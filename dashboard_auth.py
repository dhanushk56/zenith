"""Discord login for the website dashboard and reviews.

The site (static pages on Vercel) sends visitors to /api/auth/discord. A Vercel
function forwards that to this bot as /auth/discord. The flow:

    /auth/discord?return_to=https://site/auth      -> redirect to Discord
    /auth/callback?code=...&state=...              -> exchange code, then redirect to
                                                      https://site/auth#oauth_token=<session>
    /auth/me        (Authorization: Bearer <session>) -> {"user": {...}}
    /auth/guilds    (Authorization: Bearer <session>) -> {"guilds": [...]}
    /auth/manageable (Authorization: Bearer <session>) -> {"guilds": [...], "guild_ids": [...]}
    /auth/logout    (POST)                           -> {"ok": true}

Sessions are signed, expiring tokens. The Discord access token is kept inside
the signed session so the dashboard can list servers the user can manage.
Once a visitor is logged in, the existing /api/* routes accept "Authorization:
Bearer <session>" instead of X-API-Secret. The middleware below checks the
session and forces the identity fields (user_id / username / avatar) to the
logged-in Discord account, so a visitor can only manage servers and edit
reviews that belong to them.

Settings (config.py):
    DISCORD_CLIENT_SECRET     the OAuth2 client secret of the bot's Discord application
    DASHBOARD_ALLOWED_ORIGINS ["https://your-site.vercel.app"]  (sites allowed to log in)
Discord developer portal -> OAuth2 -> Redirects, add:
    https://your-site.vercel.app/api/auth/callback
"""
from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import secrets
import time
from urllib.parse import urlencode, urlsplit, parse_qsl

from config import Config
from utils.data import load, save

SESSION_TTL = 7 * 24 * 3600          # a login lasts 7 days
STATE_TTL = 10 * 60                  # the Discord round trip must finish in 10 minutes
RETURN_PATH = "/auth"                # the only page a login may return to
DISCORD_API = "https://discord.com/api/v10"

# Random per-process value. Only this middleware knows it, so a request carrying it
# has been checked here. _require_secret() in main.py accepts it as a valid secret.
INTERNAL_SECRET = secrets.token_urlsafe(48)

_key_cache: bytes | None = None


def is_internal(value: str) -> bool:
    return bool(value) and hmac.compare_digest(str(value), INTERNAL_SECRET)


# --------------------------------------------------------------------------- tokens
def _key() -> bytes:
    """Signing key, created once and kept in data/dashboard_auth.json."""
    global _key_cache
    if _key_cache:
        return _key_cache
    data = load("dashboard_auth.json")
    key = data.get("session_key")
    if not key:
        key = secrets.token_hex(32)
        data["session_key"] = key
        save("dashboard_auth.json", data)
    _key_cache = key.encode()
    return _key_cache


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _sign(payload: dict) -> str:
    body = _b64(json.dumps(payload, separators=(",", ":")).encode())
    mac = _b64(hmac.new(_key(), body.encode(), hashlib.sha256).digest())
    return f"{body}.{mac}"


def _verify(token: str, kind: str) -> dict | None:
    try:
        body, mac = str(token).split(".", 1)
        good = _b64(hmac.new(_key(), body.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(mac, good):
            return None
        payload = json.loads(_unb64(body))
    except Exception:
        return None
    if not isinstance(payload, dict) or payload.get("k") != kind:
        return None
    if int(payload.get("exp", 0)) < time.time():
        return None
    return payload


def make_session(user: dict, access_token: str | None = None) -> str:
    payload = {
        "k": "session",
        "uid": str(user["id"]),
        "name": str(user.get("global_name") or user.get("username") or "Discord user")[:80],
        "av": user.get("avatar"),
        "exp": int(time.time()) + SESSION_TTL,
    }
    if access_token:
        payload["dat"] = str(access_token)
    return _sign(payload)


def read_session(token: str) -> dict | None:
    return _verify(token, "session")


def avatar_url(uid: str, avatar: str | None) -> str | None:
    if not avatar:
        return None
    return f"https://cdn.discordapp.com/avatars/{uid}/{avatar}.png?size=128"


def session_user(sess: dict) -> dict:
    return {"id": sess["uid"], "username": sess["name"], "avatar": avatar_url(sess["uid"], sess.get("av"))}


def _bearer(headers: list) -> str:
    for name, value in headers:
        if name == b"authorization":
            text = value.decode("latin-1")
            if text.lower().startswith("bearer "):
                return text[7:].strip()
    return ""


async def _warm_member_cache(bot, guild_id: int, user_id: int, timeout: float = 5.0) -> bool:
    """Fetch an uncached member on the bot loop and add them to the guild cache."""
    loop = getattr(bot, "loop", None)
    if loop is None or (hasattr(loop, "is_closed") and loop.is_closed()):
        return False

    async def work() -> bool:
        try:
            guild = bot.get_guild(guild_id)
            if guild is None or guild.get_member(user_id) is not None:
                return False
            fetch = getattr(guild, "fetch_member", None)
            if fetch is None:
                return False
            member = await fetch(user_id)
            if member is None:
                return False
            add = getattr(guild, "_add_member", None)
            if callable(add):
                try:
                    add(member)
                    return True
                except Exception:
                    pass
            members = getattr(guild, "_members", None)
            if isinstance(members, dict):
                try:
                    members[int(member.id)] = member
                    return True
                except Exception:
                    pass
            return False
        except Exception:
            return False

    try:
        current = asyncio.get_running_loop()
    except RuntimeError:
        current = None
    if current is loop:
        return await work()
    if not isinstance(loop, asyncio.AbstractEventLoop):
        return False
    try:
        future = asyncio.run_coroutine_threadsafe(work(), loop)
    except Exception:
        return False
    try:
        return bool(await asyncio.wait_for(asyncio.wrap_future(future), timeout=timeout))
    except asyncio.TimeoutError:
        future.cancel()
        return False
    except asyncio.CancelledError:
        future.cancel()
        raise
    except Exception:
        return False


def manageable_guilds(raw, bot=None) -> list[dict]:
    """Return servers where the user owns the server or has Manage Server."""
    guilds = []
    for item in raw if isinstance(raw, list) else []:
        if not isinstance(item, dict):
            continue
        try:
            gid = int(item.get("id"))
        except (TypeError, ValueError):
            continue
        try:
            perms = int(item.get("permissions") or 0)
        except (TypeError, ValueError):
            perms = 0
        if not (item.get("owner") or (perms & 0x8) or (perms & 0x20)):
            continue
        if bot is not None and bot.get_guild(gid) is None:
            continue
        guilds.append({
            "id": str(gid),
            "name": str(item.get("name") or f"Server {gid}"),
            "icon": item.get("icon"),
        })
    guilds.sort(key=lambda g: g["name"].lower())
    return guilds


# ------------------------------------------------------------------ bad words
def _word_list(raw) -> list[str]:
    """Return cleaned, lowercase words without duplicates."""
    if isinstance(raw, str):
        raw = [raw]
    words = []
    seen = set()
    for item in raw if isinstance(raw, (list, tuple, set)) else []:
        if not isinstance(item, str):
            continue
        word = item.strip().lower()
        if word and word not in seen:
            seen.add(word)
            words.append(word)
    return words


def default_bad_words() -> list[str]:
    return _word_list(getattr(Config, "BAD_WORDS", None))


def with_default_bad_words(raw) -> list[str]:
    """Put the bot default bad words first, then any extra words."""
    return _word_list(default_bad_words() + _word_list(raw))


def _merge_stored_bad_words() -> None:
    """Add the default bad words to stored custom bad word lists."""
    defaults = default_bad_words()
    if not defaults:
        return
    try:
        settings = load("guild_settings.json")
    except Exception:
        return
    if not isinstance(settings, dict):
        return
    changed = False
    for guild in settings.values():
        if not isinstance(guild, dict):
            continue
        automod = guild.get("automod")
        if not isinstance(automod, dict):
            continue
        if "_reset_bad_words" in automod:
            automod.pop("_reset_bad_words", None)
            changed = True
        words = automod.get("bad_words")
        if not isinstance(words, list) or not words:
            continue
        merged = with_default_bad_words(words)
        if merged != words:
            automod["bad_words"] = merged
            changed = True
    if changed:
        try:
            save("guild_settings.json", settings)
        except Exception:
            pass


# ---------------------------------------------------------------------- return_to
def allowed_origins() -> list[str]:
    return [str(o).rstrip("/") for o in (getattr(Config, "DASHBOARD_ALLOWED_ORIGINS", None) or []) if o]


def check_return_to(value: str) -> str | None:
    """Return the cleaned return_to URL if it is an allowed site's /auth page."""
    try:
        parts = urlsplit(value or "")
    except ValueError:
        return None
    origin = f"{parts.scheme}://{parts.netloc}"
    if parts.scheme not in ("https", "http") or origin not in allowed_origins():
        return None
    if parts.path != RETURN_PATH:
        return None
    return f"{origin}{RETURN_PATH}"


# --------------------------------------------------------------------- middleware
class DashboardAuthMiddleware:
    """Turns a valid Bearer session into a trusted, identity-pinned API call."""

    def __init__(self, app, bot_getter=None):
        self.app = app
        self.bot_getter = bot_getter

    def _bot(self, scope):
        if self.bot_getter is not None:
            try:
                bot = self.bot_getter()
                if bot is not None:
                    return bot
            except Exception:
                pass
        app = scope.get("app")
        return getattr(getattr(app, "state", None), "bot", None)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or not scope["path"].startswith("/api/") or scope["method"] == "OPTIONS":
            return await self.app(scope, receive, send)
        path = scope["path"]
        if path == "/api/status":
            return await self.app(scope, receive, send)

        headers = [(k, v) for k, v in scope["headers"] if k not in (b"x-api-secret",)]
        token = _bearer(scope["headers"])

        if not token:
            if scope["method"] == "GET" and path == "/api/reviews":
                # Reviews are public to read.
                headers.append((b"x-api-secret", INTERNAL_SECRET.encode()))
                return await self.app(dict(scope, headers=headers), receive, send)
            return await self.app(scope, receive, send)   # old behaviour: needs X-API-Secret

        sess = read_session(token)
        if not sess:
            return await self._json(send, 401, "Your login expired. Please log in again.")
        uid = sess["uid"]

        # /api/users/{id}/guilds: only your own list.
        parts = path.strip("/").split("/")
        if len(parts) >= 3 and parts[1] == "users" and parts[2] != uid:
            return await self._json(send, 403, "You can only view your own servers.")

        # The bot's guild routes check guild.get_member(). Fetch and cache the
        # member first when Discord did not load them into the cache.
        if len(parts) >= 3 and parts[1] == "guilds":
            try:
                guild_id = int(parts[2])
                member_id = int(uid)
            except (TypeError, ValueError):
                guild_id = None
                member_id = None
            if guild_id is not None and member_id is not None:
                bot = self._bot(scope)
                if bot is not None:
                    await _warm_member_cache(bot, guild_id, member_id)

        # Pin ?user_id= to the logged-in account.
        query = [(k, v) for k, v in parse_qsl(scope.get("query_string", b"").decode(), keep_blank_values=True) if k != "user_id"]
        query.append(("user_id", uid))
        new_scope = dict(scope, query_string=urlencode(query).encode())

        body_receive = receive
        send_response = send
        if scope["method"] in ("POST", "PUT", "PATCH"):
            raw = b""
            more = True
            while more:
                message = await receive()
                if message["type"] == "http.disconnect":
                    return
                raw += message.get("body", b"")
                more = message.get("more_body", False)
                if len(raw) > 1_000_000:
                    return await self._json(send, 413, "Request too large.")
            try:
                payload = json.loads(raw) if raw.strip() else {}
            except ValueError:
                return await self._json(send, 400, "Body must be JSON.")
            if not isinstance(payload, dict):
                return await self._json(send, 400, "Body must be a JSON object.")
            payload["user_id"] = uid
            if path.startswith("/api/reviews"):
                payload["username"] = sess["name"]
                payload["avatar"] = avatar_url(uid, sess.get("av"))
            reset_bad_words_guild = ""
            if scope["method"] == "POST" and path.startswith("/api/guilds/") and path.endswith("/settings"):
                automod_payload = payload.get("automod")
                if isinstance(automod_payload, dict):
                    if automod_payload.pop("_reset_bad_words", False):
                        parts_path = path.strip("/").split("/")
                        if len(parts_path) >= 4 and parts_path[1] == "guilds" and parts_path[3] == "settings":
                            reset_bad_words_guild = parts_path[2]
                    words = automod_payload.get("bad_words")
                    if isinstance(words, list) and words:
                        # Keep the bot default list and add the custom words to it.
                        automod_payload["bad_words"] = with_default_bad_words(words)
            if reset_bad_words_guild:
                async def send_clear_bad_words(message):
                    if isinstance(message, dict) and message.get("type") == "http.response.start" and 200 <= int(message.get("status", 0)) < 300:
                        try:
                            gs = load("guild_settings.json")
                            gd = gs.get(reset_bad_words_guild) if isinstance(gs, dict) else None
                            am = gd.get("automod") if isinstance(gd, dict) else None
                            if isinstance(am, dict) and ("bad_words" in am or "_reset_bad_words" in am):
                                am.pop("bad_words", None)
                                am.pop("_reset_bad_words", None)
                                save("guild_settings.json", gs)
                        except Exception:
                            pass
                    await send(message)
                send_response = send_clear_bad_words
            raw = json.dumps(payload).encode()
            headers = [(k, v) for k, v in headers if k != b"content-length"]
            headers.append((b"content-length", str(len(raw)).encode()))
            sent = False

            async def body_receive():
                nonlocal sent
                if sent:
                    return {"type": "http.disconnect"}
                sent = True
                return {"type": "http.request", "body": raw, "more_body": False}

        headers.append((b"x-api-secret", INTERNAL_SECRET.encode()))
        new_scope["headers"] = headers
        return await self.app(new_scope, body_receive, send_response)

    @staticmethod
    async def _json(send, status: int, detail: str):
        body = json.dumps({"detail": detail}).encode()
        await send({"type": "http.response.start", "status": status,
                    "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode()),
                                (b"cache-control", b"no-store")]})
        await send({"type": "http.response.body", "body": body})


# ------------------------------------------------------------------------- routes
def install(ws_app) -> None:
    """Add the /auth routes and the middleware to the bot's FastAPI app."""
    import aiohttp
    from fastapi import Header, HTTPException, Query
    from fastapi.responses import JSONResponse, RedirectResponse

    ws_app.add_middleware(
        DashboardAuthMiddleware,
        bot_getter=lambda: getattr(ws_app.state, "bot", None),
    )
    _merge_stored_bad_words()

    def _client_id() -> str:
        configured = getattr(Config, "DISCORD_CLIENT_ID", "")
        if configured:
            return str(configured)
        bot = getattr(ws_app.state, "bot", None)
        return str(bot.user.id) if bot and bot.user else ""

    def _fail(return_to: str | None, code: str):
        if return_to:
            return RedirectResponse(f"{return_to}#oauth_error={code}", status_code=302)
        return JSONResponse({"detail": "Login could not be completed."}, status_code=400)

    guilds_cache: dict[str, dict] = {}
    guilds_locks: dict[str, asyncio.Lock] = {}

    def _guilds_key(token: str) -> str:
        return hashlib.sha256(token.encode("utf-8")).hexdigest()

    def _cached_guilds(key: str, allow_stale: bool = False):
        entry = guilds_cache.get(key)
        if not entry:
            return None
        now = time.monotonic()
        if now < entry["fresh_until"]:
            return entry["raw"]
        if allow_stale and now < entry["stale_until"]:
            return entry["raw"]
        if now >= entry["stale_until"]:
            guilds_cache.pop(key, None)
            guilds_locks.pop(key, None)
        return None

    def _store_guilds(key: str, raw: list) -> None:
        now = time.monotonic()
        if len(guilds_cache) >= 256:
            for old_key in [k for k, entry in guilds_cache.items() if now >= entry["stale_until"]]:
                guilds_cache.pop(old_key, None)
                guilds_locks.pop(old_key, None)
        if len(guilds_cache) >= 256:
            old_key = next(iter(guilds_cache))
            guilds_cache.pop(old_key, None)
            guilds_locks.pop(old_key, None)
        guilds_cache[key] = {"raw": raw, "fresh_until": now + 45, "stale_until": now + 900}

    async def _fetch_guilds(token: str) -> list:
        timeout = aiohttp.ClientTimeout(total=7)
        async with aiohttp.ClientSession(timeout=timeout) as http:
            for attempt in range(2):
                try:
                    async with http.get(f"{DISCORD_API}/users/@me/guilds", headers={"Authorization": f"Bearer {token}"}) as res:
                        if res.status == 401:
                            raise HTTPException(status_code=401, detail="Discord login expired. Please log in again.")
                        if res.status == 200:
                            raw = await res.json()
                            return raw if isinstance(raw, list) else []
                        if res.status == 429:
                            wait = 1.0
                            try:
                                data = await res.json()
                                if isinstance(data, dict):
                                    wait = float(data.get("retry_after", wait))
                            except Exception:
                                pass
                            if attempt == 0:
                                await asyncio.sleep(max(0.3, min(wait, 2.5)))
                                continue
                            raise HTTPException(status_code=503, detail="Discord is busy. Try again soon.")
                        if 500 <= res.status < 600 and attempt == 0:
                            await asyncio.sleep(0.4)
                            continue
                        raise HTTPException(status_code=502, detail="Discord did not return your server list.")
                except HTTPException:
                    raise
                except asyncio.CancelledError:
                    raise
                except Exception as exc:
                    if attempt == 0:
                        await asyncio.sleep(0.4)
                        continue
                    raise HTTPException(status_code=502, detail="Could not reach Discord. Try again soon.") from exc
        raise HTTPException(status_code=502, detail="Could not reach Discord. Try again soon.")

    @ws_app.get("/auth/discord")
    async def auth_discord(return_to: str = Query(default=""), consent: str = Query(default="")):
        target = check_return_to(return_to)
        if not target:
            raise HTTPException(status_code=400, detail="That return address is not allowed.")
        secret = getattr(Config, "DISCORD_CLIENT_SECRET", "")
        client_id = _client_id()
        if not secret or not client_id:
            return _fail(target, "not_configured")
        origin = target[: -len(RETURN_PATH)]
        state = _sign({"k": "state", "rt": target, "n": secrets.token_hex(8), "exp": int(time.time()) + STATE_TTL})
        query = urlencode({
            "client_id": client_id,
            "response_type": "code",
            "redirect_uri": f"{origin}/api/auth/callback",
            "scope": "identify guilds",
            "state": state,
            # prompt=none skips the Authorize screen, but Discord refuses it when the
            # member has not approved these exact scopes yet (for example accounts that
            # logged in before "guilds" was added). The callback then retries with consent=1.
            "prompt": "consent" if consent else "none",
        })
        return RedirectResponse(f"https://discord.com/oauth2/authorize?{query}", status_code=302)

    @ws_app.get("/auth/callback")
    async def auth_callback(code: str = Query(default=""), state: str = Query(default=""), error: str = Query(default="")):
        st = _verify(state, "state")
        if not st:
            return JSONResponse({"detail": "This login link expired. Go back and try again."}, status_code=400)
        target = check_return_to(st.get("rt", ""))
        if not target:
            return JSONResponse({"detail": "That return address is not allowed."}, status_code=400)
        if error in ("interaction_required", "consent_required", "login_required") and not code:
            # Not a real cancel: Discord just needs the member to see the Authorize screen once.
            origin = target[: -len(RETURN_PATH)]
            retry = urlencode({"return_to": target, "consent": "1"})
            return RedirectResponse(f"{origin}/api/auth/discord?{retry}", status_code=302)
        if error or not code:
            return _fail(target, "access_denied" if error == "access_denied" else "cancelled")

        origin = target[: -len(RETURN_PATH)]
        access = None
        try:
            timeout = aiohttp.ClientTimeout(total=12)
            async with aiohttp.ClientSession(timeout=timeout) as http:
                async with http.post(f"{DISCORD_API}/oauth2/token", data={
                    "client_id": _client_id(),
                    "client_secret": getattr(Config, "DISCORD_CLIENT_SECRET", ""),
                    "grant_type": "authorization_code",
                    "code": code,
                    "redirect_uri": f"{origin}/api/auth/callback",
                }) as res:
                    if res.status != 200:
                        return _fail(target, "token_failed")
                    token_data = await res.json()
                    access = token_data.get("access_token")
                if not access:
                    return _fail(target, "token_failed")
                async with http.get(f"{DISCORD_API}/users/@me", headers={"Authorization": f"Bearer {access}"}) as res:
                    if res.status != 200:
                        return _fail(target, "profile_failed")
                    user = await res.json()
        except Exception:
            return _fail(target, "discord_unreachable")
        if not user.get("id"):
            return _fail(target, "profile_failed")
        return RedirectResponse(f"{target}#oauth_token={make_session(user, access)}", status_code=302)

    @ws_app.get("/auth/me")
    async def auth_me(authorization: str = Header(default="")):
        token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
        sess = read_session(token)
        if not sess:
            raise HTTPException(status_code=401, detail="Your login expired. Please log in again.")
        return {"user": session_user(sess)}

    @ws_app.get("/auth/bad-words")
    async def auth_bad_words():
        return {"words": default_bad_words()}

    async def _oauth_guilds(discord_token: str) -> list:
        key = _guilds_key(discord_token)
        raw = _cached_guilds(key)
        if raw is None:
            lock = guilds_locks.setdefault(key, asyncio.Lock())
            async with lock:
                raw = _cached_guilds(key)
                if raw is None:
                    try:
                        raw = await _fetch_guilds(discord_token)
                    except HTTPException as exc:
                        if exc.status_code in (401, 403):
                            raise
                        raw = _cached_guilds(key, allow_stale=True)
                        if raw is None:
                            raise
                    else:
                        _store_guilds(key, raw)
        return raw if isinstance(raw, list) else []

    @ws_app.get("/auth/guilds")
    async def auth_guilds(authorization: str = Header(default="")):
        token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
        sess = read_session(token)
        if not sess:
            raise HTTPException(status_code=401, detail="Your login expired. Please log in again.")
        discord_token = sess.get("dat")
        if not discord_token:
            raise HTTPException(status_code=403, detail="Log in again to show servers you can invite Zenith to.")
        raw = await _oauth_guilds(discord_token)
        bot = getattr(ws_app.state, "bot", None)
        guilds = []
        for item in raw:
            if not isinstance(item, dict):
                continue
            try:
                gid = int(item.get("id"))
            except (TypeError, ValueError):
                continue
            try:
                perms = int(item.get("permissions") or 0)
            except (TypeError, ValueError):
                perms = 0
            if not (item.get("owner") or (perms & 0x8) or (perms & 0x20)):
                continue
            if bot is not None and bot.get_guild(gid) is not None:
                continue
            guilds.append({
                "id": str(gid),
                "name": str(item.get("name") or f"Server {gid}"),
                "icon": item.get("icon"),
            })
        guilds.sort(key=lambda g: g["name"].lower())
        return {"guilds": guilds, "invite_guilds": guilds}

    @ws_app.get("/auth/manageable")
    async def auth_manageable(authorization: str = Header(default="")):
        token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
        sess = read_session(token)
        if not sess:
            raise HTTPException(status_code=401, detail="Your login expired. Please log in again.")
        discord_token = sess.get("dat")
        if not discord_token:
            raise HTTPException(status_code=403, detail="Log in again to show your manageable servers.")
        bot = getattr(ws_app.state, "bot", None)
        if bot is None:
            raise HTTPException(status_code=503, detail="Bot is still starting up.")
        raw = await _oauth_guilds(discord_token)
        guilds = manageable_guilds(raw, bot)
        return {"guilds": guilds, "guild_ids": [g["id"] for g in guilds]}

    @ws_app.post("/auth/logout")
    async def auth_logout():
        # Sessions are stateless; the site simply forgets its copy.
        return {"ok": True}
