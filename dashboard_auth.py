"""Discord login, session and dashboard API middleware.

Drop this file into the bot's ``utils/`` folder. ``install(app)`` attaches
``/auth/*`` routes and a middleware that proxies ``/api/*`` requests to the
bot's existing FastAPI app. It does not touch the bot's own routes.
"""

from __future__ import annotations

import asyncio
import json
import os
import time
import urllib.parse
import urllib.request
from typing import Any, Dict, Iterable, List

import aiohttp
from fastapi import Request
from fastapi.responses import JSONResponse, RedirectResponse

try:
    from config import Config
except Exception:  # pragma: no cover
    Config = None

try:
    from utils import data as _data
except Exception:  # pragma: no cover
    _data = None


# ---------------------------------------------------------------- configuration

DISCORD_API = "https://discord.com/api/v10"
DISCORD_AUTHORIZE = "https://discord.com/oauth2/authorize"
DISCORD_TOKEN = "https://discord.com/api/oauth2/token"
DISCORD_ME = DISCORD_API + "/users/@me"
DISCORD_ME_GUILDS = DISCORD_API + "/users/@me/guilds"

RETURN_PATH = "/auth/callback"
LOGIN_PATH = "/auth/login"
LOGOUT_PATH = "/auth/logout"
SESSION_COOKIE = "zenith_session"
SESSION_TTL = 7 * 24 * 3600
STATE_TTL = 10 * 60
PROXY_TIMEOUT = 120
SCOPES = "identify guilds"

# A bot-managed OAuth client is optional. If it is set (and no manual client
# ID/secret is configured), the bot registers a per-origin redirect URI there.
OAUTH_MANAGE_BASE = os.getenv("OAUTH_MANAGE_BASE", "").rstrip("/")

_FALLBACK_SECRET = "zenith-dashboard-session"
_SESSIONS: Dict[str, Dict[str, Any]] = {}
_STATES: Dict[str, float] = {}
_MANAGED_ORIGINS: Dict[str, Dict[str, Any]] = {}
_DEFAULT_BAD_WORDS: List[str] = []

_PUBLIC_PREFIXES = ("/auth/", "/api/auth/")
_PUBLIC_EXACT = (
    "/auth/callback",
    "/auth/login",
    "/auth/logout",
    "/auth/status",
    "/auth/bad-words",
    "/api/health",
    "/api/stats",
    "/api/reviews",
)
_ADMIN_PREFIXES = ("/api/admin/")
_CACHE_COOKIE = "zenith_guilds"
_INVITE_CACHE_COOKIE = "zenith_invites"
_INVITE_CACHE_TTL = 300


def _data_functions():
    """Return the bot's data module, loading it on first use."""
    global _data
    if _data is None:
        try:
            from utils import data as data_module  # type: ignore
            _data = data_module
        except Exception:
            _data = None
    return _data


def _load_json_file(path: str) -> Dict[str, Any]:
    data_module = _data_functions()
    if data_module is not None:
        try:
            loaded = data_module.load_json(path, {})
            if isinstance(loaded, dict):
                return loaded
        except Exception:
            pass
    try:
        with open(path, "r", encoding="utf-8") as handle:
            loaded = json.load(handle)
        return loaded if isinstance(loaded, dict) else {}
    except Exception:
        return {}


def _save_json_file(path: str, payload: Dict[str, Any]) -> bool:
    data_module = _data_functions()
    if data_module is not None:
        try:
            data_module.save_json(path, payload)
            return True
        except Exception:
            pass
    try:
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as handle:
            json.dump(payload, handle, indent=2, ensure_ascii=False)
        os.replace(tmp, path)
        return True
    except Exception:
        return False


def _get_user_data() -> Dict[str, Any]:
    loaded = _load_json_file("user_data.json")
    return loaded if isinstance(loaded, dict) else {}


def _save_user_data(payload: Dict[str, Any]) -> None:
    _save_json_file("user_data.json", payload)


def _get_guild_settings() -> Dict[str, Any]:
    loaded = _load_json_file("guild_settings.json")
    return loaded if isinstance(loaded, dict) else {}


def _save_guild_settings(payload: Dict[str, Any]) -> None:
    _save_json_file("guild_settings.json", payload)


# ---------------------------------------------------------------- bad words

