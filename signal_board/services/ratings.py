from __future__ import annotations

from typing import Any

from signal_board.constants import RATING_DIMENSIONS
from signal_board.supabase_client import SupabaseClient


async def submit_rating(
    sb: SupabaseClient,
    *,
    startup_id: str,
    user_id: str,
    dimension: str,
    score: int,
    comment: str | None = None,
    visibility: str = "public",
    access_token: str | None = None,
) -> dict[str, Any]:
    """Record a rating while preserving unique_latest_rating_per_user_dimension."""
    if dimension not in RATING_DIMENSIONS:
        raise ValueError(f"Unknown rating dimension: {dimension}")
    if not (1 <= score <= 5):
        raise ValueError("Score must be between 1 and 5.")

    # Mark any previous latest rating for this (user, startup, dimension) as historical
    await sb.rest_update(
        "startup_ratings",
        params={
            "user_id": f"eq.{user_id}",
            "startup_id": f"eq.{startup_id}",
            "dimension": f"eq.{dimension}",
            "most_recent_from_user": "eq.true",
        },
        payload={"most_recent_from_user": False},
        access_token=access_token,
    )

    rows = await sb.rest_insert(
        "startup_ratings",
        payload={
            "user_id": user_id,
            "startup_id": startup_id,
            "dimension": dimension,
            "score": score,
            "comment": (comment or "").strip() or None,
            "visibility": visibility,
            "most_recent_from_user": True,
        },
        access_token=access_token,
    )
    return rows[0]
