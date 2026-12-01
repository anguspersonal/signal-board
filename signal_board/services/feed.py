from __future__ import annotations

import asyncio

from signal_board.constants import RATING_DIMENSIONS
from signal_board.models import FeedItem
from signal_board.supabase_client import SupabaseClient


async def get_activity_feed(
    sb: SupabaseClient,
    access_token: str | None = None,
    limit: int = 25,
) -> list[FeedItem]:
    """Build a unified chronological activity feed from startups, ratings, and comments."""
    startups_rows, ratings_rows, comments_rows = await asyncio.gather(
        sb.rest_select(
            "startups",
            params={"select": "id,name,user_id,created_at", "order": "created_at.desc", "limit": str(limit)},
            access_token=access_token,
        ),
        sb.rest_select(
            "startup_ratings",
            params={
                "select": "id,startup_id,user_id,dimension,score,created_at",
                "most_recent_from_user": "eq.true",
                "order": "created_at.desc",
                "limit": str(limit),
            },
            access_token=access_token,
        ),
        sb.rest_select(
            "startup_comments",
            params={
                "select": "id,startup_id,user_id,content,created_at",
                "is_deleted": "eq.false",
                "order": "created_at.desc",
                "limit": str(limit),
            },
            access_token=access_token,
        ),
    )

    startup_names = {str(s["id"]): s["name"] for s in startups_rows}
    missing_startup_ids = sorted(
        {
            str(r["startup_id"])
            for r in (*ratings_rows, *comments_rows)
            if str(r["startup_id"]) not in startup_names
        }
    )
    user_ids = sorted(
        {
            str(row["user_id"])
            for row in (*startups_rows, *ratings_rows, *comments_rows)
            if row.get("user_id")
        }
    )

    async def _fetch_missing_startups() -> list[dict]:
        if not missing_startup_ids:
            return []
        return await sb.rest_select(
            "startups",
            params={"select": "id,name", "id": f"in.({','.join(missing_startup_ids)})"},
            access_token=access_token,
        )

    async def _fetch_users() -> list[dict]:
        if not user_ids:
            return []
        return await sb.rest_select(
            "users",
            params={"select": "id,name", "id": f"in.({','.join(user_ids)})"},
            access_token=access_token,
        )

    extra_startups, user_rows = await asyncio.gather(_fetch_missing_startups(), _fetch_users())
    for s in extra_startups:
        startup_names[str(s["id"])] = s["name"]
    users_by_id = {str(u["id"]): u.get("name") or "Someone" for u in user_rows}

    items: list[FeedItem] = []
    for s in startups_rows:
        items.append(
            FeedItem(
                kind="startup",
                id=str(s["id"]),
                startup_id=str(s["id"]),
                startup_name=s["name"],
                actor_name=users_by_id.get(str(s["user_id"]), "Someone"),
                summary="added a new startup",
                created_at=str(s["created_at"]),
            )
        )
    for r in ratings_rows:
        sid = str(r["startup_id"])
        dim_label = RATING_DIMENSIONS.get(r["dimension"], r["dimension"])
        items.append(
            FeedItem(
                kind="rating",
                id=str(r["id"]),
                startup_id=sid,
                startup_name=startup_names.get(sid, "Startup"),
                actor_name=users_by_id.get(str(r["user_id"]), "Someone"),
                summary=f"rated {dim_label} {r['score']}/5",
                created_at=str(r["created_at"]),
            )
        )
    for c in comments_rows:
        sid = str(c["startup_id"])
        snippet = (c.get("content") or "").strip()
        if len(snippet) > 120:
            snippet = snippet[:117] + "..."
        items.append(
            FeedItem(
                kind="comment",
                id=str(c["id"]),
                startup_id=sid,
                startup_name=startup_names.get(sid, "Startup"),
                actor_name=users_by_id.get(str(c["user_id"]), "Someone"),
                summary=f'commented: "{snippet}"',
                created_at=str(c["created_at"]),
            )
        )

    items.sort(key=lambda i: i.created_at, reverse=True)
    return items[:limit]
