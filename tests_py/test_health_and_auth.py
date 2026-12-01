from __future__ import annotations

from fastapi.testclient import TestClient

from tests_py.conftest import FakeSupabaseState


def test_healthz(client: TestClient) -> None:
    resp = client.get("/healthz")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["runtime"] == "python-fastapi"
    assert body["supabase_configured"] is True


def test_unauthenticated_redirects_to_landing(client: TestClient) -> None:
    resp = client.get("/startups", follow_redirects=False)
    assert resp.status_code == 303
    assert resp.headers["location"] == "/"


def test_unauthenticated_htmx_gets_hx_redirect(client: TestClient) -> None:
    resp = client.get("/partials/startups/grid", headers={"HX-Request": "true"})
    assert resp.status_code == 204
    assert resp.headers["HX-Redirect"] == "/"


def test_login_sets_cookies_and_redirects(client: TestClient) -> None:
    resp = client.post(
        "/login",
        data={"email": "angus@example.com", "password": "secret123"},
        follow_redirects=False,
    )
    assert resp.status_code == 303
    assert resp.headers["location"] == "/dashboard"
    assert "sb_access_token" in resp.cookies


def test_login_bad_password_returns_400(client: TestClient) -> None:
    resp = client.post(
        "/login",
        data={"email": "angus@example.com", "password": "wrong"},
    )
    assert resp.status_code == 400
    assert "Invalid credentials" in resp.text


def test_refresh_token_restores_session(
    client: TestClient, fake_state: FakeSupabaseState
) -> None:
    client.cookies.set("sb_access_token", "expired-token")
    client.cookies.set("sb_refresh_token", fake_state.valid_refresh)
    resp = client.get("/dashboard")
    assert resp.status_code == 200
    assert "Dashboard" in resp.text


def test_logout_clears_session(auth_client: TestClient) -> None:
    resp = auth_client.post("/logout", follow_redirects=False)
    assert resp.status_code == 303
    assert resp.headers["location"] == "/"
