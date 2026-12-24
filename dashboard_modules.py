"""Dashboard API routes for the extra bot modules.

Copy this file to utils/dashboard_modules.py in the bot folder.

With utils/dashboard_auth.py (the dashboard_auth.install(ws_app) setup), add:
    from utils import dashboard_modules
    dashboard_modules.install(ws_app)

With a custom auth function, add:
    dashboard_modules.install(ws_app, _require_secret)
The function is called as auth(x_api_secret, authorization) and returns the
Discord login session dict, or None for the legacy secret login.

Also in main.py:
  GET  /api/guilds/{id}/settings: combined.update(dashboard_modules.settings_data(bot, guild))
  POST /api/guilds/{id}/settings: when "moderation" is in the payload, call
       dashboard_modules.save_moderation(guild, payload["moderation"])
"""
from __future__ import annotations

import asyncio
import secrets
import time

import discord
from fastapi import Header, HTTPException, Query

from config import Config
from utils import noprefix as noprefix_utils
from utils import premium as premium_utils
from utils.data import load, save
from utils.extra_owner import add_extra_owner, get_extra_owners, remove_extra_owner

RR_FILE = "reaction_roles.json"
NOTIFY_FILES = {"youtube": "youtube.json", "twitch": "twitch.json", "kick": "kick.json"}
RR_BUTTON_STYLES = ("primary", "secondary", "success", "danger")
RR_MAX_BUTTONS = 25
JAIL_LOCK_STATES = {}


def _member_name(guild: discord.Guild, raw_id) -> str | None:
    try:
        member = guild.get_member(int(raw_id))
    except (TypeError, ValueError):
        member = None
    if not member:
        return None
    return getattr(member, "display_name", None) or getattr(member, "name", None)


def _legacy_types(platform: str, sub: dict) -> dict:
    """Old subscriptions store one channel and filter list for every type."""
    try:
        from cogs.youtube import PLATFORMS
        names = PLATFORMS.get(platform, {}).get("types") or ()
    except Exception:
        names = {"youtube": ("short", "video", "live")}.get(platform, ("live", "offline"))
    channel = sub.get("discord_channel")
    base = {
        "channels": [str(channel)] if channel not in (None, "") else [],
        "message": str(sub.get("custom_message") or ""),
        "filters": [str(f) for f in (sub.get("filters") or [])],
    }
    return {name: dict(base) for name in names}


def _notifications(guild_id: int) -> dict:
    result = {}
    for platform, filename in NOTIFY_FILES.items():
        subs = load(filename).get(str(guild_id), {}) or {}
        out = []
        for account_id, sub in subs.items():
            if not isinstance(sub, dict):
                continue
            raw_types = sub.get("types")
            cfg_map = raw_types if isinstance(raw_types, dict) else _legacy_types(platform, sub)
            types_out = []
            for vtype, cfg in cfg_map.items():
                if not isinstance(cfg, dict):
                    continue
                types_out.append({
                    "type": str(vtype),
                    "channels": [str(c) for c in (cfg.get("channels") or [])],
                    "message": str(cfg.get("message") or ""),
                    "filters": [str(f) for f in (cfg.get("filters") or [])],
                })
            out.append({
                "account_id": str(account_id),
                "name": str(sub.get("name") or sub.get("yt_channel_name") or sub.get("yt_channel_id") or account_id),
                "types": types_out,
            })
        out.sort(key=lambda item: item["name"].lower())
        result[platform] = out
    return result


