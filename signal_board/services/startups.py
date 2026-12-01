from __future__ import annotations

import asyncio
import uuid
from typing import Any

from signal_board.constants import RATING_DIMENSIONS
from signal_board.models import (
    DimensionRatingSummary,
    RatingItem,
    Startup,
    StartupFilterOptions,
)
from signal_board.supabase_client import SupabaseClient

STARTUP_SELECT = (
    "id,name,summary,description,user_id,website_url,tags,logo_url,"
    "visibility,status,asks_and_opportunities,your_involvement,created_at,updated_at"
)


def compute_rating_summaries(
    ratings: list[RatingItem],
) -> tuple[float | None, dict[str, DimensionRatingSummary]]:
    """Aggregate 6-dimensional ratings into per-dimension averages and overall average."""
    buckets: dict[str, list[int]] = {}
    for r in ratings:
        if r.dimension in RATING_DIMENSIONS:
            buckets.setdefault(r.dimension, []).append(r.score)

    dim_summaries: dict[str, DimensionRatingSummary] = {}
    all_scores: list[int] = []
    for dim, scores in buckets.items():
        avg = round(sum(scores) / len(scores), 2)
        dim_summaries[dim] = DimensionRatingSummary(avg=avg, count=len(scores))
        all_scores.extend(scores)

    overall = round(sum(all_scores) / len(all_scores), 2) if all_scores else None
    return overall, dim_summaries


async def enrich_startups(
    sb: SupabaseClient,
    rows: list[dict[str, Any]],
    current_user_id: str,
    access_token: str | None,
) -> list[Startup]:
    """Batch-enrich raw startup rows with creator names, 6D ratings, and engagements."""
    if not rows:
        return []

    startup_ids = [r["id"] for r in rows]
    creator_ids = sorted({r["user_id"] for r in rows if r.get("user_id")})

    id_filter = f"in.({','.join(startup_ids)})"
    creator_filter = f"in.({','.join(creator_ids)})" if creator_ids else None

    async def _fetch_ratings() -> list[dict[str, Any]]:
        return await sb.rest_select(
            "startup_ratings",
            params={
                "select": "id,startup_id,user_id,dimension,score,comment,visibility,created_at,most_recent_from_user",
                "startup_id": id_filter,
                "most_recent_from_user": "eq.true",
            },
            access_token=access_token,
        )

    async def _fetch_creators() -> list[dict[str, Any]]:
        if not creator_filter:
            return []
        return await sb.rest_select(
            "users",
            params={"select": "id,name", "id": creator_filter},
            access_token=access_token,
        )

    async def _fetch_engagements() -> list[dict[str, Any]]:
        return await sb.rest_select(
            "startup_engagements",
            params={
                "select": "startup_id,type",
                "startup_id": id_filter,
                "user_id": f"eq.{current_user_id}",
                "type": "in.(saved,interest)",
            },
            access_token=access_token,
        )

    ratings_rows, creator_rows, engagement_rows = await asyncio.gather(
        _fetch_ratings(),
        _fetch_creators(),
        _fetch_engagements(),
    )

    creators_by_id = {u["id"]: u.get("name") or "Unknown" for u in creator_rows}
    ratings_by_startup: dict[str, list[RatingItem]] = {}
    for rr in ratings_rows:
        item = RatingItem(
            id=str(rr["id"]),
            startup_id=str(rr["startup_id"]),
            user_id=str(rr["user_id"]),
            dimension=str(rr["dimension"]),
            score=int(rr["score"]),
            comment=rr.get("comment"),
            visibility=rr.get("visibility") or "public",
            created_at=rr.get("created_at"),
            most_recent_from_user=bool(rr.get("most_recent_from_user", True)),
        )
        ratings_by_startup.setdefault(str(rr["startup_id"]), []).append(item)

    engagements_by_startup: dict[str, set[str]] = {}
    for er in engagement_rows:
        engagements_by_startup.setdefault(str(er["startup_id"]), set()).add(str(er["type"]))

    enriched: list[Startup] = []
    for row in rows:
        sid = str(row["id"])
        s_ratings = ratings_by_startup.get(sid, [])
        avg_rating, dim_summaries = compute_rating_summaries(s_ratings)
        eng = engagements_by_startup.get(sid, set())

        enriched.append(
            Startup(
                id=sid,
                user_id=str(row["user_id"]),
                name=row["name"],
                summary=row.get("summary"),
                description=row.get("description"),
                tags=row.get("tags") or [],
                logo_url=row.get("logo_url"),
                website_url=row.get("website_url"),
                visibility=row.get("visibility") or "invite-only",
                status=row.get("status"),
                asks_and_opportunities=row.get("asks_and_opportunities"),
                your_involvement=row.get("your_involvement"),
                created_at=row.get("created_at"),
                updated_at=row.get("updated_at"),
                creator_name=creators_by_id.get(str(row["user_id"]), "Unknown"),
                avg_rating=avg_rating,
                dimension_ratings=dim_summaries,
                user_ratings=s_ratings,
                saved="saved" in eng,
                interested="interest" in eng,
            )
        )
    return enriched


