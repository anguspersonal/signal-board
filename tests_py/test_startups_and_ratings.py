from __future__ import annotations

from fastapi.testclient import TestClient

from signal_board.models import RatingItem
from signal_board.services.startups import compute_rating_summaries


def test_compute_rating_summaries() -> None:
    ratings = [
        RatingItem(id="1", user_id="u1", dimension="market-demand", score=5),
        RatingItem(id="2", user_id="u2", dimension="market-demand", score=3),
        RatingItem(id="3", user_id="u1", dimension="team-founders", score=4),
    ]
    overall, dims = compute_rating_summaries(ratings)
    assert overall == 4.0
    assert dims["market-demand"].avg == 4.0
    assert dims["market-demand"].count == 2
    assert dims["team-founders"].avg == 4.0


def test_startups_list_and_search_partial(auth_client: TestClient) -> None:
    resp = auth_client.get("/startups")
    assert resp.status_code == 200
    assert "Acme Robotics" in resp.text
    assert "Beacon Bio" in resp.text

    filtered = auth_client.get("/partials/startups/grid?q=robotics")
    assert filtered.status_code == 200
    assert "Acme Robotics" in filtered.text
    assert "Beacon Bio" not in filtered.text


def test_startup_detail_drawer_and_rating_submit(auth_client: TestClient) -> None:
    sid = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"

    detail = auth_client.get(f"/startups/{sid}")
    assert detail.status_code == 200
    assert "Acme Robotics" in detail.text
    assert "Six-Dimensional Evaluation" in detail.text

    drawer = auth_client.get(f"/partials/startups/{sid}/drawer")
    assert drawer.status_code == 200
    assert "Open full page" in drawer.text

    rated = auth_client.post(
        f"/partials/startups/{sid}/ratings",
        data={
            "dimension": "market-demand",
            "score": "4",
            "comment": "Updated after customer calls",
            "visibility": "public",
        },
    )
    assert rated.status_code == 200
    assert "Rating saved." in rated.text


def test_startup_create_and_engagement_toggle(auth_client: TestClient) -> None:
    created = auth_client.post(
        "/startups/new",
        data={
            "name": "Cobalt Grid",
            "summary": "Battery orchestration",
            "visibility": "public",
            "status": "Discovery",
            "tags": "energy, climate",
        },
        follow_redirects=False,
    )
    assert created.status_code == 303
    assert created.headers["location"].startswith("/startups/")

    sid = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
    save_on = auth_client.post(f"/partials/startups/{sid}/engage/saved")
    assert save_on.status_code == 200
    assert "Saved" in save_on.text

    save_off = auth_client.post(f"/partials/startups/{sid}/engage/saved")
    assert save_off.status_code == 200
    assert "Save" in save_off.text
