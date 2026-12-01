from __future__ import annotations

import json
import uuid
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from signal_board.config import Settings
from signal_board.main import create_app
from signal_board.supabase_client import SupabaseClient


class FakeSupabaseState:
    """In-memory PostgREST + GoTrue state for fast, zero-network integration tests."""

    def __init__(self) -> None:
        self.user_id = "11111111-1111-1111-1111-111111111111"
        self.other_user_id = "22222222-2222-2222-2222-222222222222"
        self.valid_token = "test-access-token"
        self.valid_refresh = "test-refresh-token"

        self.users: list[dict[str, Any]] = [
            {
                "id": self.user_id,
                "name": "Angus Hally",
                "profile_pic_url": None,
                "created_at": "2026-01-01T00:00:00Z",
            },
            {
                "id": self.other_user_id,
                "name": "Laura Sharp",
                "profile_pic_url": None,
                "created_at": "2026-01-02T00:00:00Z",
            },
        ]
        self.startups: list[dict[str, Any]] = [
            {
                "id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
                "user_id": self.user_id,
                "name": "Acme Robotics",
                "summary": "Autonomous warehouse picking",
                "description": "Building **dexterous** pickers.",
                "tags": ["robotics", "ai"],
                "logo_url": None,
                "website_url": "https://acme.example",
                "visibility": "public",
                "status": "Active",
                "asks_and_opportunities": "Seed intro",
                "your_involvement": "Advisor",
                "created_at": "2026-11-20T10:00:00Z",
                "updated_at": None,
            },
            {
                "id": "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
                "user_id": self.other_user_id,
                "name": "Beacon Bio",
                "summary": "Rapid diagnostics",
                "description": "Point-of-care sensors.",
                "tags": ["biotech"],
                "logo_url": None,
                "website_url": None,
                "visibility": "public",
                "status": "Discovery",
                "asks_and_opportunities": None,
                "your_involvement": None,
                "created_at": "2026-11-21T10:00:00Z",
                "updated_at": None,
            },
        ]
        self.startup_ratings: list[dict[str, Any]] = [
            {
                "id": "r1",
                "startup_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
                "user_id": self.user_id,
                "dimension": "market-demand",
                "score": 5,
                "comment": "Huge TAM",
                "visibility": "public",
                "created_at": "2026-11-21T12:00:00Z",
                "most_recent_from_user": True,
            },
            {
                "id": "r2",
                "startup_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
                "user_id": self.other_user_id,
                "dimension": "team-founders",
                "score": 3,
                "comment": None,
                "visibility": "public",
                "created_at": "2026-11-22T12:00:00Z",
                "most_recent_from_user": True,
            },
        ]
        self.startup_comments: list[dict[str, Any]] = [
            {
                "id": "c1",
                "startup_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
                "user_id": self.user_id,
                "parent_comment_id": None,
                "content": "Strong unit economics.",
                "score": 2,
                "is_deleted": False,
                "created_at": "2026-11-22T09:00:00Z",
                "updated_at": "2026-11-22T09:00:00Z",
            },
            {
                "id": "c2",
                "startup_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
                "user_id": self.other_user_id,
                "parent_comment_id": "c1",
                "content": "Agreed, retention looks great.",
                "score": 1,
                "is_deleted": False,
                "created_at": "2026-11-22T10:00:00Z",
                "updated_at": "2026-11-22T10:00:00Z",
            },
        ]
        self.comment_votes: list[dict[str, Any]] = []
        self.startup_engagements: list[dict[str, Any]] = [
            {
                "id": "e1",
                "user_id": self.user_id,
                "startup_id": "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
                "type": "saved",
            }
        ]
        self.follows: list[dict[str, Any]] = []

    def _table(self, name: str) -> list[dict[str, Any]]:
        return getattr(self, name)

    @staticmethod
    def _matches(row: dict[str, Any], params: httpx.QueryParams) -> bool:
        for key, val in params.multi_items():
            if key in ("select", "order", "limit", "on_conflict", "or"):
                continue
            if val.startswith("eq."):
                expected = val[3:]
                actual = row.get(key)
                if isinstance(actual, bool):
                    if str(actual).lower() != expected.lower():
                        return False
                elif str(actual) != expected:
                    return False
            elif val.startswith("in.(") and val.endswith(")"):
                allowed = set(val[4:-1].split(","))
                if str(row.get(key)) not in allowed:
                    return False
        return True

    def handler(self, request: httpx.Request) -> httpx.Response:
        path = request.url.path
        params = request.url.params

        # GoTrue Auth endpoints
        if path == "/auth/v1/user":
            auth = request.headers.get("Authorization", "")
            if auth == f"Bearer {self.valid_token}":
                return httpx.Response(
                    200,
                    json={
                        "id": self.user_id,
                        "email": "angus@example.com",
                        "user_metadata": {"name": "Angus Hally"},
                    },
                )
            return httpx.Response(401, json={"msg": "Invalid JWT"})

        if path == "/auth/v1/token":
            grant = params.get("grant_type")
            body = json.loads(request.content or b"{}")
            if grant == "password" and body.get("password") == "secret123":
                return httpx.Response(
                    200,
                    json={
                        "access_token": self.valid_token,
                        "refresh_token": self.valid_refresh,
                        "expires_in": 3600,
                        "user": {
                            "id": self.user_id,
                            "email": body.get("email"),
                            "user_metadata": {"name": "Angus Hally"},
                        },
                    },
                )
            if grant == "refresh_token" and body.get("refresh_token") == self.valid_refresh:
                return httpx.Response(
                    200,
                    json={
                        "access_token": self.valid_token,
                        "refresh_token": self.valid_refresh,
                        "expires_in": 3600,
                        "user": {
                            "id": self.user_id,
                            "email": "angus@example.com",
                            "user_metadata": {"name": "Angus Hally"},
                        },
                    },
                )
            return httpx.Response(400, json={"error_description": "Invalid credentials"})

        if path == "/auth/v1/otp":
            return httpx.Response(200, json={})

        if path == "/auth/v1/logout":
            return httpx.Response(204)

        # PostgREST endpoints
        if path.startswith("/rest/v1/"):
            table_name = path.removeprefix("/rest/v1/")
            rows = self._table(table_name)

            if request.method == "GET":
                matched = [r for r in rows if self._matches(r, params)]
                return httpx.Response(200, json=matched)

            if request.method == "POST":
                body = json.loads(request.content or b"{}")
                items = body if isinstance(body, list) else [body]
                inserted = []
                for item in items:
                    new_row = dict(item)
                    if table_name not in ("follows", "comment_votes") and "id" not in new_row:
                        new_row["id"] = str(uuid.uuid4())
                    if "created_at" not in new_row:
                        new_row["created_at"] = "2026-12-01T12:00:00Z"
                    if table_name == "startup_comments":
                        new_row.setdefault("score", 0)
                        new_row.setdefault("is_deleted", False)
                        new_row.setdefault("parent_comment_id", None)
                    if table_name == "users":
                        rows[:] = [r for r in rows if r["id"] != new_row["id"]]
                    if table_name == "comment_votes":
                        rows[:] = [
                            r
                            for r in rows
                            if not (
                                r["user_id"] == new_row["user_id"]
                                and r["comment_id"] == new_row["comment_id"]
                            )
                        ]
                    rows.append(new_row)
                    inserted.append(new_row)
                    if table_name == "comment_votes":
                        self._recalc_comment_score(new_row["comment_id"])
                return httpx.Response(201, json=inserted)

            if request.method == "PATCH":
                body = json.loads(request.content or b"{}")
                updated = []
                for r in rows:
                    if self._matches(r, params):
                        r.update(body)
                        updated.append(r)
                return httpx.Response(200, json=updated)

            if request.method == "DELETE":
                removed = [r for r in rows if self._matches(r, params)]
                rows[:] = [r for r in rows if not self._matches(r, params)]
                if table_name == "comment_votes":
                    for r in removed:
                        self._recalc_comment_score(r["comment_id"])
                return httpx.Response(204)

        return httpx.Response(404, json={"message": f"Unhandled path: {path}"})

    def _recalc_comment_score(self, comment_id: str) -> None:
        total = sum(v["value"] for v in self.comment_votes if v["comment_id"] == comment_id)
        for c in self.startup_comments:
            if c["id"] == comment_id:
                c["score"] = total


@pytest.fixture
def fake_state() -> FakeSupabaseState:
    return FakeSupabaseState()


@pytest.fixture
def client(fake_state: FakeSupabaseState) -> TestClient:
    settings = Settings(
        supabase_url="https://test.supabase.co",
        supabase_anon_key="test-anon-key",
        app_env="test",
        cookie_secure=False,
    )
    sb = SupabaseClient(
        settings=settings,
        transport=httpx.MockTransport(fake_state.handler),
    )
    app = create_app(settings=settings, supabase_client=sb)
    return TestClient(app)


@pytest.fixture
def auth_client(client: TestClient, fake_state: FakeSupabaseState) -> TestClient:
    client.cookies.set("sb_access_token", fake_state.valid_token)
    return client