def filter_and_sort_startups(
    startups: list[Startup],
    filters: StartupFilterOptions,
) -> list[Startup]:
    """Apply in-memory search, rating thresholds, and sorting."""
    result = startups
    if filters.q:
        needle = filters.q.strip().lower()
        result = [
            s
            for s in result
            if needle in s.name.lower()
            or needle in (s.summary or "").lower()
            or needle in (s.description or "").lower()
            or any(needle in t.lower() for t in s.tags)
        ]

    if filters.min_rating is not None:
        result = [s for s in result if (s.avg_rating or 0.0) >= filters.min_rating]
    if filters.max_rating is not None:
        result = [s for s in result if (s.avg_rating or 0.0) <= filters.max_rating]

    reverse = filters.sort_order == "desc"
    if filters.sort_by == "avg_rating":
        result = sorted(result, key=lambda s: (s.avg_rating is not None, s.avg_rating or 0.0), reverse=reverse)
    elif filters.sort_by == "name":
        result = sorted(result, key=lambda s: s.name.lower(), reverse=reverse)
    else:
        result = sorted(result, key=lambda s: s.created_at or "", reverse=reverse)

    return result


async def list_startups(
    sb: SupabaseClient,
    current_user_id: str,
    access_token: str | None,
    filters: StartupFilterOptions | None = None,
) -> list[Startup]:
    opts = filters or StartupFilterOptions()
    params: list[tuple[str, str]] = [("select", STARTUP_SELECT)]

    if opts.user_only:
        params.append(("user_id", f"eq.{current_user_id}"))
    else:
        params.append(("or", f"(visibility.eq.public,user_id.eq.{current_user_id})"))

    if opts.visibility:
        params.append(("visibility", f"in.({','.join(opts.visibility)})"))
    if opts.status:
        params.append(("status", f"in.({','.join(opts.status)})"))
    if opts.tags:
        params.append(("tags", f"ov.{{{','.join(opts.tags)}}}"))

    order_col = opts.sort_by if opts.sort_by in ("created_at", "name") else "created_at"
    params.append(("order", f"{order_col}.{opts.sort_order}"))

    rows = await sb.rest_select("startups", params=params, access_token=access_token)
    enriched = await enrich_startups(sb, rows, current_user_id, access_token)
    return filter_and_sort_startups(enriched, opts)


async def get_startup_by_id(
    sb: SupabaseClient,
    startup_id: str,
    current_user_id: str,
    access_token: str | None,
) -> Startup | None:
    rows = await sb.rest_select(
        "startups",
        params={"select": STARTUP_SELECT, "id": f"eq.{startup_id}"},
        access_token=access_token,
    )
    if not rows:
        return None
    enriched = await enrich_startups(sb, rows, current_user_id, access_token)
    return enriched[0] if enriched else None


