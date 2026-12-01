from __future__ import annotations

import uuid

from signal_board.models import UserProfile
from signal_board.supabase_client import SupabaseClient


async def get_profile(
    sb: SupabaseClient,
    user_id: str,
    access_token: str | None = None,
) -> UserProfile | None:
    rows = await sb.rest_select(
        "users",
        params={"select": "id,name,profile_pic_url,created_at", "id": f"eq.{user_id}"},
        access_token=access_token,
    )
    if not rows:
        return None
    r = rows[0]
    return UserProfile(
        id=str(r["id"]),
        name=r.get("name"),
        profile_pic_url=r.get("profile_pic_url"),
        created_at=r.get("created_at"),
    )


async def upsert_profile(
    sb: SupabaseClient,
    *,
    user_id: str,
    name: str,
    profile_pic_url: str | None = None,
    access_token: str | None = None,
) -> UserProfile:
    payload: dict[str, object] = {"id": user_id, "name": name.strip()}
    if profile_pic_url is not None:
        payload["profile_pic_url"] = profile_pic_url
    rows = await sb.rest_insert(
        "users",
        payload=payload,
        access_token=access_token,
        upsert=True,
        on_conflict="id",
    )
    r = rows[0]
    return UserProfile(
        id=str(r["id"]),
        name=r.get("name"),
        profile_pic_url=r.get("profile_pic_url"),
        created_at=r.get("created_at"),
    )


async def upload_avatar(
    sb: SupabaseClient,
    user_id: str,
    filename: str,
    data: bytes,
    content_type: str,
    access_token: str | None = None,
) -> str:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "png"
    object_path = f"{user_id}/avatar-{uuid.uuid4().hex}.{ext}"
    return await sb.storage_upload(
        bucket="avatars",
        path=object_path,
        data=data,
        content_type=content_type or "image/png",
        access_token=access_token,
    )
