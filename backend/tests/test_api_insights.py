"""End-to-end check of /cycle/insights against a real database.

Skipped unless RUN_DB_TESTS=1 (CI sets it, with DATABASE_URL pointing at a migrated Postgres).
"""
import os
import uuid
from datetime import date, timedelta

import pytest

pytestmark = pytest.mark.skipif(os.getenv("RUN_DB_TESTS") != "1", reason="needs a migrated Postgres (RUN_DB_TESTS=1)")

TODAY = date(2026, 12, 10)


@pytest.fixture(scope="module")
def client():
    from fastapi.testclient import TestClient
    from server.main import app

    with TestClient(app) as c:  # one event loop for the whole module (asyncpg pool is loop-bound)
        yield c


def make_user(client):
    email = f"insights-{uuid.uuid4().hex[:8]}@example.com"
    password = "test-password-123"
    assert client.post("/auth/register", json={"email": email, "password": password}).status_code in (200, 201)
    token = client.post("/auth/login", json={"email": email, "password": password}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def post_log(client, headers, day, intensity, moods=()):
    body = {"date": day.isoformat(), "flow_intensity": intensity, "moods": list(moods),
            "sexual_activity": False, "notes": None, "medication": None}
    assert client.post("/logs", json=body, headers=headers).status_code in (200, 201)


def test_requires_auth(client):
    assert client.get("/cycle/insights").status_code == 401


def test_new_user_has_no_data(client):
    r = client.get(f"/cycle/insights?today={TODAY}", headers=make_user(client))
    assert r.status_code == 200
    body = r.json()
    assert body["has_data"] is False and body["cycle_history"] == [] and body["top_moods"] == []


def test_seeded_user_gets_stats(client):
    h = make_user(client)
    for n in (110, 82, 53, 25):
        for i in range(4):
            post_log(client, h, TODAY - timedelta(days=n) + timedelta(days=i), "heavy" if i < 2 else "light")
    for i in range(3):
        post_log(client, h, TODAY - timedelta(days=i + 5), "none", moods=["happy"])
    body = client.get(f"/cycle/insights?today={TODAY}", headers=h).json()
    assert body["has_data"] and body["cycles_tracked"] == 3
    assert body["average_cycle_length"] == 28 and body["average_period_length"] == 4
    assert body["regularity"] == "regular"
    assert [c["length"] for c in body["cycle_history"]] == [28, 29, 28]
    assert body["top_moods"] == [{"mood": "happy", "count": 3}]


def test_other_users_data_needs_a_share(client):
    owner, stranger = make_user(client), make_user(client)
    me = client.get("/auth/me", headers=owner).json()["id"]
    assert client.get(f"/cycle/insights?owner_id={me}", headers=stranger).status_code == 403
