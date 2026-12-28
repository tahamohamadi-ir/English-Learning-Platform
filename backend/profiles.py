"""Local-first multi-user learner profiles and non-destructive Sync Protocol v1."""
from __future__ import annotations

import json
import re
import uuid
from datetime import datetime, timezone
from urllib.parse import urlparse

import httpx
import keyring
from fastapi import HTTPException
from sqlalchemy import text

SERVICE = "IELTS Academy"
DEFAULT_PROFILE_ID = "default"
DEFAULT_PROFILE_NAME = "Taha"
DEFAULT_TARGET_BAND = 7.0
DEFAULT_AVATAR_COLOR = "#ffd496"
ALLOWED_COLORS = {
    "#ffd496",
    "#6be0b5",
    "#88baf2",
    "#b9a4f5",
    "#f28e63",
    "#f2c95e",
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def validate_sync_url(url: str) -> str:
    """Allow empty string, HTTPS anywhere, or localhost/127.0.0.1 HTTP for self-hosted sync."""
    clean = (url or "").strip().rstrip("/")
    if not clean:
        return ""
    parsed = urlparse(clean)
    if parsed.scheme == "https" and parsed.netloc:
        return clean
    if parsed.scheme == "http" and parsed.hostname in ("127.0.0.1", "localhost"):
        return clean
    raise HTTPException(
        400,
        "Sync URL must use https:// (or http://localhost / http://127.0.0.1).",
    )


def _clean_name(name: str) -> str:
    clean = " ".join((name or "").split()).strip()
    if not 1 <= len(clean) <= 60:
        raise HTTPException(400, "Profile name must be between 1 and 60 characters.")
    return clean


def _clean_band(value: float) -> float:
    try:
        band = float(value)
    except (TypeError, ValueError):
        raise HTTPException(400, "Target band must be a number between 4.0 and 9.0.")
    if not (4.0 <= band <= 9.0):
        raise HTTPException(400, "Target band must be between 4.0 and 9.0.")
    return round(band * 2) / 2


def _clean_color(color: str) -> str:
    clean = (color or DEFAULT_AVATAR_COLOR).strip().lower()
    if not re.fullmatch(r"#[0-9a-f]{6}", clean):
        return DEFAULT_AVATAR_COLOR
    return clean


def _token_key(profile_id: str) -> str:
    return f"sync:{profile_id}"


def save_sync_token(profile_id: str, token: str) -> None:
    clean = (token or "").strip()
    k = _token_key(profile_id)
    if clean:
        keyring.set_password(SERVICE, k, clean)
    elif keyring.get_password(SERVICE, k):
        keyring.delete_password(SERVICE, k)


def _get_sync_token(profile_id: str) -> str | None:
    try:
        return keyring.get_password(SERVICE, _token_key(profile_id))
    except Exception:
        return None


def _table_exists(conn, name: str) -> bool:
    row = conn.execute(
        text("SELECT 1 FROM sqlite_master WHERE type='table' AND name=:n"),
        {"n": name},
    ).first()
    return row is not None


def ensure_schema(db) -> None:
    """Idempotently create profile tables and migrate legacy single-user progress."""
    with db.begin() as c:
        c.exec_driver_sql(
            """
            CREATE TABLE IF NOT EXISTS profiles(
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                target_band REAL NOT NULL DEFAULT 7.0,
                avatar_color TEXT NOT NULL DEFAULT '#ffd496',
                rev INTEGER NOT NULL DEFAULT 0,
                body TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                sync_url TEXT NOT NULL DEFAULT '',
                last_synced_rev INTEGER NOT NULL DEFAULT 0,
                last_synced_at TEXT NOT NULL DEFAULT ''
            )
            """
        )
        c.exec_driver_sql(
            "CREATE TABLE IF NOT EXISTS app_meta(key TEXT PRIMARY KEY, value TEXT NOT NULL)"
        )
        count = c.exec_driver_sql("SELECT COUNT(*) FROM profiles").scalar() or 0
        if count == 0:
            legacy_rev = 0
            legacy_body = "{}"
            if _table_exists(c, "progress"):
                row = c.exec_driver_sql(
                    "SELECT rev, body FROM progress WHERE id=1"
                ).first()
                if row is not None:
                    legacy_rev = int(row[0] or 0)
                    legacy_body = row[1] or "{}"
            now = _now_iso()
            c.execute(
                text(
                    """
                    INSERT INTO profiles
                    (id, name, target_band, avatar_color, rev, body, created_at, updated_at)
                    VALUES (:id, :name, :band, :color, :rev, :body, :now, :now)
                    """
                ),
                {
                    "id": DEFAULT_PROFILE_ID,
                    "name": DEFAULT_PROFILE_NAME,
                    "band": DEFAULT_TARGET_BAND,
                    "color": DEFAULT_AVATAR_COLOR,
                    "rev": legacy_rev,
                    "body": legacy_body,
                    "now": now,
                },
            )
            c.execute(
                text("INSERT OR REPLACE INTO app_meta(key, value) VALUES ('active_profile', :id)"),
                {"id": DEFAULT_PROFILE_ID},
            )
        else:
            active_row = c.execute(
                text("SELECT value FROM app_meta WHERE key='active_profile'")
            ).first()
            valid = None
            if active_row:
                valid = c.execute(
                    text("SELECT id FROM profiles WHERE id=:id"),
                    {"id": active_row[0]},
                ).first()
            if valid is None:
                first_id = c.exec_driver_sql(
                    "SELECT id FROM profiles ORDER BY created_at LIMIT 1"
                ).scalar()
                c.execute(
                    text("INSERT OR REPLACE INTO app_meta(key, value) VALUES ('active_profile', :id)"),
                    {"id": first_id},
                )


def active_profile_id(db) -> str:
    ensure_schema(db)
    with db.connect() as c:
        row = c.execute(
            text("SELECT value FROM app_meta WHERE key='active_profile'")
        ).first()
        if row:
            return str(row[0])
        return str(
            c.exec_driver_sql(
                "SELECT id FROM profiles ORDER BY created_at LIMIT 1"
            ).scalar()
        )


def _format_profile_row(row, active_id: str) -> dict:
    try:
        parsed = json.loads(row[5] or "{}")
    except Exception:
        parsed = {}
    done_count = len(parsed.get("done") or {}) if isinstance(parsed.get("done"), dict) else 0
    day = int(parsed.get("day") or 1)
    pid = str(row[0])
    return {
        "id": pid,
        "name": str(row[1]),
        "targetBand": float(row[2]),
        "avatarColor": str(row[3]),
        "rev": int(row[4]),
        "createdAt": str(row[6]),
        "updatedAt": str(row[7]),
        "syncUrl": str(row[8] or ""),
        "lastSyncedRev": int(row[9] or 0),
        "lastSyncedAt": str(row[10] or ""),
        "hasSyncToken": bool(_get_sync_token(pid)),
        "day": day,
        "xp": done_count * 10,
        "active": pid == active_id,
    }


def list_profiles(db) -> dict:
    ensure_schema(db)
    with db.connect() as c:
        active_row = c.execute(
            text("SELECT value FROM app_meta WHERE key='active_profile'")
        ).first()
        active_id = str(active_row[0]) if active_row else DEFAULT_PROFILE_ID
        rows = c.exec_driver_sql(
            """
            SELECT id, name, target_band, avatar_color, rev, body, created_at, updated_at,
                   sync_url, last_synced_rev, last_synced_at
            FROM profiles
            ORDER BY created_at ASC
            """
        ).fetchall()
    return {
        "activeId": active_id,
        "profiles": [_format_profile_row(r, active_id) for r in rows],
    }


def get_profile(db, profile_id: str | None = None) -> dict:
    ensure_schema(db)
    pid = profile_id or active_profile_id(db)
    active_id = active_profile_id(db)
    with db.connect() as c:
        row = c.execute(
            text(
                """
                SELECT id, name, target_band, avatar_color, rev, body, created_at, updated_at,
                       sync_url, last_synced_rev, last_synced_at
                FROM profiles WHERE id=:id
                """
            ),
            {"id": pid},
        ).first()
    if row is None:
        raise HTTPException(404, "Profile not found.")
    return _format_profile_row(row, active_id)


def get_state(db, profile_id: str | None = None) -> dict:
    ensure_schema(db)
    pid = profile_id or active_profile_id(db)
    with db.connect() as c:
        row = c.execute(
            text("SELECT rev, body FROM profiles WHERE id=:id"),
            {"id": pid},
        ).first()
    if row is None:
        raise HTTPException(404, "Profile not found.")
    return {"rev": int(row[0]), "body": json.loads(row[1] or "{}"), "profileId": pid}


def save_state(db, rev: int, body: dict, profile_id: str | None = None) -> int:
    ensure_schema(db)
    pid = profile_id or active_profile_id(db)
    serialized = json.dumps(body)
    now = _now_iso()
    with db.begin() as c:
        changed = c.execute(
            text(
                "UPDATE profiles SET rev=rev+1, body=:b, updated_at=:now WHERE id=:id AND rev=:r"
            ),
            {"b": serialized, "now": now, "id": pid, "r": rev},
        ).rowcount
        if not changed:
            raise HTTPException(409, "Newer version on another device")
        new_rev = int(rev) + 1
        if pid == DEFAULT_PROFILE_ID and _table_exists(c, "progress"):
            c.execute(
                text("UPDATE progress SET rev=:r, body=:b WHERE id=1"),
                {"r": new_rev, "b": serialized},
            )
    return new_rev


def create_profile(
    db,
    name: str,
    target_band: float = DEFAULT_TARGET_BAND,
    avatar_color: str = DEFAULT_AVATAR_COLOR,
    activate: bool = True,
) -> dict:
    ensure_schema(db)
    clean_name = _clean_name(name)
    band = _clean_band(target_band)
    color = _clean_color(avatar_color)
    pid = uuid.uuid4().hex[:16]
    now = _now_iso()
    with db.begin() as c:
        c.execute(
            text(
                """
                INSERT INTO profiles
                (id, name, target_band, avatar_color, rev, body, created_at, updated_at)
                VALUES (:id, :name, :band, :color, 0, '{}', :now, :now)
                """
            ),
            {"id": pid, "name": clean_name, "band": band, "color": color, "now": now},
        )
        if activate:
            c.execute(
                text("INSERT OR REPLACE INTO app_meta(key, value) VALUES ('active_profile', :id)"),
                {"id": pid},
            )
    return list_profiles(db)


def update_profile(
    db,
    profile_id: str,
    *,
    name: str | None = None,
    target_band: float | None = None,
    avatar_color: str | None = None,
    sync_url: str | None = None,
) -> dict:
    ensure_schema(db)
    with db.begin() as c:
        row = c.execute(
            text("SELECT name, target_band, avatar_color, sync_url FROM profiles WHERE id=:id"),
            {"id": profile_id},
        ).first()
        if row is None:
            raise HTTPException(404, "Profile not found.")
        next_name = _clean_name(name) if name is not None else row[0]
        next_band = _clean_band(target_band) if target_band is not None else float(row[1])
        next_color = _clean_color(avatar_color) if avatar_color is not None else row[2]
        next_sync = validate_sync_url(sync_url) if sync_url is not None else row[3]
        c.execute(
            text(
                """
                UPDATE profiles
                SET name=:name, target_band=:band, avatar_color=:color, sync_url=:sync, updated_at=:now
                WHERE id=:id
                """
            ),
            {
                "id": profile_id,
                "name": next_name,
                "band": next_band,
                "color": next_color,
                "sync": next_sync,
                "now": _now_iso(),
            },
        )
    return list_profiles(db)


def select_profile(db, profile_id: str) -> dict:
    ensure_schema(db)
    with db.begin() as c:
        exists = c.execute(
            text("SELECT id FROM profiles WHERE id=:id"),
            {"id": profile_id},
        ).first()
        if exists is None:
            raise HTTPException(404, "Profile not found.")
        c.execute(
            text("INSERT OR REPLACE INTO app_meta(key, value) VALUES ('active_profile', :id)"),
            {"id": profile_id},
        )
    return {**list_profiles(db), "state": get_state(db, profile_id)}


def delete_profile(db, profile_id: str) -> dict:
    ensure_schema(db)
    with db.begin() as c:
        count = c.exec_driver_sql("SELECT COUNT(*) FROM profiles").scalar() or 0
        if count <= 1:
            raise HTTPException(400, "Cannot delete the last remaining profile.")
        deleted = c.execute(
            text("DELETE FROM profiles WHERE id=:id"),
            {"id": profile_id},
        ).rowcount
        if not deleted:
            raise HTTPException(404, "Profile not found.")
        active_row = c.execute(
            text("SELECT value FROM app_meta WHERE key='active_profile'")
        ).first()
        if active_row and active_row[0] == profile_id:
            fallback = c.exec_driver_sql(
                "SELECT id FROM profiles ORDER BY created_at LIMIT 1"
            ).scalar()
            c.execute(
                text("INSERT OR REPLACE INTO app_meta(key, value) VALUES ('active_profile', :id)"),
                {"id": fallback},
            )
    try:
        save_sync_token(profile_id, "")
    except Exception:
        pass
    return list_profiles(db)


# ---------------- Local-First Sync Protocol v1 ----------------


def _newer_timestamp(item: dict) -> float:
    for key in ("at", "last", "last_review", "time", "finished"):
        val = item.get(key)
        if isinstance(val, (int, float)):
            return float(val)
    return 0.0


def _merge_dict_union(left: dict, right: dict, prefer_remote: bool = False) -> dict:
    out = dict(left or {})
    for k, rv in (right or {}).items():
        if k not in out:
            out[k] = rv
            continue
        lv = out[k]
        if isinstance(lv, dict) and isinstance(rv, dict):
            lt = _newer_timestamp(lv)
            rt = _newer_timestamp(rv)
            if lt or rt:
                out[k] = rv if rt > lt else (lv if lt > rt else (rv if prefer_remote else lv))
            else:
                out[k] = {**lv, **rv} if prefer_remote else {**rv, **lv}
        elif isinstance(lv, list) and isinstance(rv, list):
            if len(rv) > len(lv) or (len(rv) == len(lv) and prefer_remote):
                out[k] = rv
        elif prefer_remote and rv not in (None, ""):
            out[k] = rv
    return out


def merge_study_state(local: dict, remote: dict, prefer_remote: bool = False) -> dict:
    """Deterministically merge two learner study state bodies without losing progress."""
    a = local if isinstance(local, dict) else {}
    b = remote if isinstance(remote, dict) else {}
    merged = dict(a)
    for k, bv in b.items():
        if k not in merged:
            merged[k] = bv
    # Always take max study day
    if "day" in a or "day" in b:
        merged["day"] = max(int(a.get("day") or 1), int(b.get("day") or 1))
    # Union completed activities
    if isinstance(a.get("done"), dict) or isinstance(b.get("done"), dict):
        merged["done"] = {**(a.get("done") or {}), **(b.get("done") or {})}
    # Merge dictionary maps keeping newer entries
    for key in (
        "cards",
        "wordCards",
        "draft",
        "results",
        "answers",
        "errors",
        "grammar",
        "training",
        "mocks",
        "tests",
        "assessed",
        "customWords",
        "history",
        "clips",
        "checked",
    ):
        if isinstance(a.get(key), dict) or isinstance(b.get(key), dict):
            merged[key] = _merge_dict_union(
                a.get(key) or {}, b.get(key) or {}, prefer_remote=prefer_remote
            )
    # Deduplicate correctionLog by (spec.id, at, answer) while preserving fixed flags
    if isinstance(a.get("correctionLog"), list) or isinstance(b.get("correctionLog"), list):
        by_key: dict[tuple, dict] = {}
        for entry in [*(a.get("correctionLog") or []), *(b.get("correctionLog") or [])]:
            if not isinstance(entry, dict):
                continue
            spec = entry.get("spec") or {}
            k = (spec.get("id"), entry.get("at"), entry.get("answer"))
            if k not in by_key:
                by_key[k] = dict(entry)
            else:
                if entry.get("fixed") and not by_key[k].get("fixed"):
                    by_key[k]["fixed"] = entry["fixed"]
                    if entry.get("fixedAnswer"):
                        by_key[k]["fixedAnswer"] = entry["fixedAnswer"]
        merged["correctionLog"] = sorted(
            by_key.values(), key=lambda x: float(x.get("at") or 0)
        )
    # Boolean monotonic flags
    if a.get("baseline") or b.get("baseline"):
        merged["baseline"] = True
    return merged


def export_snapshot(db, profile_id: str | None = None) -> dict:
    ensure_schema(db)
    pid = profile_id or active_profile_id(db)
    info = get_profile(db, pid)
    st = get_state(db, pid)
    return {
        "syncVersion": 1,
        "profile": {
            "id": info["id"],
            "name": info["name"],
            "targetBand": info["targetBand"],
            "avatarColor": info["avatarColor"],
            "updatedAt": info["updatedAt"],
        },
        "rev": st["rev"],
        "body": st["body"],
    }


def merge_snapshot(db, snapshot: dict, *, activate: bool = False) -> dict:
    """Merge an incoming Sync Protocol v1 snapshot into local SQLite storage."""
    ensure_schema(db)
    if not isinstance(snapshot, dict) or snapshot.get("syncVersion") != 1:
        raise HTTPException(400, "Unsupported sync snapshot format (expected syncVersion: 1).")
    pinfo = snapshot.get("profile") or {}
    pid = str(pinfo.get("id") or "").strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", pid):
        raise HTTPException(400, "Invalid profile id in sync snapshot.")
    incoming_body = snapshot.get("body")
    if not isinstance(incoming_body, dict):
        raise HTTPException(400, "Invalid state body in sync snapshot.")
    now = _now_iso()
    with db.begin() as c:
        row = c.execute(
            text("SELECT name, target_band, avatar_color, rev, body FROM profiles WHERE id=:id"),
            {"id": pid},
        ).first()
        if row is None:
            name = _clean_name(str(pinfo.get("name") or "Learner"))
            band = _clean_band(pinfo.get("targetBand", DEFAULT_TARGET_BAND))
            color = _clean_color(str(pinfo.get("avatarColor") or DEFAULT_AVATAR_COLOR))
            merged_body = incoming_body
            new_rev = 1
            c.execute(
                text(
                    """
                    INSERT INTO profiles
                    (id, name, target_band, avatar_color, rev, body, created_at, updated_at)
                    VALUES (:id, :name, :band, :color, :rev, :body, :now, :now)
                    """
                ),
                {
                    "id": pid,
                    "name": name,
                    "band": band,
                    "color": color,
                    "rev": new_rev,
                    "body": json.dumps(merged_body),
                    "now": now,
                },
            )
        else:
            local_body = json.loads(row[4] or "{}")
            merged_body = merge_study_state(local_body, incoming_body, prefer_remote=False)
            new_rev = int(row[3]) + 1
            serialized = json.dumps(merged_body)
            c.execute(
                text("UPDATE profiles SET rev=:rev, body=:body, updated_at=:now WHERE id=:id"),
                {"id": pid, "rev": new_rev, "body": serialized, "now": now},
            )
            if pid == DEFAULT_PROFILE_ID and _table_exists(c, "progress"):
                c.execute(
                    text("UPDATE progress SET rev=:r, body=:b WHERE id=1"),
                    {"r": new_rev, "b": serialized},
                )
        if activate:
            c.execute(
                text("INSERT OR REPLACE INTO app_meta(key, value) VALUES ('active_profile', :id)"),
                {"id": pid},
            )
    return export_snapshot(db, pid)


def sync_with_remote(db, profile_id: str | None = None) -> dict:
    """Push local snapshot to the configured sync server and merge the response."""
    ensure_schema(db)
    pid = profile_id or active_profile_id(db)
    info = get_profile(db, pid)
    sync_url = validate_sync_url(info["syncUrl"])
    if not sync_url:
        raise HTTPException(400, "Set a remote Sync Server URL for this profile first.")
    snap = export_snapshot(db, pid)
    headers = {"Content-Type": "application/json"}
    token = _get_sync_token(pid)
    if token:
        headers["Authorization"] = f"Bearer {token}"
    try:
        with httpx.Client(timeout=30, trust_env=False) as client:
            resp = client.post(sync_url, headers=headers, json=snap)
            resp.raise_for_status()
            remote_snap = resp.json()
    except httpx.HTTPError:
        raise HTTPException(503, "Sync server unavailable. Your local progress is safe.")
    merged = merge_snapshot(db, remote_snap)
    now = _now_iso()
    with db.begin() as c:
        c.execute(
            text(
                "UPDATE profiles SET last_synced_rev=:r, last_synced_at=:now WHERE id=:id"
            ),
            {"id": pid, "r": merged["rev"], "now": now},
        )
    return {
        "snapshot": merged,
        "profiles": list_profiles(db),
        "state": get_state(db, pid),
    }
