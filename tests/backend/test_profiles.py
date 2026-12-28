"""Tests for multi-user learner profiles, legacy migration, and Sync Protocol v1."""
import json
import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

import profiles
import server


@pytest.fixture
def client_with_legacy(monkeypatch, tmp_path):
    db = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    with db.begin() as c:
        c.exec_driver_sql(
            "CREATE TABLE progress(id INTEGER PRIMARY KEY, rev INTEGER, body TEXT)"
        )
        c.execute(
            server.text("INSERT INTO progress VALUES(1, 5, :b)"),
            {"b": json.dumps({"day": 4, "done": {"lesson-1": 1}, "draft": {"w": "Taha draft"}})},
        )
    store = {}
    monkeypatch.setattr(profiles.keyring, "get_password", lambda svc, k: store.get((svc, k)))
    monkeypatch.setattr(profiles.keyring, "set_password", lambda svc, k, v: store.__setitem__((svc, k), v))
    monkeypatch.setattr(profiles.keyring, "delete_password", lambda svc, k: store.pop((svc, k), None))
    monkeypatch.setattr(server, "db", db)
    monkeypatch.setattr(server, "record", tmp_path)
    return TestClient(server.app, base_url=server.origin), db, store


def test_migrates_legacy_progress_without_loss(client_with_legacy):
    client, _, _ = client_with_legacy
    info = client.get("/api/profiles").json()
    assert info["activeId"] == "default"
    assert len(info["profiles"]) == 1
    p = info["profiles"][0]
    assert p["name"] == "Taha"
    assert p["targetBand"] == 7.0
    assert p["rev"] == 5
    assert p["day"] == 4
    assert p["xp"] == 10

    st = client.get("/api/state").json()
    assert st["rev"] == 5
    assert st["body"]["draft"]["w"] == "Taha draft"


def test_profile_crud_and_state_isolation(client_with_legacy):
    client, _, _ = client_with_legacy

    # Cannot delete last remaining profile
    assert client.delete("/api/profiles/default").status_code == 400

    # Create second profile and verify isolated state
    created = client.post(
        "/api/profiles",
        json={"name": "Sara", "targetBand": 7.5, "avatarColor": "#6be0b5", "activate": True},
    )
    assert created.status_code == 200
    sara_id = created.json()["activeId"]
    assert sara_id != "default"
    assert client.get("/api/state").json() == {"rev": 0, "body": {}}

    # Write Sara progress and ensure Taha's stays untouched
    assert client.put("/api/state", json={"rev": 0, "body": {"day": 2, "done": {"s1": 1, "s2": 1}}}).json() == 1
    assert client.put("/api/state", json={"rev": 0, "body": {}}).status_code == 409

    # Switch back to Taha
    switched = client.post("/api/profiles/default/select").json()
    assert switched["activeId"] == "default"
    assert switched["state"]["body"]["draft"]["w"] == "Taha draft"

    # Update Sara's profile
    upd = client.patch(f"/api/profiles/{sara_id}", json={"name": "Sara M.", "targetBand": 8.0}).json()
    sara = next(p for p in upd["profiles"] if p["id"] == sara_id)
    assert sara["name"] == "Sara M."
    assert sara["targetBand"] == 8.0
    assert sara["xp"] == 20

    # Delete Sara
    after = client.delete(f"/api/profiles/{sara_id}").json()
    assert len(after["profiles"]) == 1
    assert after["activeId"] == "default"


def test_sync_merge_and_remote_token_safety(client_with_legacy, monkeypatch):
    client, _, store = client_with_legacy
    snap = client.get("/api/sync/snapshot").json()
    assert snap["syncVersion"] == 1
    assert snap["profile"]["id"] == "default"

    # Incoming snapshot from another device with different completed lessons & higher day
    remote_snap = {
        "syncVersion": 1,
        "profile": {"id": "default", "name": "Taha", "targetBand": 7.0, "avatarColor": "#ffd496"},
        "rev": 7,
        "body": {
            "day": 9,
            "done": {"lesson-2": 1},
            "correctionLog": [
                {"spec": {"id": "q1"}, "at": 100, "answer": "wrong", "fixed": 200, "fixedAnswer": "right"}
            ],
        },
    }
    merged = client.post("/api/sync/merge", json=remote_snap).json()
    body = merged["state"]["body"]
    assert body["day"] == 9
    assert set(body["done"].keys()) == {"lesson-1", "lesson-2"}
    assert body["draft"]["w"] == "Taha draft"
    assert body["correctionLog"][0]["fixed"] == 200

    # Configure remote sync URL & secret token (reject insecure remote HTTP)
    assert client.patch("/api/profiles/default", json={"syncUrl": "http://evil.example.com/sync"}).status_code == 400
    assert client.patch("/api/profiles/default", json={"syncUrl": "https://sync.example.com/v1/merge"}).status_code == 200
    tok = client.post("/api/profiles/default/sync-token", json={"token": "super-secret-sync-token"}).json()
    assert "super-secret-sync-token" not in json.dumps(tok)
    assert next(p for p in tok["profiles"] if p["id"] == "default")["hasSyncToken"] is True
    assert store[("IELTS Academy", "sync:default")] == "super-secret-sync-token"

    seen_auth = []

    def fake_post(self, url, **kw):
        seen_auth.append((url, kw["headers"].get("Authorization")))
        return httpx.Response(
            200,
            json={
                "syncVersion": 1,
                "profile": {"id": "default", "name": "Taha", "targetBand": 7.0, "avatarColor": "#ffd496"},
                "rev": 10,
                "body": {"day": 12, "done": {"lesson-3": 1}},
            },
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(httpx.Client, "post", fake_post)
    res = client.post("/api/sync/remote").json()
    assert seen_auth == [("https://sync.example.com/v1/merge", "Bearer super-secret-sync-token")]
    assert res["state"]["body"]["day"] == 12
    assert set(res["state"]["body"]["done"].keys()) == {"lesson-1", "lesson-2", "lesson-3"}
    assert "super-secret-sync-token" not in json.dumps(res)


def test_course_returns_empty_list_when_private_course_missing(client_with_legacy, monkeypatch, tmp_path):
    client, _, _ = client_with_legacy
    monkeypatch.setattr(server, "data", tmp_path)
    r = client.get("/api/course")
    assert r.status_code == 200
    assert r.json() == []