def settings_data(bot, guild: discord.Guild) -> dict:
    """Extra data merged into GET /api/guilds/{id}/settings."""
    gid = str(guild.id)

    jail = load("jail.json").get(gid, {}) or {}
    jail_config = jail.get("config") or {}
    jail_role = jail_config.get("role")
    jailed = jail.get("jailed") or {}
    jailed_out = []
    if isinstance(jailed, dict):
        for uid, entry in jailed.items():
            if isinstance(entry, dict):
                auto_unjail_at = entry.get("auto_unjail_at")
            else:
                auto_unjail_at = None
            jailed_out.append({
                "id": str(uid),
                "name": _member_name(guild, uid) or "Unknown member",
                "auto_unjail_at": int(auto_unjail_at) if isinstance(auto_unjail_at, (int, float)) else None,
            })
    moderation = {
        "role_id": str(jail_role) if jail_role not in (None, "") else None,
        "lock_channel": str(jail_config.get("channel")) if jail_config.get("channel") not in (None, "") else None,
        "jailed_count": len(jailed_out),
        "jailed": jailed_out,
    }

    rr_raw = load(RR_FILE).get(gid, {}) or {}
    reaction_roles = {}
    for msg_id, panel in rr_raw.items():
        if not isinstance(panel, dict):
            continue
        kind = "button" if panel.get("kind") == "button" else "reaction"
        embed = panel.get("embed") if isinstance(panel.get("embed"), dict) else {}
        roles_out = []
        if kind == "button":
            for role_id, meta in (panel.get("roles") or {}).items():
                if not isinstance(meta, dict):
                    meta = {}
                roles_out.append({
                    "key": str(role_id), "role_id": str(role_id),
                    "label": meta.get("label") or "", "emoji": meta.get("emoji") or "",
                    "style": meta.get("style") or "secondary",
                })
        else:
            for emoji, role_id in (panel.get("roles") or {}).items():
                roles_out.append({"key": str(emoji), "role_id": str(role_id), "emoji": str(emoji)})
        reaction_roles[str(msg_id)] = {
            "message_id": str(msg_id),
            "channel_id": str(panel.get("channel_id") or ""),
            "kind": kind,
            "exclusive": bool(panel.get("exclusive")),
            "title": embed.get("title"),
            "description": embed.get("description"),
            "roles": roles_out,
        }

    inv_raw = load("invites.json").get(gid, {}) or {}
    msg_raw = load("message_stats.json").get(gid, {}) or {}
    inviters = []
    for uid, entry in inv_raw.items():
        if not isinstance(entry, dict):
            continue
        total = int(entry.get("total") or 0)
        if total <= 0:
            continue
        inviters.append({
            "user_id": str(uid), "name": _member_name(guild, uid) or "Unknown member",
            "total": total, "real": int(entry.get("real") or 0),
            "left": int(entry.get("left") or 0), "fake": int(entry.get("fake") or 0),
        })
    inviters.sort(key=lambda item: (-item["total"], -item["real"], item["name"].lower()))
    message_stats = []
    for uid, entry in msg_raw.items():
        if not isinstance(entry, dict):
            continue
        total = int(entry.get("total") or 0)
        if total <= 0:
            continue
        message_stats.append({
            "user_id": str(uid), "name": _member_name(guild, uid) or "Unknown member",
            "total": total, "today": int(entry.get("today") or 0),
            "week": int(entry.get("week") or 0),
        })
    message_stats.sort(key=lambda item: (-item["total"], item["name"].lower()))
    invites = {
        "tracked_members": len(inv_raw),
        "inviters": inviters[:25],
        "message_stats": message_stats[:25],
    }

    eco = load("economy.json").get("global", {}) or {}
    board = []
    for uid, entry in eco.items():
        if not isinstance(entry, dict):
            continue
        wallet = int(entry.get("wallet") or 0)
        bank = int(entry.get("bank") or 0)
        board.append({
            "user_id": str(uid), "name": _member_name(guild, uid) or "Unknown member",
            "wallet": wallet, "bank": bank, "total": wallet + bank,
        })
    board.sort(key=lambda item: -item["total"])
    try:
        from cogs.economy import SHOP_ITEMS
        shop = [
            {
                "key": str(key), "name": str(item.get("name") or key),
                "price": int(item.get("price") or 0), "desc": str(item.get("desc") or ""),
                "category": str(item.get("category") or ""),
            }
            for key, item in SHOP_ITEMS.items() if isinstance(item, dict)
        ]
    except Exception:
        shop = []
    economy = {"leaderboard": board[:25], "shop": shop}

    rules_raw = load("rules.json").get(gid, {}) or {}
    rules = {}
    for name, panel in rules_raw.items():
        if not isinstance(panel, dict):
            continue
        rules[str(name)] = {
            "name": str(name),
            "title": str(panel.get("title") or name),
            "description": str(panel.get("description") or ""),
            "items": len(panel.get("items") or []),
            "posted": len(panel.get("posted") or []),
        }

    extra_owners = [
        {"id": str(uid), "name": _member_name(guild, uid) or "Unknown member"}
        for uid in get_extra_owners(guild.id)
    ]

    info = premium_utils.get_premium_info(guild.id)
    premium = {
        "active": bool(info.get("active")),
        "expires_at": info.get("expires_at"),
        "granted_by": str(info["granted_by"]) if info.get("granted_by") else None,
        "perks": list(premium_utils.PERKS),
        "limits": dict(premium_utils.get_limits(guild.id)),
    }

    has_grant, expires_at = noprefix_utils.get_guild_expiry_raw(guild.id)
    noprefix = {
        "enabled": bool(noprefix_utils.is_guild_noprefix(guild.id)),
        "has_grant": bool(has_grant),
        "expires_at": expires_at,
        "premium_allowed": bool(premium_utils.get_limit(guild.id, "noprefix")),
    }

    mass_roles = None
    if bot is not None and bot.get_cog("MassRoles") is not None:
        try:
            from cogs import mass_roles as mr
            op = mr._mass_ops.get(guild.id)
            if op:
                elapsed = (op.get("finished_at") or time.monotonic()) - (op.get("started_at") or time.monotonic())
                mass_roles = {
                    "mode": op.get("mode"), "role_id": str(op.get("role_id") or ""),
                    "total": int(op.get("total") or 0), "processed": int(op.get("processed") or 0),
                    "errors": int(op.get("errors") or 0), "done": bool(op.get("done")),
                    "cancelled": bool(op.get("cancelled")), "elapsed": int(max(0, elapsed)),
                }
        except Exception:
            mass_roles = None

    voice_channels = [{"id": str(c.id), "name": c.name} for c in getattr(guild, "voice_channels", [])]

    return {
        "moderation": moderation,
        "reaction_roles": reaction_roles,
        "invites": invites,
        "notifications": _notifications(guild.id),
        "economy": economy,
        "rules": rules,
        "extra_owners": extra_owners,
        "premium": premium,
        "noprefix": noprefix,
        "mass_roles": mass_roles,
        "voice_channels": voice_channels,
    }