def _word_list(values: Any) -> List[str]:
    """Normalize a bad-word value into a unique, sorted list of lowercase words."""
    if isinstance(values, str):
        values = values.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    if not isinstance(values, (list, tuple, set)):
        return []
    seen = set()
    result: List[str] = []
    for value in values:
        if value is None:
            continue
        parts = str(value).replace("\r\n", "\n").replace("\r", "\n").split("\n")
        for part in parts:
            word = part.strip().lower()
            if word and word not in seen:
                seen.add(word)
                result.append(word)
    return sorted(result)


def default_bad_words() -> List[str]:
    """Return the bot's built-in bad words list, or an empty list if unavailable."""
    if _DEFAULT_BAD_WORDS:
        return list(_DEFAULT_BAD_WORDS)
    words: List[str] = []
    if Config is not None:
        try:
            words = _word_list(getattr(Config, "BAD_WORDS", []))
        except Exception:
            words = []
    if words:
        _DEFAULT_BAD_WORDS[:] = words
    return words


def with_default_bad_words(values: Any) -> List[str]:
    """Return default bad words plus the given words, without duplicates."""
    return _word_list(list(default_bad_words()) + _word_list(values))


def _merge_stored_bad_words() -> None:
    """Make stored custom bad words include the default list.

    Called once at startup. Empty lists (filter disabled) and missing keys are
    left untouched so existing servers keep their current behavior.
    """
    defaults = default_bad_words()
    if not defaults:
        return
    settings = _get_guild_settings()
    changed = False
    for guild_id, guild_data in settings.items():
        if not isinstance(guild_data, dict):
            continue
        automod = guild_data.get("automod")
        if not isinstance(automod, dict):
            continue
        if "_reset_bad_words" in automod:
            automod.pop("_reset_bad_words", None)
            changed = True
        if "bad_words" not in automod:
            continue
        stored = automod.get("bad_words")
        if not isinstance(stored, list) or not stored:
            continue
        merged = with_default_bad_words(stored)
        if stored != merged:
            automod["bad_words"] = merged
            changed = True
    if changed:
        _save_guild_settings(settings)


# ---------------------------------------------------------------- helpers

def _secret() -> str:
    if Config is not None:
        for name in ("DASHBOARD_SECRET", "SESSION_SECRET", "SECRET_KEY"):
            value = getattr(Config, name, None)
            if value:
                return str(value)
    env = os.getenv("DASHBOARD_SECRET") or os.getenv("SESSION_SECRET")
    return env or _FALLBACK_SECRET


def _client_credentials() -> Any:
    if Config is None:
        return None, None
    client_id = getattr(Config, "DASHBOARD_CLIENT_ID", None) or getattr(Config, "CLIENT_ID", None)
    client_secret = getattr(Config, "DASHBOARD_CLIENT_SECRET", None) or getattr(Config, "CLIENT_SECRET", None)
    return client_id, client_secret


