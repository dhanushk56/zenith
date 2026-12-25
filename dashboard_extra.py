"""Dashboard API routes for giveaways and the embed builder.

Copy this file to utils/dashboard_extra.py in the bot folder.
Then in main.py change:
    from utils import dashboard_auth
    dashboard_auth.install(ws_app)
to:
    from utils import dashboard_auth, dashboard_extra
    dashboard_auth.install(ws_app)
    dashboard_extra.install(ws_app)

Restart the bot after the change. The website can then:
    GET  /api/guilds/{id}/giveaways
    POST /api/guilds/{id}/giveaways
    POST /api/guilds/{id}/giveaways/{custom_id}/end
    POST /api/guilds/{id}/giveaways/{custom_id}/reroll
    POST /api/guilds/{id}/embed
"""
from __future__ import annotations

import asyncio
import random
import secrets
from datetime import datetime, timedelta, timezone

import discord
from fastapi import Header, HTTPException, Query

from config import Config
from utils import dashboard_auth
from utils.data import load, save
from utils.embed import build

GW_FILE = "giveaways.json"


def _require_secret(x_api_secret: str) -> None:
    if dashboard_auth.is_internal(x_api_secret):
        return
    expected = getattr(Config, "DASHBOARD_API_SECRET", "")
    if not expected:
        raise HTTPException(status_code=503, detail="Dashboard API disabled: DASHBOARD_API_SECRET is not set.")
    if not x_api_secret or not secrets.compare_digest(x_api_secret, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing API secret.")


def _whole(value, name: str, minimum: int, maximum: int, default=None) -> int:
    if value in (None, ""):
        if default is not None:
            return default
        raise HTTPException(status_code=400, detail=f"{name} is required.")
    if isinstance(value, bool):
        raise HTTPException(status_code=400, detail=f"{name} must be a whole number.")
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail=f"{name} must be a whole number.")
    if number < minimum or number > maximum:
        raise HTTPException(status_code=400, detail=f"{name} must be between {minimum} and {maximum}.")
    return number


def _id_list(raw) -> list[int]:
    if not isinstance(raw, (list, tuple)):
        return []
    result = []
    for item in raw:
        if isinstance(item, bool):
            continue
        try:
            number = int(item)
        except (TypeError, ValueError):
            continue
        if number > 0:
            result.append(number)
    return result


def _bonus_map(raw) -> dict[int, int]:
    result = {}
    if not isinstance(raw, dict):
        return result
    for key, value in raw.items():
        if isinstance(key, bool) or isinstance(value, bool):
            continue
        try:
            role_id = int(key)
            bonus = int(value)
        except (TypeError, ValueError):
            continue
        if role_id > 0 and 0 < bonus <= 50:
            result[role_id] = bonus
    return result


def _find_giveaway(guild_id: int, giveaway_id: str):
    data = load(GW_FILE)
    guild_data = data.get(str(guild_id), {})
    for message_id, gw in guild_data.items():
        if isinstance(gw, dict) and str(gw.get("custom_id")) == str(giveaway_id):
            return data, str(message_id), gw
    return data, None, None


