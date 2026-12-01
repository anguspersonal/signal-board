from __future__ import annotations

import asyncio
from typing import Any, Literal

from signal_board.models import CommentAuthor, CommentNode
from signal_board.supabase_client import SupabaseClient

CommentSort = Literal["top", "new", "old"]


def build_comment_tree(
    nodes: list[CommentNode],
    sort: CommentSort = "top",
) -> list[CommentNode]:
    """Assemble flat comments into a nested tree and sort each level."""
    by_id: dict[str, CommentNode] = {}
    for n in nodes:
        by_id[n.id] = n.model_copy(update={"children": []})

    roots: list[CommentNode] = []
    for node in by_id.values():
        parent = by_id.get(node.parent_comment_id) if node.parent_comment_id else None
        if parent is not None:
            parent.children.append(node)
        else:
            roots.append(node)

    def _sort_list(items: list[CommentNode]) -> None:
        if sort == "new":
            items.sort(key=lambda c: c.created_at, reverse=True)
        elif sort == "old":
            items.sort(key=lambda c: c.created_at)
        else:  # "top"
            items.sort(key=lambda c: (c.score, c.created_at), reverse=True)
        for item in items:
            if item.children:
                _sort_list(item.children)

    _sort_list(roots)
    return roots


async def get_comment_tree(
    sb: SupabaseClient,
    startup_id: str,
    current_user_id: str,
    access_token: str | None,
    sort: CommentSort = "top",
) -> list[CommentNode]:
    rows = await sb.rest_select(
        "startup_comments",
        params={
            "select": "id,startup_id,user_id,parent_comment_id,content,score,is_deleted,created_at,updated_at",
            "startup_id": f"eq.{startup_id}",
            "order": "created_at.asc",
        },
        access_token=access_token,
    )
    if not rows:
        return []

    user_ids = sorted({str(r["user_id"]) for r in rows if r.get("user_id")})
    comment_ids = [str(r["id"]) for r in rows]

    async def _fetch_users() -> list[dict[str, Any]]:
        if not user_ids:
            return []
        return await sb.rest_select(
            "users",
            params={"select": "id,name,profile_pic_url", "id": f"in.({','.join(user_ids)})"},
            access_token=access_token,
        )

    async def _fetch_my_votes() -> list[dict[str, Any]]:
        return await sb.rest_select(
            "comment_votes",
            params={
                "select": "comment_id,value",
                "user_id": f"eq.{current_user_id}",
                "comment_id": f"in.({','.join(comment_ids)})",
            },
            access_token=access_token,
        )

    users_rows, votes_rows = await asyncio.gather(_fetch_users(), _fetch_my_votes())
    users_by_id = {
        str(u["id"]): CommentAuthor(
            id=str(u["id"]),
            name=u.get("name"),
            profile_pic_url=u.get("profile_pic_url"),
        )
        for u in users_rows
    }
    votes_by_comment = {str(v["comment_id"]): int(v["value"]) for v in votes_rows}

    flat_nodes: list[CommentNode] = []
    for r in rows:
        cid = str(r["id"])
        is_deleted = bool(r.get("is_deleted", False))
        vote_val = votes_by_comment.get(cid, 0)
        my_vote: Literal[-1, 0, 1] = 1 if vote_val == 1 else (-1 if vote_val == -1 else 0)
        flat_nodes.append(
            CommentNode(
                id=cid,
                startup_id=str(r["startup_id"]),
                user_id=str(r["user_id"]),
                parent_comment_id=r.get("parent_comment_id"),
                content="[deleted]" if is_deleted else r["content"],
                score=int(r.get("score") or 0),
                is_deleted=is_deleted,
                created_at=str(r["created_at"]),
                updated_at=r.get("updated_at"),
                author=None if is_deleted else users_by_id.get(str(r["user_id"])),
                my_vote=my_vote,
            )
        )

    return build_comment_tree(flat_nodes, sort=sort)


async def create_comment(
    sb: SupabaseClient,
    *,
    startup_id: str,
    user_id: str,
    content: str,
    parent_comment_id: str | None = None,
    access_token: str | None = None,
) -> dict[str, Any]:
    cleaned = content.strip()
    if not cleaned:
        raise ValueError("Comment cannot be empty.")
    payload: dict[str, Any] = {
        "startup_id": startup_id,
        "user_id": user_id,
        "content": cleaned,
    }
    if parent_comment_id:
        payload["parent_comment_id"] = parent_comment_id
    rows = await sb.rest_insert("startup_comments", payload, access_token=access_token)
    return rows[0]


async def soft_delete_comment(
    sb: SupabaseClient,
    *,
    comment_id: str,
    user_id: str,
    access_token: str | None = None,
) -> None:
    await sb.rest_update(
        "startup_comments",
        params={"id": f"eq.{comment_id}", "user_id": f"eq.{user_id}"},
        payload={"is_deleted": True, "content": "[deleted]"},
        access_token=access_token,
    )


async def vote_comment(
    sb: SupabaseClient,
    *,
    comment_id: str,
    user_id: str,
    value: Literal[-1, 1],
    access_token: str | None = None,
) -> None:
    """Toggle or switch a vote; Postgres trigger apply_comment_vote updates score."""
    existing = await sb.rest_select(
        "comment_votes",
        params={
            "select": "value",
            "comment_id": f"eq.{comment_id}",
            "user_id": f"eq.{user_id}",
        },
        access_token=access_token,
    )
    if existing and int(existing[0]["value"]) == value:
        await sb.rest_delete(
            "comment_votes",
            params={"comment_id": f"eq.{comment_id}", "user_id": f"eq.{user_id}"},
            access_token=access_token,
        )
        return

    await sb.rest_insert(
        "comment_votes",
        payload={"comment_id": comment_id, "user_id": user_id, "value": value},
        access_token=access_token,
        upsert=True,
        on_conflict="user_id,comment_id",
    )