def save_moderation(guild: discord.Guild, data) -> None:
    """Save the jail role from POST /api/guilds/{id}/settings."""
    if not isinstance(data, dict):
        return
    raw = data.get("role_id")
    jail = load("jail.json")
    entry = jail.setdefault(str(guild.id), {})
    config = entry.setdefault("config", {})
    if raw in (None, "", "null"):
        config.pop("role", None)
    else:
        try:
            config["role"] = int(raw)
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail="Invalid jail role id.")
    lock_channel = data.get("lock_channel")
    if lock_channel in (None, "", "null"):
        config.pop("channel", None)
    else:
        try:
            config["channel"] = int(lock_channel)
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail="Invalid jail lock channel id.")
    save("jail.json", jail)


def install(ws_app, auth=None) -> None:
    """Add the module API routes.

    Call install(ws_app) when utils/dashboard_auth.py is installed. Its
    middleware pins user_id and sends the internal x-api-secret header.
    Call install(ws_app, auth) to pass a custom login check instead.
    """
    if auth is None:
        from utils import dashboard_auth

        def _secret_auth(x_api_secret: str = "", authorization: str = ""):
            if dashboard_auth.is_internal(x_api_secret):
                return None
            expected = getattr(Config, "DASHBOARD_API_SECRET", "")
            if not expected:
                raise HTTPException(
                    status_code=503,
                    detail="Dashboard API disabled: DASHBOARD_API_SECRET is not set.",
                )
            if not x_api_secret or not secrets.compare_digest(x_api_secret, expected):
                raise HTTPException(status_code=401, detail="Invalid or missing API secret.")
            return None

        auth = _secret_auth

    def _user_id(session, raw) -> int:
        if session:
            return int(session["user_id"])
        if raw in (None, ""):
            raise HTTPException(status_code=400, detail="Missing verified user identity.")
        try:
            return int(raw)
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail="Invalid user identity.")

    def _managed_guild(guild_id: int, user_id: int):
        bot = getattr(ws_app.state, "bot", None)
        if not bot:
            raise HTTPException(status_code=503, detail="Bot is still starting up.")
        guild = bot.get_guild(guild_id)
        if not guild:
            raise HTTPException(status_code=404, detail="Bot is not in that server.")
        member = guild.get_member(user_id)
        perms = member.guild_permissions if member else None
        if not perms or not (perms.administrator or perms.manage_guild):
            raise HTTPException(status_code=403, detail="You don't have permission to manage this server.")
        return bot, guild

    def _has_owner_authority(bot, guild: discord.Guild, user_id: int) -> bool:
        if user_id == guild.owner_id:
            return True
        owners = set()
        for raw in (getattr(Config, "OWNER_IDS", None) or []):
            try:
                owners.add(int(raw))
            except (TypeError, ValueError):
                pass
        for raw in (getattr(bot, "owner_ids", None) or set()):
            try:
                owners.add(int(raw))
            except (TypeError, ValueError):
                pass
        return user_id in owners

    def _text_channel(guild: discord.Guild, raw_channel_id):
        try:
            channel_id = int(raw_channel_id)
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail="Choose a channel first.")
        channel = guild.get_channel(channel_id)
        if channel is None:
            channel = next(
                (item for item in getattr(guild, "channels", []) if getattr(item, "id", None) == channel_id),
                None,
            )
        if channel is None:
            raise HTTPException(status_code=404, detail="That channel no longer exists. Reload the page and pick the channel again.")
        channel_guild = getattr(channel, "guild", None)
        if channel_guild is None or getattr(channel_guild, "id", None) != guild.id:
            raise HTTPException(status_code=400, detail="Choose a channel from this server.")
        if not isinstance(channel, (discord.TextChannel, discord.Thread)):
            raise HTTPException(status_code=400, detail="Choose a text channel.")
        return channel

    async def _on_bot_loop(bot, coro):
        """Run a Discord action on the bot loop. FastAPI has its own loop."""
        loop = getattr(bot, "loop", None)
        if loop is None or (hasattr(loop, "is_closed") and loop.is_closed()):
            coro.close()
            raise HTTPException(status_code=503, detail="Bot is still starting up.")
        try:
            current = asyncio.get_running_loop()
        except RuntimeError:
            current = None
        if current is loop or not isinstance(loop, asyncio.AbstractEventLoop):
            return await coro
        future = asyncio.run_coroutine_threadsafe(coro, loop)
        return await asyncio.wrap_future(future)

    # ------------------------------------------------------------- reaction roles
    async def _sync_button_view(bot, guild: discord.Guild, message_id: str, panel: dict) -> None:
        channel = guild.get_channel(int(panel.get("channel_id") or 0))
        if channel is None:
            return
        from cogs.reaction_roles import ButtonRoleView, render_embed
        view = ButtonRoleView(message_id, panel.get("exclusive", False), panel.get("roles", {}))
        try:
            msg = await channel.fetch_message(int(message_id))
            await msg.edit(embed=render_embed(panel), view=view)
            bot.add_view(view, message_id=int(message_id))
        except (discord.NotFound, discord.Forbidden, discord.HTTPException):
            pass

    @ws_app.post("/api/guilds/{guild_id}/reaction-roles")
    async def api_create_reaction_panel(
        guild_id: int,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _user_id(session, payload.get("user_id")))
        channel = _text_channel(guild, payload.get("channel_id"))
        kind = str(payload.get("kind") or "reaction").strip().lower()
        if kind not in ("reaction", "button"):
            raise HTTPException(status_code=400, detail="Choose reaction or button panels.")

        data = load(RR_FILE)
        rr = dict(data.get(str(guild.id), {}) or {})
        limit = premium_utils.get_limit(guild.id, "max_reaction_panels") or 5
        if len(rr) >= limit:
            detail = f"You already have {len(rr)}/{limit} role panels."
            if not premium_utils.is_premium(guild.id):
                detail += " Premium servers get up to 15 panels."
            raise HTTPException(status_code=400, detail=detail)
        if kind == "button" and not premium_utils.is_premium(guild.id):
            raise HTTPException(status_code=403, detail="Button-style role panels are a Premium feature.")

        if kind == "button":
            default_title, default_desc = "Get your roles!", "Click a button below to get (or remove) a role."
            footer = None
        else:
            default_title, default_desc = "React to get roles!", "React to the emojis below to get a role."
            footer = "React below to get/remove roles"
        title = str(payload.get("title") or "").strip()[:256] or default_title
        description = str(payload.get("description") or "").strip()[:4096] or default_desc

        embed = discord.Embed(title=title, description=description, color=getattr(Config, "COLOR_INFO", 0x60C2FA))
        if footer:
            embed.set_footer(text=footer)
        try:
            msg = await _on_bot_loop(bot, channel.send(embed=embed))
        except HTTPException:
            raise
        except discord.Forbidden:
            raise HTTPException(status_code=403, detail="The bot cannot send messages in that channel.")
        except discord.HTTPException as exc:
            raise HTTPException(status_code=400, detail=f"Discord rejected the panel: {exc}")

        panel = {
            "channel_id": channel.id, "kind": kind, "exclusive": bool(payload.get("exclusive")),
            "roles": {},
            "embed": {"title": title, "description": description, "color": None,
                      "footer": footer, "image": None},
        }
        data.setdefault(str(guild.id), {})[str(msg.id)] = panel
        save(RR_FILE, data)
        return {"ok": True, "message_id": str(msg.id)}

    @ws_app.post("/api/guilds/{guild_id}/reaction-roles/{message_id}/roles")
    async def api_add_reaction_role(
        guild_id: int,
        message_id: str,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _user_id(session, payload.get("user_id")))
        data = load(RR_FILE)
        rr = data.get(str(guild.id), {}) or {}
        key = str(message_id)
        panel = rr.get(key)
        if not isinstance(panel, dict):
            raise HTTPException(status_code=404, detail="Role panel not found.")

        try:
            role = guild.get_role(int(payload.get("role_id") or 0))
        except (TypeError, ValueError):
            role = None
        if role is None:
            raise HTTPException(status_code=400, detail="Choose a role from this server.")

        kind = "button" if panel.get("kind") == "button" else "reaction"
        roles = panel.setdefault("roles", {})
        if kind == "button":
            if not premium_utils.is_premium(guild.id):
                raise HTTPException(status_code=403, detail="Button-style role panels are a Premium feature.")
            if len(roles) >= RR_MAX_BUTTONS:
                raise HTTPException(status_code=400, detail=f"A panel can hold at most {RR_MAX_BUTTONS} buttons.")
            style = str(payload.get("style") or "secondary").strip().lower()
            if style not in RR_BUTTON_STYLES:
                style = "secondary"
            label = str(payload.get("label") or "").strip()[:80] or role.name[:80]
            emoji = str(payload.get("emoji") or "").strip() or None
            roles[str(role.id)] = {"label": label, "emoji": emoji, "style": style}
            if payload.get("exclusive"):
                panel["exclusive"] = True
            rr[key] = panel
            data.setdefault(str(guild.id), {})[key] = panel
            save(RR_FILE, data)
            try:
                await _on_bot_loop(bot, _sync_button_view(bot, guild, key, panel))
            except HTTPException:
                raise
        else:
            emoji = str(payload.get("emoji") or "").strip()
            if not emoji:
                raise HTTPException(status_code=400, detail="Add an emoji first.")
            channel = guild.get_channel(int(panel.get("channel_id") or 0))
            if channel is None:
                raise HTTPException(status_code=404, detail="The panel channel no longer exists.")

            async def _add_reaction():
                msg = await channel.fetch_message(int(key))
                await msg.add_reaction(emoji)

            try:
                await _on_bot_loop(bot, _add_reaction())
            except HTTPException:
                raise
            except (discord.NotFound, discord.Forbidden, discord.HTTPException):
                raise HTTPException(status_code=400, detail="Invalid emoji or the bot cannot use it.")
            roles[emoji] = role.id
            if payload.get("exclusive"):
                panel["exclusive"] = True
            data.setdefault(str(guild.id), {})[key] = panel
            save(RR_FILE, data)
        return {"ok": True}

    @ws_app.delete("/api/guilds/{guild_id}/reaction-roles/{message_id}/roles")
    async def api_remove_reaction_role(
        guild_id: int,
        message_id: str,
        key: str = Query(...),
        user_id: int = Query(default=None),
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _user_id(session, user_id))
        data = load(RR_FILE)
        rr = data.get(str(guild.id), {}) or {}
        msg_key = str(message_id)
        panel = rr.get(msg_key)
        if not isinstance(panel, dict):
            raise HTTPException(status_code=404, detail="Role panel not found.")
        roles = panel.get("roles") or {}
        if key not in roles:
            raise HTTPException(status_code=404, detail="No role mapping found on that panel.")
        del roles[key]
        kind = "button" if panel.get("kind") == "button" else "reaction"
        if kind == "reaction" and not roles:
            rr.pop(msg_key, None)
        else:
            panel["roles"] = roles
            rr[msg_key] = panel
        data[str(guild.id)] = rr
        save(RR_FILE, data)
        if kind == "button":
            try:
                await _on_bot_loop(bot, _sync_button_view(bot, guild, msg_key, panel))
            except HTTPException:
                raise
        return {"ok": True}

    @ws_app.delete("/api/guilds/{guild_id}/reaction-roles/{message_id}")
    async def api_delete_reaction_panel(
        guild_id: int,
        message_id: str,
        user_id: int = Query(default=None),
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        _bot, guild = _managed_guild(guild_id, _user_id(session, user_id))
        data = load(RR_FILE)
        rr = data.get(str(guild.id), {}) or {}
        key = str(message_id)
        if key not in rr:
            raise HTTPException(status_code=404, detail="Role panel not found.")
        rr.pop(key)
        data[str(guild.id)] = rr
        save(RR_FILE, data)
        return {"ok": True}

    # ------------------------------------------------------------- notifications
    @ws_app.post("/api/guilds/{guild_id}/notifications/{platform}")
    async def api_add_notification(
        guild_id: int,
        platform: str,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _user_id(session, payload.get("user_id")))
        platform = platform.strip().lower()
        if platform not in NOTIFY_FILES:
            raise HTTPException(status_code=404, detail="Unknown notification platform.")
        channel = _text_channel(guild, payload.get("channel_id"))
        query = str(payload.get("query") or "").strip()
        if not query:
            raise HTTPException(status_code=400, detail="Add a channel name, handle or link first.")
        vtype = str(payload.get("type") or "").strip().lower()
        if not vtype:
            raise HTTPException(status_code=400, detail="Choose a notification type.")
        cog = bot.get_cog("YouTube")
        if cog is None:
            raise HTTPException(status_code=503, detail="Notification module is still starting up.")
        ok, text = await _on_bot_loop(bot, cog.core_add(platform, guild, query, channel, vtype))
        if not ok:
            raise HTTPException(status_code=400, detail=text)
        return {"ok": True, "message": text}

    @ws_app.delete("/api/guilds/{guild_id}/notifications/{platform}/{account_id}")
    async def api_remove_notification(
        guild_id: int,
        platform: str,
        account_id: str,
        vtype: str = Query(default="all", alias="type"),
        user_id: int = Query(default=None),
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _user_id(session, user_id))
        platform = platform.strip().lower()
        if platform not in NOTIFY_FILES:
            raise HTTPException(status_code=404, detail="Unknown notification platform.")
        cog = bot.get_cog("YouTube")
        if cog is None:
            raise HTTPException(status_code=503, detail="Notification module is still starting up.")
        ok, text = await _on_bot_loop(bot, cog.core_remove(platform, guild, account_id, (vtype or "all").strip().lower()))
        if not ok:
            raise HTTPException(status_code=400, detail=text)
        return {"ok": True, "message": text}

    # -------------------------------------------------------------- extra owners
    @ws_app.post("/api/guilds/{guild_id}/extra-owners")
    async def api_add_extra_owner(
        guild_id: int,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _user_id(session, payload.get("user_id")))
        actor_id = _user_id(session, payload.get("user_id"))
        if not _has_owner_authority(bot, guild, actor_id):
            raise HTTPException(status_code=403, detail="Only the server owner or a bot owner can change Extra Owners.")
        try:
            target_id = int(payload.get("target_id"))
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail="Enter a valid member ID.")
        if target_id == guild.owner_id:
            raise HTTPException(status_code=400, detail="The server owner already has full access.")
        if guild.get_member(target_id) is None:
            raise HTTPException(status_code=400, detail="That member is not in this server.")
        if not add_extra_owner(guild.id, target_id):
            raise HTTPException(status_code=400, detail="That member is already an Extra Owner.")
        return {"ok": True, "extra_owners": [str(uid) for uid in get_extra_owners(guild.id)]}

    @ws_app.delete("/api/guilds/{guild_id}/extra-owners/{target_id}")
    async def api_remove_extra_owner(
        guild_id: int,
        target_id: int,
        user_id: int = Query(default=None),
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _user_id(session, user_id))
        actor_id = _user_id(session, user_id)
        if not _has_owner_authority(bot, guild, actor_id):
            raise HTTPException(status_code=403, detail="Only the server owner or a bot owner can change Extra Owners.")
        if not remove_extra_owner(guild.id, int(target_id)):
            raise HTTPException(status_code=404, detail="That member is not an Extra Owner.")
        return {"ok": True, "extra_owners": [str(uid) for uid in get_extra_owners(guild.id)]}

    # --------------------------------------------------------------- no-prefix
    @ws_app.post("/api/guilds/{guild_id}/noprefix/toggle")
    async def api_toggle_noprefix(
        guild_id: int,
        payload: dict | None = None,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        _bot, guild = _managed_guild(guild_id, _user_id(session, (payload or {}).get("user_id")))
        new_state = noprefix_utils.toggle_guild(guild.id)
        if new_state is None:
            raise HTTPException(
                status_code=400,
                detail="This server doesn't have no-prefix access to toggle. Ask the bot owner for a grant.",
            )
        return {"ok": True, "enabled": bool(new_state)}

    # ------------------------------------------------------------------- rules
    @ws_app.delete("/api/guilds/{guild_id}/rules/{name}")
    async def api_delete_rules_panel(
        guild_id: int,
        name: str,
        user_id: int = Query(default=None),
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        _bot, guild = _managed_guild(guild_id, _user_id(session, user_id))
        data = load("rules.json")
        panels = data.get(str(guild.id), {}) or {}
        key = name.strip().lower()
        if key not in panels:
            raise HTTPException(status_code=404, detail="Rules panel not found.")
        panels.pop(key)
        if panels:
            data[str(guild.id)] = panels
        else:
            data.pop(str(guild.id), None)
        save("rules.json", data)
        return {"ok": True}

    # -------------------------------------------------------------- mass roles
    @ws_app.post("/api/guilds/{guild_id}/mass-roles")
    async def api_start_mass_roles(
        guild_id: int,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        uid = _user_id(session, payload.get("user_id"))
        bot, guild = _managed_guild(guild_id, uid)
        cog = bot.get_cog("MassRoles")
        if cog is None:
            raise HTTPException(status_code=503, detail="Mass Roles module is still starting up.")
        mode = str(payload.get("mode") or "add").strip().lower()
        if mode not in ("add", "remove"):
            raise HTTPException(status_code=400, detail="Choose add or remove.")
        try:
            role = guild.get_role(int(payload.get("role_id") or 0))
        except (TypeError, ValueError):
            role = None
        if role is None:
            raise HTTPException(status_code=400, detail="Choose a role first.")
        filter_role = None
        raw_filter = payload.get("filter_role_id")
        if raw_filter not in (None, ""):
            try:
                filter_role = guild.get_role(int(raw_filter))
            except (TypeError, ValueError):
                filter_role = None
            if filter_role is None:
                raise HTTPException(status_code=400, detail="The filter role no longer exists.")
        error = cog._validate_role(guild, role)
        if error:
            raise HTTPException(status_code=400, detail=error)

        from cogs import mass_roles as mr
        running = mr._mass_ops.get(guild.id)
        if running and not running.get("done") and not running.get("cancelled"):
            raise HTTPException(status_code=409, detail="A mass role operation is already running in this server.")
        targets = cog._gather_targets(guild, role, mode, filter_role, bool(payload.get("include_bots")))
        if not targets:
            action = "already have" if mode == "add" else "do not have"
            raise HTTPException(status_code=400, detail=f"Nothing to do. Every matching member {action} that role.")

        loop = getattr(bot, "loop", None)
        if loop is None or (hasattr(loop, "is_running") and not loop.is_running()):
            raise HTTPException(status_code=503, detail="Bot is still starting up.")
        mr._mass_ops[guild.id] = {
            "mode": mode, "role_id": role.id, "total": len(targets), "processed": 0,
            "errors": 0, "started_at": time.monotonic(), "done": False, "cancelled": False,
        }
        coro = cog._run_mass_op(guild.id, mode, role.id, None, uid, [m.id for m in targets])
        try:
            asyncio.run_coroutine_threadsafe(coro, loop)
        except RuntimeError:
            coro.close()
            mr._mass_ops.pop(guild.id, None)
            raise HTTPException(status_code=503, detail="Bot is still starting up.")
        return {"ok": True, "total": len(targets)}

    # -------------------------------------------------------------- jail lockdown
    @ws_app.post("/api/guilds/{guild_id}/jail-lock")
    async def api_start_jail_lock(
        guild_id: int,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _user_id(session, payload.get("user_id")))
        cog = bot.get_cog("Moderation")
        if cog is None:
            raise HTTPException(status_code=503, detail="Moderation module is still starting up.")
        jail = load("jail.json").get(str(guild.id), {}) or {}
        config = jail.get("config") or {}
        role = guild.get_role(int(config.get("role") or 0))
        if role is None:
            raise HTTPException(status_code=400, detail="Set a jail role first.")
        try:
            channel = guild.get_channel(int(payload.get("channel_id") or 0))
        except (TypeError, ValueError):
            channel = None
        if channel is None or not isinstance(channel, (discord.TextChannel, discord.Thread)):
            raise HTTPException(status_code=400, detail="Choose a valid jail log channel.")

        state = JAIL_LOCK_STATES.setdefault(str(guild.id), {})
        if state.get("running"):
            raise HTTPException(status_code=409, detail="A jail lockdown is already running in this server.")
        state.update({
            "running": True,
            "processed": 0,
            "total": 0,
            "locked": 0,
            "report": "",
        })

        async def progress(processed: int, total: int, locked: int):
            state.update({"processed": processed, "total": total, "locked": locked})

        async def run():
            try:
                report = await cog._jail_lock_report(guild, role, channel, progress)
                state.update({"running": False, "report": report})
            except asyncio.CancelledError:
                state.update({"running": False, "report": "Jail lockdown was cancelled."})
            except Exception as exc:
                state.update({"running": False, "report": f"Jail lockdown failed: {exc}"})

        loop = getattr(bot, "loop", None)
        if loop is None or (hasattr(loop, "is_running") and not loop.is_running()):
            state.update({"running": False, "report": "Bot is still starting up."})
            raise HTTPException(status_code=503, detail="Bot is still starting up.")
        asyncio.run_coroutine_threadsafe(run(), loop)
        return {"ok": True, "running": True}

    @ws_app.get("/api/guilds/{guild_id}/jail-lock/status")
    async def api_jail_lock_status(
        guild_id: int,
        user_id: int = Query(default=None),
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = auth(x_api_secret, authorization)
        _bot, _guild = _managed_guild(guild_id, _user_id(session, user_id))
        state = JAIL_LOCK_STATES.get(str(guild_id), {})
        return {
            "running": bool(state.get("running")),
            "processed": int(state.get("processed") or 0),
            "total": int(state.get("total") or 0),
            "locked": int(state.get("locked") or 0),
            "report": str(state.get("report") or ""),
        }