def _public_origin(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-host") or request.headers.get("host") or ""
    proto = request.headers.get("x-forwarded-proto") or "https"
    return f"{proto}://{forwarded}".rstrip("/")


def _redirect_uri(request: Request) -> str:
    return _public_origin(request) + RETURN_PATH


def _sign(value: str, secret: str) -> str:
    import hashlib
    import hmac
    return hmac.new(secret.encode("utf-8"), value.encode("utf-8"), hashlib.sha256).hexdigest()


def _cookie(name: str, token: str, request: Request, max_age: int = SESSION_TTL, http_only: bool = True) -> str:
    payload = urllib.parse.quote(token)
    signature = _sign(payload, _secret() + name)
    parts = [
        f"{name}={payload}.{signature}",
        f"Path=/",
        f"Max-Age={max_age}",
        "SameSite=Lax",
    ]
    if _public_origin(request).startswith("https://"):
        parts.append("Secure")
    if http_only:
        parts.append("HttpOnly")
    return "; ".join(parts)


def _read_cookie(request: Request, name: str) -> str:
    token = request.cookies.get(name) or ""
    if not token:
        raw = request.headers.get("cookie") or ""
        for chunk in raw.split(";"):
            key, _, value = chunk.strip().partition("=")
            if key == name:
                token = value
                break
    if not token or "." not in token:
        return ""
    payload, signature = token.rsplit(".", 1)
    expected = _sign(payload, _secret() + name)
    if not hmac_compare(signature, expected):
        return ""
    return urllib.parse.unquote(payload)


def hmac_compare(left: str, right: str) -> bool:
    if len(left) != len(right):
        return False
    result = 0
    for a, b in zip(left.encode("utf-8"), right.encode("utf-8")):
        result |= a ^ b
    return result == 0


def _new_state() -> str:
    import secrets
    state = secrets.token_urlsafe(24)
    now = time.time()
    _STATES[state] = now + STATE_TTL
    for key, expires in list(_STATES.items()):
        if expires < now:
            _STATES.pop(key, None)
    return state


def _consume_state(state: str) -> bool:
    expires = _STATES.pop(state, 0)
    return bool(expires) and expires >= time.time()


def _session_token() -> str:
    import secrets
    return secrets.token_urlsafe(32)


def _session(request: Request) -> Dict[str, Any]:
    token = _read_cookie(request, SESSION_COOKIE)
    if not token:
        return {}
    entry = _SESSIONS.get(token)
    if not entry:
        return {}
    if entry.get("expires", 0) < time.time():
        _SESSIONS.pop(token, None)
        return {}
    return entry


def _guild_ids(entry: Dict[str, Any]) -> List[str]:
    guilds = entry.get("guilds")
    if not isinstance(guilds, list):
        return []
    ids = []
    for guild in guilds:
        if isinstance(guild, dict) and guild.get("id"):
            ids.append(str(guild["id"]))
    return ids


def _user_guild_ids(entry: Dict[str, Any]) -> List[str]:
    return _guild_ids(entry)


def _managed_guilds(entry: Dict[str, Any]) -> List[str]:
    return entry.get("managed") or []


def _is_public(path: str) -> bool:
    if path in _PUBLIC_EXACT:
        return True
    return any(path.startswith(prefix) for prefix in _PUBLIC_PREFIXES)


def _is_admin(path: str) -> bool:
    return any(path.startswith(prefix) for prefix in _ADMIN_PREFIXES)


def _response_start(response: Any) -> None:
    start = getattr(response, "start", None)
    if callable(start):
        try:
            start()
        except Exception:
            pass


def _json(data: Any, status_code: int = 200, headers: Dict[str, str] | None = None) -> JSONResponse:
    return JSONResponse(data, status_code=status_code, headers=headers or {})


# ---------------------------------------------------------------- Discord OAuth

async def _oauth_credentials(request: Request) -> tuple[str, str]:
    client_id, client_secret = _client_credentials()
    if client_id and client_secret:
        return str(client_id), str(client_secret)
    origin = _public_origin(request)
    managed = _MANAGED_ORIGINS.get(origin) or {}
    if managed.get("client_id"):
        return str(managed["client_id"]), str(managed.get("client_secret") or client_secret or "")
    if OAUTH_MANAGE_BASE:
        pass
    return str(client_id or ""), str(client_secret or "")


async def login(request: Request):
    client_id, _ = await _oauth_credentials(request)
    if not client_id:
        return RedirectResponse("/dashboard?error=oauth_not_configured", status_code=302)
    state = _new_state()
    params = {
        "client_id": client_id,
        "redirect_uri": _redirect_uri(request),
        "response_type": "code",
        "scope": SCOPES,
        "state": state,
        "prompt": "consent",
    }
    url = DISCORD_AUTHORIZE + "?" + urllib.parse.urlencode(params)
    return RedirectResponse(url, status_code=302)


async def callback(request: Request):
    code = request.query_params.get("code") or ""
    state = request.query_params.get("state") or ""
    error = request.query_params.get("error")
    if error or not code or not _consume_state(state):
        return RedirectResponse("/dashboard?error=oauth_failed", status_code=302)
    client_id, client_secret = await _oauth_credentials(request)
    if not client_id or not client_secret:
        return RedirectResponse("/dashboard?error=oauth_not_configured", status_code=302)
    token_data = await _exchange_code(request, code, client_id, client_secret)
    if not token_data or not token_data.get("access_token"):
        return RedirectResponse("/dashboard?error=oauth_failed", status_code=302)
    access_token = token_data["access_token"]
    me = await _discord_get(DISCORD_ME, access_token)
    if not me or not me.get("id"):
        return RedirectResponse("/dashboard?error=oauth_failed", status_code=302)
    guilds = await _discord_get(DISCORD_ME_GUILDS, access_token) or []
    token = _session_token()
    now = time.time()
    _SESSIONS[token] = {
        "user": {
            "id": str(me.get("id")),
            "username": me.get("username") or "",
            "global_name": me.get("global_name") or "",
            "avatar": me.get("avatar") or "",
        },
        "guilds": guilds if isinstance(guilds, list) else [],
        "access_token": access_token,
        "created": now,
        "expires": now + SESSION_TTL,
    }
    response = RedirectResponse("/dashboard", status_code=302)
    response.headers.append("set-cookie", _cookie(SESSION_COOKIE, token, request))
    return response


async def _exchange_code(request: Request, code: str, client_id: str, client_secret: str) -> Dict[str, Any]:
    payload = {
        "client_id": client_id,
        "client_secret": client_secret,
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": _redirect_uri(request),
    }
    headers = {"Content-Type": "application/x-www-form-urlencoded"}
    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(DISCORD_TOKEN, data=payload, headers=headers, timeout=aiohttp.ClientTimeout(total=30)) as response:
                if response.status != 200:
                    return {}
                return await response.json()
    except Exception:
        return {}


async def _discord_get(url: str, access_token: str) -> Any:
    headers = {"Authorization": "Bearer " + access_token}
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(url, headers=headers, timeout=aiohttp.ClientTimeout(total=30)) as response:
                if response.status != 200:
                    return None
                return await response.json()
    except Exception:
        return None


async def logout(request: Request):
    token = _read_cookie(request, SESSION_COOKIE)
    if token:
        _SESSIONS.pop(token, None)
    response = RedirectResponse("/", status_code=302)
    response.headers.append("set-cookie", _cookie(SESSION_COOKIE, "", request, max_age=0))
    return response


async def auth_status(request: Request):
    entry = _session(request)
    if not entry:
        return _json({"authenticated": False, "user": None})
    return _json({"authenticated": True, "user": entry.get("user") or {}})


async def bad_words(request: Request):
    return _json({"words": default_bad_words()})


def _guild_permissions(request: Request, guild_id: str) -> Dict[str, Any]:
    entry = _session(request)
    if not entry:
        return {"ok": False, "status": 401, "error": "Not authenticated"}
    guilds = entry.get("guilds") or []
    found = None
    for guild in guilds:
        if isinstance(guild, dict) and str(guild.get("id")) == guild_id:
            found = guild
            break
    if not found:
        return {"ok": False, "status": 403, "error": "Guild not available for this user"}
    owner = bool(found.get("owner"))
    permissions = int(found.get("permissions") or 0)
    manage = owner or bool(permissions & 0x20) or bool(permissions & 0x8)
    return {"ok": True, "owner": owner, "manage": manage, "guild": found}


async def _read_body(request: Request) -> bytes:
    body = getattr(request, "_body", None)
    if isinstance(body, (bytes, bytearray)):
        return bytes(body)
    return await request.body()


def _json_payload(body: bytes) -> Dict[str, Any] | None:
    if not body:
        return None
    try:
        parsed = json.loads(body.decode("utf-8"))
    except Exception:
        return None
    return parsed if isinstance(parsed, dict) else None


def _prepare_guild_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Apply dashboard-side fixes before the request reaches the bot."""
    result: Dict[str, Any] = {}
    for key, value in payload.items():
        if key == "automod" and isinstance(value, dict):
            automod = dict(value)
            if "bad_words" in automod and automod["bad_words"]:
                automod["bad_words"] = with_default_bad_words(automod["bad_words"])
            result[key] = automod
            continue
        if key == "leveling_enabled":
            result["leveling"] = {**(result.get("leveling") or {}), "leveling_enabled": value}
            continue
        if key in ("level_roles",):
            result[key] = value
            continue
        result[key] = value
    return result


# ---------------------------------------------------------------- middleware

class DashboardAuthMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return
        request = Request(scope, receive)
        path = request.url.path or "/"
        method = request.method.upper()
        if path == RETURN_PATH and _is_public(path):
            await self.app(scope, receive, send)
            return
        if _is_admin(path):
            response = _json({"error": "Not found"}, 404)
            await response(scope, receive, send)
            return
        if _is_public(path):
            await self.app(scope, receive, send)
            return
        if not path.startswith("/api/"):
            await self.app(scope, receive, send)
            return
        entry = _session(request)
        if not entry:
            response = _json({"error": "Not authenticated"}, 401)
            await response(scope, receive, send)
            return
        guild_id = _guild_id_from_path(path)
        if guild_id and not _guild_permissions(request, guild_id).get("ok"):
            response = _json({"error": "Guild not available for this user"}, 403)
            await response(scope, receive, send)
            return
        if method not in ("GET", "HEAD", "OPTIONS"):
            body = await _read_body(request)
            payload = _json_payload(body)
            if payload is not None:
                reset_bad_words = bool(payload.pop("_reset_bad_words", False))
                prepared = _prepare_guild_payload(payload)
                if reset_bad_words and isinstance(prepared.get("automod"), dict):
                    prepared["automod"]["_reset_bad_words"] = True
                new_body = json.dumps(prepared).encode("utf-8")
                scope = dict(scope)
                headers = [(k, v) for k, v in scope.get("headers", []) if k.lower() != b"content-length"]
                headers.append((b"content-length", str(len(new_body)).encode("ascii")))
                scope["headers"] = headers
                sent = {"done": False}

                async def replay_receive():
                    if not sent["done"]:
                        sent["done"] = True
                        return {"type": "http.request", "body": new_body, "more_body": False}
                    return {"type": "http.disconnect"}

                receive = replay_receive
                if reset_bad_words and guild_id and method == "POST" and path.endswith(f"/api/guild/{guild_id}/settings"):
                    await self._proxy_with_reset(scope, receive, send, guild_id, prepared)
                    return
            elif reset_bad_words_placeholder := False:
                pass
        await self.app(scope, receive, send)

    async def _proxy_with_reset(self, scope, receive, send, guild_id: str, prepared: Dict[str, Any]) -> None:
        status = {"code": 0}
        started = {"done": False}

        async def capture_send(message):
            if message.get("type") == "http.response.start":
                status["code"] = int(message.get("status") or 0)
                started["done"] = True
            await send(message)

        await self.app(scope, receive, capture_send)
        if started["done"] and 200 <= status["code"] < 300:
            _clear_stored_bad_words(guild_id)


def _guild_id_from_path(path: str) -> str:
    parts = [part for part in path.split("/") if part]
    if len(parts) >= 3 and parts[0] == "api" and parts[1] == "guild":
        return parts[2]
    if len(parts) >= 4 and parts[0] == "api" and parts[1] == "dashboard" and parts[2] == "guild":
        return parts[3]
    return ""


def _clear_stored_bad_words(guild_id: str) -> None:
    """Remove the stored override so the bot falls back to Config.BAD_WORDS."""
    settings = _get_guild_settings()
    guild_data = settings.get(guild_id)
    if not isinstance(guild_data, dict):
        return
    automod = guild_data.get("automod")
    if not isinstance(automod, dict):
        return
    changed = False
    if "bad_words" in automod:
        automod.pop("bad_words", None)
        changed = True
    if "_reset_bad_words" in automod:
        automod.pop("_reset_bad_words", None)
        changed = True
    if changed:
        _save_guild_settings(settings)


def _route_methods(app) -> Dict[str, set]:
    methods: Dict[str, set] = {}
    for route in getattr(app, "routes", []) or []:
        path = getattr(route, "path", None)
        route_methods = getattr(route, "methods", None)
        if path and route_methods:
            methods.setdefault(path, set()).update(route_methods)
    return methods


def _bridge_middleware(methods: Dict[str, set]):
    async def middleware(request: Request, call_next):
        path = request.url.path
        if path not in methods:
            return JSONResponse({"detail": "Not Found"}, status_code=404)
        allowed = methods[path]
        if request.method.upper() not in allowed and not (request.method.upper() == "HEAD" and "GET" in allowed):
            return JSONResponse({"detail": "Method Not Allowed"}, status_code=405)
        return await call_next(request)
    return middleware


def _add_route(app, path: str, handler, methods: Iterable[str]) -> None:
    try:
        app.add_api_route(path, handler, methods=list(methods))
        return
    except Exception:
        pass
    try:
        app.router.add_api_route(path, handler, methods=list(methods))
    except Exception:
        pass


async def _ready() -> None:
    await asyncio.sleep(0.1)


def install(app) -> None:
    """Attach dashboard auth routes and middleware to the bot's FastAPI app."""
    _merge_stored_bad_words()
    _add_route(app, LOGIN_PATH, login, ["GET"])
    _add_route(app, RETURN_PATH, callback, ["GET"])
    _add_route(app, LOGOUT_PATH, logout, ["GET"])
    _add_route(app, "/auth/status", auth_status, ["GET"])
    _add_route(app, "/auth/bad-words", bad_words, ["GET"])
    methods = _route_methods(app)
    try:
        app.add_middleware(DashboardAuthMiddleware)
    except Exception:
        pass
    try:
        app.middleware("http")(_bridge_middleware(methods))
    except Exception:
        pass

