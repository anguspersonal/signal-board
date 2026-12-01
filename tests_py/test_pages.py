from __future__ import annotations

from fastapi.testclient import TestClient


def test_dashboard_feed_network_profile_settings(auth_client: TestClient) -> None:
    dash = auth_client.get("/dashboard")
    assert dash.status_code == 200
    assert "My startups (1)" in dash.text
    assert "Saved (1)" in dash.text

    feed = auth_client.get("/feed")
    assert feed.status_code == 200
    assert "Activity feed" in feed.text
    assert "Acme Robotics" in feed.text

    net = auth_client.get("/network")
    assert net.status_code == 200
    assert "Laura Sharp" in net.text

    follow = auth_client.post("/partials/network/22222222-2222-2222-2222-222222222222/follow")
    assert follow.status_code == 200
    assert "Following" in follow.text

    prof = auth_client.get("/profile")
    assert prof.status_code == 200
    assert "Angus Hally" in prof.text

    updated = auth_client.post("/profile", data={"name": "Angus H."}, follow_redirects=False)
    assert updated.status_code == 303
    assert updated.headers["location"] == "/profile?saved=1"

    settings = auth_client.get("/settings")
    assert settings.status_code == 200
    assert "Toggle theme" in settings.text