def install(ws_app, auth=None) -> None:
    """`auth` is main.py's _require_secret(x_api_secret, authorization). It accepts the Discord
    login session the website sends and returns that session, so the routes below work with
    the same login as the rest of the dashboard."""
    running: dict[int, asyncio.Task] = {}

    def _auth(x_api_secret: str, authorization: str):
        if auth is not None:
            return auth(x_api_secret, authorization)
        _require_secret(x_api_secret)
        return None

    def _uid(session, raw):
        """A logged-in session can only act as its own Discord account."""
        if session:
            return int(session["user_id"])
        return raw

    def _managed_guild(guild_id: int, user_id) -> tuple:
        bot = getattr(ws_app.state, "bot", None)
        if not bot:
            raise HTTPException(status_code=503, detail="Bot is still starting up.")
        guild = bot.get_guild(guild_id)
        if not guild:
            raise HTTPException(status_code=404, detail="Bot is not in that server.")
        if user_id in (None, ""):
            raise HTTPException(status_code=403, detail="You don't have permission to manage this server.")
        try:
            uid = int(user_id)
        except (TypeError, ValueError):
            raise HTTPException(status_code=403, detail="You don't have permission to manage this server.")
        member = guild.get_member(uid)
        if not member:
            raise HTTPException(status_code=403, detail="You don't have permission to manage this server.")
        perms = member.guild_permissions
        if not (perms.administrator or perms.manage_guild):
            raise HTTPException(status_code=403, detail="You don't have permission to manage this server.")
        return bot, guild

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

    async def _cancel_timers(bot, message_id: int) -> None:
        cog = bot.get_cog("Giveaway")
        task = None
        if cog is not None and hasattr(cog, "_running"):
            task = cog._running.pop(message_id, None)
        if task is not None:
            task.cancel()
        task = running.pop(message_id, None)
        if task is not None:
            task.cancel()

    async def _schedule_timer(bot, guild_id: int, channel_id: int, message_id: int, giveaway_id: str, seconds: float) -> None:
        cog = bot.get_cog("Giveaway")
        if cog is not None and hasattr(cog, "_timer") and hasattr(cog, "_running"):
            task = asyncio.create_task(cog._timer(guild_id, channel_id, message_id, giveaway_id, seconds))
            cog._running[message_id] = task
        else:
            task = asyncio.create_task(
                _sleep_then_end(bot, guild_id, channel_id, message_id, giveaway_id, seconds)
            )
            running[message_id] = task

    async def _sleep_then_end(bot, guild_id: int, channel_id: int, message_id: int, giveaway_id: str, delay: float):
        await asyncio.sleep(max(0.0, delay))
        from cogs.giveaway import _end_giveaway
        await _end_giveaway(bot, guild_id, channel_id, message_id, giveaway_id)

    # ------------------------------------------------------------------ giveaways
    @ws_app.get("/api/guilds/{guild_id}/giveaways")
    async def api_list_giveaways(
        guild_id: int,
        user_id: int = Query(...),
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = _auth(x_api_secret, authorization)
        _bot, guild = _managed_guild(guild_id, _uid(session, user_id))
        stored = load(GW_FILE).get(str(guild.id), {})
        raw = stored if isinstance(stored, dict) else {}
        items = []
        for message_id, gw in raw.items():
            if not isinstance(gw, dict):
                continue
            item = dict(gw)
            item["message_id"] = str(gw.get("message_id", message_id))
            items.append(item)
        items.sort(key=lambda g: (bool(g.get("ended")), str(g.get("ends_at") or "")))
        return {"giveaways": items}

    @ws_app.post("/api/guilds/{guild_id}/giveaways")
    async def api_start_giveaway(
        guild_id: int,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = _auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _uid(session, payload.get("user_id")))

        prize = str(payload.get("prize") or "").strip()
        if not prize:
            raise HTTPException(status_code=400, detail="Add a prize name first.")
        if len(prize) > 256:
            raise HTTPException(status_code=400, detail="Keep the prize name under 256 characters.")

        channel = _text_channel(guild, payload.get("channel_id"))
        winners = _whole(payload.get("winners"), "Winners", 1, 20, default=1)
        duration_minutes = _whole(payload.get("duration_minutes"), "Duration", 1, 10_000_000, default=60)

        custom_text = payload.get("custom_text")
        if custom_text is not None:
            custom_text = str(custom_text).strip() or None
        if custom_text and len(custom_text) > 2000:
            raise HTTPException(status_code=400, detail="Keep the custom text under 2000 characters.")

        min_messages = _whole(payload.get("min_messages"), "Minimum total messages", 0, 1_000_000, default=0)
        min_weekly = _whole(payload.get("min_weekly_messages"), "Minimum weekly messages", 0, 1_000_000, default=0)
        min_daily = _whole(payload.get("min_daily_messages"), "Minimum daily messages", 0, 100_000, default=0)
        required_roles = _id_list(payload.get("required_roles"))
        bypass_roles = _id_list(payload.get("bypass_roles"))
        bonus_roles = _bonus_map(payload.get("bonus_roles"))

        requirements = {}
        if min_messages > 0:
            requirements["min_messages"] = min_messages
        if min_weekly > 0:
            requirements["min_weekly_messages"] = min_weekly
        if min_daily > 0:
            requirements["min_daily_messages"] = min_daily
        if required_roles:
            requirements["required_roles"] = required_roles
        if bypass_roles:
            requirements["bypass_roles"] = bypass_roles
        if bonus_roles:
            requirements["bonus_roles"] = {str(k): v for k, v in bonus_roles.items()}

        stored = load(GW_FILE).get(str(guild.id), {})
        existing = stored if isinstance(stored, dict) else {}
        active_count = sum(1 for g in existing.values() if isinstance(g, dict) and not g.get("ended", False))
        try:
            from utils import premium
            limit = int(premium.get_limit(guild.id, "max_giveaways") or 2)
        except Exception:
            limit = 2
        if active_count >= limit:
            raise HTTPException(
                status_code=400,
                detail=f"You already have {active_count}/{limit} active giveaways running.",
            )

        used_ids = {str(g.get("custom_id")) for g in existing.values() if isinstance(g, dict)}
        giveaway_id = ""
        for _ in range(100):
            candidate = f"{random.randint(0, 9999):04d}"
            if candidate not in used_ids:
                giveaway_id = candidate
                break
        if not giveaway_id:
            raise HTTPException(status_code=503, detail="Could not make a giveaway ID. Try again.")

        seconds = duration_minutes * 60
        ends_at = datetime.now(timezone.utc) + timedelta(seconds=seconds)
        gw = {
            "prize": prize,
            "winners": winners,
            "host_id": int(_uid(session, payload.get("user_id"))),
            "channel_id": channel.id,
            "ends_at": ends_at.isoformat(),
            "ended": False,
            "winner_ids": [],
            "entries": [],
            "custom_id": giveaway_id,
            "custom_text": custom_text,
            "requirements": requirements,
        }

        async def _post_giveaway():
            from cogs.giveaway import GiveawayView
            view = GiveawayView(giveaway_id, bot, gw)
            return await channel.send(view=view)

        try:
            msg = await _on_bot_loop(bot, _post_giveaway())
        except discord.Forbidden:
            raise HTTPException(status_code=403, detail="The bot cannot send messages in that channel.")
        except discord.HTTPException as exc:
            raise HTTPException(status_code=400, detail=f"Discord rejected the giveaway: {exc}")
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Could not post the giveaway on Discord: {exc}")

        data = load(GW_FILE)
        if not isinstance(data.get(str(guild.id)), dict):
            data[str(guild.id)] = {}
        data[str(guild.id)][str(msg.id)] = gw
        save(GW_FILE, data)

        await _on_bot_loop(
            bot,
            _schedule_timer(bot, guild.id, channel.id, msg.id, giveaway_id, seconds),
        )

        result = dict(gw)
        result["message_id"] = str(msg.id)
        return {"ok": True, "id": giveaway_id, "giveaway": result}

    @ws_app.post("/api/guilds/{guild_id}/giveaways/{giveaway_id}/end")
    async def api_end_giveaway(
        guild_id: int,
        giveaway_id: str,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = _auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _uid(session, payload.get("user_id")))
        _data, message_id, gw = _find_giveaway(guild.id, giveaway_id)
        if gw is None:
            raise HTTPException(status_code=404, detail="Giveaway not found.")
        if gw.get("ended"):
            raise HTTPException(status_code=400, detail="This giveaway has already ended.")

        await _on_bot_loop(bot, _cancel_timers(bot, int(message_id)))
        from cogs.giveaway import _end_giveaway
        try:
            await _on_bot_loop(
                bot,
                _end_giveaway(bot, guild.id, int(gw.get("channel_id") or 0), int(message_id), str(giveaway_id)),
            )
        except discord.Forbidden:
            raise HTTPException(
                status_code=403,
                detail="The bot cannot post in the giveaway channel. Check its Send Messages permission.",
            )
        except discord.HTTPException as exc:
            raise HTTPException(status_code=400, detail=f"Discord rejected the giveaway end: {exc}")
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Could not end the giveaway on Discord: {exc}")

        after_stored = load(GW_FILE).get(str(guild.id), {})
        after = (after_stored.get(str(message_id), {}) if isinstance(after_stored, dict) else {}) or {}
        if not isinstance(after, dict) or not after.get("ended"):
            raise HTTPException(
                status_code=400,
                detail="The giveaway could not be ended. Its channel or message may be deleted.",
            )
        return {"ok": True, "id": str(giveaway_id), "winners": after.get("winner_ids", [])}

    @ws_app.post("/api/guilds/{guild_id}/giveaways/{giveaway_id}/reroll")
    async def api_reroll_giveaway(
        guild_id: int,
        giveaway_id: str,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = _auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _uid(session, payload.get("user_id")))
        data, message_id, gw = _find_giveaway(guild.id, giveaway_id)
        if gw is None:
            raise HTTPException(status_code=404, detail="Giveaway not found.")
        if not gw.get("ended"):
            raise HTTPException(status_code=400, detail="This giveaway has not ended yet.")

        entries = [int(e) for e in (gw.get("entries") or []) if str(e).isdigit()]
        unique_entries = list(set(entries))
        if not unique_entries:
            raise HTTPException(status_code=400, detail="No valid entries to reroll.")

        count = _whole(payload.get("winners"), "Winners", 1, 20, default=1)
        new_winners = random.sample(unique_entries, min(count, len(unique_entries)))
        mentions = ", ".join(f"<@{w}>" for w in new_winners)

        channel = guild.get_channel(int(gw.get("channel_id") or 0))
        if channel is None:
            raise HTTPException(status_code=400, detail="The giveaway channel no longer exists.")
        async def _post_reroll():
            card = build(
                title="🎊 Rerolled",
                description=f"New winner(s) for **{gw.get('prize', 'Giveaway')}**: {mentions}!",
                color=Config.COLOR_OK,
                bot=bot,
            )
            return await channel.send(view=card)

        try:
            await _on_bot_loop(bot, _post_reroll())
        except discord.Forbidden:
            raise HTTPException(status_code=403, detail="The bot cannot send messages in the giveaway channel.")
        except discord.HTTPException as exc:
            raise HTTPException(status_code=400, detail=f"Discord rejected the reroll: {exc}")
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Could not post the reroll on Discord: {exc}")

        gw["winner_ids"] = new_winners
        data[str(guild.id)][str(message_id)] = gw
        save(GW_FILE, data)
        return {"ok": True, "id": str(giveaway_id), "winners": new_winners}

    # ---------------------------------------------------------------------- embed
    @ws_app.post("/api/guilds/{guild_id}/embed")
    async def api_send_embed(
        guild_id: int,
        payload: dict,
        x_api_secret: str = Header(default=""),
        authorization: str = Header(default=""),
    ):
        session = _auth(x_api_secret, authorization)
        bot, guild = _managed_guild(guild_id, _uid(session, payload.get("user_id")))
        channel = _text_channel(guild, payload.get("channel_id"))

        content = payload.get("content")
        if content is not None and not isinstance(content, str):
            raise HTTPException(status_code=400, detail="Message text must be plain text.")
        if isinstance(content, str):
            content = content.strip() or None
        if content and len(content) > 2000:
            raise HTTPException(status_code=400, detail="Message text must be 2000 characters or fewer.")

        raw_embed = payload.get("embed")
        embed = None
        if raw_embed is not None:
            if not isinstance(raw_embed, dict):
                raise HTTPException(status_code=400, detail="Embed must be a JSON object.")
            try:
                embed = discord.Embed.from_dict(raw_embed)
            except Exception:
                raise HTTPException(status_code=400, detail="Check the embed values and try again.")
            if len(embed) > 6000:
                raise HTTPException(status_code=400, detail="Embed is too long. Keep the total text under 6000 characters.")
            if len(embed.fields) > 25:
                raise HTTPException(status_code=400, detail="Discord embeds can hold up to 25 fields.")
            if embed.title and len(embed.title) > 256:
                raise HTTPException(status_code=400, detail="Embed title must be 256 characters or fewer.")
            if embed.description and len(embed.description) > 4096:
                raise HTTPException(status_code=400, detail="Embed description must be 4096 characters or fewer.")
            for field in embed.fields:
                if len(field.name or "") > 256 or len(field.value or "") > 1024:
                    raise HTTPException(
                        status_code=400,
                        detail="Each field name must be 256 characters or fewer and each value 1024 characters or fewer.",
                    )

        if content is None and embed is None:
            raise HTTPException(status_code=400, detail="Add a message, title or description before sending.")

        try:
            msg = await _on_bot_loop(bot, channel.send(content=content, embed=embed))
        except discord.Forbidden:
            raise HTTPException(status_code=403, detail="The bot cannot send messages in that channel.")
        except discord.HTTPException as exc:
            raise HTTPException(status_code=400, detail=f"Discord rejected the embed: {exc}")
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Could not send the embed on Discord: {exc}")
        return {"ok": True, "message_id": str(msg.id)}