async def create_startup(
    sb: SupabaseClient,
    user_id: str,
    access_token: str | None,
    *,
    name: str,
    summary: str | None = None,
    description: str | None = None,
    website_url: str | None = None,
    visibility: str = "invite-only",
    status: str | None = "Discovery",
    tags: list[str] | None = None,
    asks_and_opportunities: str | None = None,
    your_involvement: str | None = None,
    logo_url: str | None = None,
) -> dict[str, Any]:
    payload = {
        "user_id": user_id,
        "name": name.strip(),
        "summary": (summary or "").strip() or None,
        "description": (description or "").strip() or None,
        "website_url": (website_url or "").strip() or None,
        "visibility": visibility,
        "status": status or None,
        "tags": [t.strip() for t in (tags or []) if t.strip()],
        "asks_and_opportunities": (asks_and_opportunities or "").strip() or None,
        "your_involvement": (your_involvement or "").strip() or None,
        "logo_url": logo_url,
    }
    rows = await sb.rest_insert("startups", payload, access_token=access_token)
    return rows[0]


async def update_startup(
    sb: SupabaseClient,
    startup_id: str,
    user_id: str,
    access_token: str | None,
    updates: dict[str, Any],
) -> dict[str, Any] | None:
    rows = await sb.rest_update(
        "startups",
        params={"id": f"eq.{startup_id}", "user_id": f"eq.{user_id}"},
        payload=updates,
        access_token=access_token,
    )
    return rows[0] if rows else None


async def delete_startup(
    sb: SupabaseClient,
    startup_id: str,
    user_id: str,
    access_token: str | None,
) -> None:
    await sb.rest_delete(
        "startups",
        params={"id": f"eq.{startup_id}", "user_id": f"eq.{user_id}"},
        access_token=access_token,
    )


async def upload_startup_logo(
    sb: SupabaseClient,
    user_id: str,
    filename: str,
    data: bytes,
    content_type: str,
    access_token: str | None,
) -> str:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "png"
    object_path = f"{user_id}/{uuid.uuid4().hex}.{ext}"
    return await sb.storage_upload(
        bucket="startup-logos",
        path=object_path,
        data=data,
        content_type=content_type or "image/png",
        access_token=access_token,
    )


async def get_dashboard_buckets(
    sb: SupabaseClient,
    current_user_id: str,
    access_token: str | None,
) -> dict[str, list[Startup]]:
    """Return user's own startups, saved startups, and interested startups."""
    my_startups, engagements = await asyncio.gather(
        list_startups(
            sb,
            current_user_id,
            access_token,
            StartupFilterOptions(user_only=True),
        ),
        sb.rest_select(
            "startup_engagements",
            params={
                "select": "startup_id,type",
                "user_id": f"eq.{current_user_id}",
                "type": "in.(saved,interest)",
            },
            access_token=access_token,
        ),
    )

    saved_ids = [e["startup_id"] for e in engagements if e.get("type") == "saved"]
    interested_ids = [e["startup_id"] for e in engagements if e.get("type") == "interest"]
    engaged_ids = sorted(set(saved_ids + interested_ids))

    engaged_by_id: dict[str, Startup] = {}
    if engaged_ids:
        rows = await sb.rest_select(
            "startups",
            params={"select": STARTUP_SELECT, "id": f"in.({','.join(engaged_ids)})"},
            access_token=access_token,
        )
        for s in await enrich_startups(sb, rows, current_user_id, access_token):
            engaged_by_id[s.id] = s

    return {
        "mine": my_startups,
        "saved": [engaged_by_id[sid] for sid in saved_ids if sid in engaged_by_id],
        "interested": [engaged_by_id[sid] for sid in interested_ids if sid in engaged_by_id],
    }
