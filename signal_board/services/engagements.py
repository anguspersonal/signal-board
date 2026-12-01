from __future__ import annotations

from typing import Literal

from signal_board.supabase_client import SupabaseClient

EngagementType = Literal["saved", "interest"]


async def toggle_engagement(
    sb: SupabaseClient,
    *,
    startup_id: str,
    user_id: str,
    engagement_type: EngagementType,
    access_token: str | None = None,
) -> bool:
    """Toggle saved or interest state for a user/startup pair. Returns new state."""
    existing = await sb.rest_select(
        "startup_engagements",
        params={
            "select": "id",
            "startup_id": f"eq.{startup_id}",
            "user_id": f"eq.{user_id}",
            "type": f"eq.{engagement_type}",
        },
        access_token=access_token,
    )
    if existing:
        await sb.rest_delete(
            "startup_engagements",
            params={
                "startup_id": f"eq.{startup_id}",
                "user_id": f"eq.{user_id}",
                "type": f"eq.{engagement_type}",
            },
            access_token=access_token,
        )
        return False

    await sb.rest_insert(
        "startup_engagements",
        payload={
            "startup_id": startup_id,
            "user_id": user_id,
            "type": engagement_type,
        },
        access_token=access_token,
    )
    return True
