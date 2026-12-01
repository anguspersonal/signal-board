from __future__ import annotations

import asyncio

from signal_board.models import UserProfile
from signal_board.supabase_client import SupabaseClient


async def list_network_users(
    sb: SupabaseClient,
    current_user_id: str,
    access_token: str | None = None,
) -> list[UserProfile]:
    users_rows, follows_rows = await asyncio.gather(
        sb.rest_select(
            "users",
            params={"select": "id,name,profile_pic_url,created_at", "order": "name.asc"},
            access_token=access_token,
        ),
        sb.rest_select(
            "follows",
            params={"select": "followee_id", "follower_id": f"eq.{current_user_id}"},
            access_token=access_token,
        ),
    )
    following_ids = {str(f["followee_id"]) for f in follows_rows}
    profiles: list[UserProfile] = []
    for u in users_rows:
        uid = str(u["id"])
        if uid == current_user_id:
            continue
        profiles.append(
            UserProfile(
                id=uid,
                name=u.get("name") or "Anonymous",
                profile_pic_url=u.get("profile_pic_url"),
                created_at=u.get("created_at"),
                is_following=uid in following_ids,
            )
        )
    return profiles


async def toggle_follow(
    sb: SupabaseClient,
    *,
    follower_id: str,
    followee_id: str,
    access_token: str | None = None,
) -> bool:
    existing = await sb.rest_select(
        "follows",
        params={
            "select": "followee_id",
            "follower_id": f"eq.{follower_id}",
            "followee_id": f"eq.{followee_id}",
        },
        access_token=access_token,
    )
    if existing:
        await sb.rest_delete(
            "follows",
            params={"follower_id": f"eq.{follower_id}", "followee_id": f"eq.{followee_id}"},
            access_token=access_token,
        )
        return False

    await sb.rest_insert(
        "follows",
        payload={"follower_id": follower_id, "followee_id": followee_id},
        access_token=access_token,
    )
    return True
