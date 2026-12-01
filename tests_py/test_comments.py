from __future__ import annotations

from fastapi.testclient import TestClient

from signal_board.models import CommentNode
from signal_board.services.comments import build_comment_tree


def test_build_comment_tree_nests_and_sorts() -> None:
    nodes = [
        CommentNode(
            id="1",
            startup_id="s1",
            user_id="u1",
            parent_comment_id=None,
            content="Older lower score",
            score=1,
            created_at="2026-11-01T00:00:00Z",
        ),
        CommentNode(
            id="2",
            startup_id="s1",
            user_id="u2",
            parent_comment_id=None,
            content="Higher score",
            score=5,
            created_at="2026-11-02T00:00:00Z",
        ),
        CommentNode(
            id="3",
            startup_id="s1",
            user_id="u1",
            parent_comment_id="2",
            content="Child reply",
            score=2,
            created_at="2026-11-03T00:00:00Z",
        ),
    ]

    top = build_comment_tree(nodes, sort="top")
    assert [c.id for c in top] == ["2", "1"]
    assert [c.id for c in top[0].children] == ["3"]

    old = build_comment_tree(nodes, sort="old")
    assert [c.id for c in old] == ["1", "2"]


def test_create_vote_and_delete_comment_via_htmx(auth_client: TestClient) -> None:
    sid = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"

    # Create top-level comment
    resp = auth_client.post(
        f"/partials/startups/{sid}/comments",
        data={"content": "Looks promising!", "sort": "top"},
    )
    assert resp.status_code == 200
    assert "Looks promising!" in resp.text

    # Upvote existing comment c1
    resp = auth_client.post(
        f"/partials/startups/{sid}/comments/c1/vote",
        data={"value": "1", "sort": "top"},
    )
    assert resp.status_code == 200

    # Soft-delete own comment c1
    resp = auth_client.post(
        f"/partials/startups/{sid}/comments/c1/delete",
        data={"sort": "top"},
    )
    assert resp.status_code == 200
    assert "[deleted]" in resp.text
