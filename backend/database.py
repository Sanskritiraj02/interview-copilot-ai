"""SQLite persistence layer for Interview Copilot AI."""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Generator


def _default_db_path() -> Path:
    custom = os.environ.get("INTERVIEW_COPILOT_DB")
    if custom:
        return Path(custom)
    base_dir = Path(os.environ.get("APPDATA") or Path.home()) / "InterviewCopilotAI"
    try:
        base_dir.mkdir(parents=True, exist_ok=True)
        return base_dir / "interview_copilot.db"
    except OSError:
        local_dir = Path(__file__).resolve().parent / "data"
        return local_dir / "interview_copilot.db"


DB_PATH = _default_db_path()


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def get_connection(db_path: Path | None = None) -> Generator[sqlite3.Connection, None, None]:
    """Yield a configured SQLite connection with row factory enabled."""
    target = db_path or DB_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db(db_path: Path | None = None) -> None:
    """Create database tables if they do not yet exist."""
    with get_connection(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                mode TEXT NOT NULL DEFAULT 'practice',
                topic TEXT NOT NULL DEFAULT 'General',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS history (
                id TEXT PRIMARY KEY,
                session_id TEXT,
                question TEXT NOT NULL,
                answer_mode TEXT NOT NULL,
                category TEXT NOT NULL,
                input_method TEXT NOT NULL DEFAULT 'typed',
                response_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )


def create_session(
    title: str,
    mode: str = "practice",
    topic: str = "General",
    db_path: Path | None = None,
) -> dict[str, Any]:
    """Insert a new practice or mock interview session."""
    session_id = str(uuid.uuid4())
    now = _utc_now()
    with get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO sessions (id, title, mode, topic, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (session_id, title, mode, topic, now, now),
        )
    return {
        "id": session_id,
        "title": title,
        "mode": mode,
        "topic": topic,
        "created_at": now,
        "updated_at": now,
    }


def list_sessions(db_path: Path | None = None) -> list[dict[str, Any]]:
    """Return all saved sessions ordered by most recently updated."""
    with get_connection(db_path) as conn:
        rows = conn.execute(
            """
            SELECT s.*, COUNT(h.id) AS question_count
            FROM sessions s
            LEFT JOIN history h ON h.session_id = s.id
            GROUP BY s.id
            ORDER BY s.updated_at DESC
            """
        ).fetchall()
    return [dict(row) for row in rows]


def delete_session(session_id: str, db_path: Path | None = None) -> bool:
    """Delete a session and its associated history entries."""
    with get_connection(db_path) as conn:
        cursor = conn.execute("DELETE FROM sessions WHERE id = ?", (session_id,))
    return cursor.rowcount > 0


def save_history_entry(
    question: str,
    answer_mode: str,
    category: str,
    response_data: dict[str, Any],
    input_method: str = "typed",
    session_id: str | None = None,
    db_path: Path | None = None,
) -> dict[str, Any]:
    """Persist a question-response entry to history."""
    entry_id = str(uuid.uuid4())
    now = _utc_now()
    with get_connection(db_path) as conn:
        if session_id:
            exists = conn.execute("SELECT 1 FROM sessions WHERE id = ?", (session_id,)).fetchone()
            if not exists:
                conn.execute(
                    """
                    INSERT INTO sessions (id, title, mode, topic, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (session_id, question[:60] or "Practice Session", "practice", category, now, now),
                )
            else:
                conn.execute("UPDATE sessions SET updated_at = ? WHERE id = ?", (now, session_id))

        conn.execute(
            """
            INSERT INTO history (id, session_id, question, answer_mode, category, input_method, response_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                entry_id,
                session_id,
                question,
                answer_mode,
                category,
                input_method,
                json.dumps(response_data),
                now,
            ),
        )
    return {
        "id": entry_id,
        "session_id": session_id,
        "question": question,
        "answer_mode": answer_mode,
        "category": category,
        "input_method": input_method,
        "response": response_data,
        "created_at": now,
    }


def list_history(
    session_id: str | None = None,
    category: str | None = None,
    limit: int = 100,
    db_path: Path | None = None,
) -> list[dict[str, Any]]:
    """Query saved interview history entries."""
    query = "SELECT * FROM history WHERE 1=1"
    params: list[Any] = []
    if session_id:
        query += " AND session_id = ?"
        params.append(session_id)
    if category and category != "All":
        query += " AND category = ?"
        params.append(category)
    query += " ORDER BY created_at DESC LIMIT ?"
    params.append(limit)

    with get_connection(db_path) as conn:
        rows = conn.execute(query, params).fetchall()

    results: list[dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        item["response"] = json.loads(item.pop("response_json"))
        results.append(item)
    return results


def delete_history_entry(entry_id: str, db_path: Path | None = None) -> bool:
    """Delete a single history item by id."""
    with get_connection(db_path) as conn:
        cursor = conn.execute("DELETE FROM history WHERE id = ?", (entry_id,))
    return cursor.rowcount > 0


def clear_all_history(db_path: Path | None = None) -> int:
    """Remove all saved sessions and history items."""
    with get_connection(db_path) as conn:
        count = conn.execute("SELECT COUNT(*) FROM history").fetchone()[0]
        conn.execute("DELETE FROM history")
        conn.execute("DELETE FROM sessions")
    return int(count)


def get_settings(db_path: Path | None = None) -> dict[str, Any]:
    """Load persisted user settings (excluding sensitive keys unless stored locally)."""
    with get_connection(db_path) as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
    return {row["key"]: json.loads(row["value"]) for row in rows}


def update_settings(payload: dict[str, Any], db_path: Path | None = None) -> dict[str, Any]:
    """Upsert key-value settings pairs."""
    now = _utc_now()
    with get_connection(db_path) as conn:
        for key, value in payload.items():
            conn.execute(
                """
                INSERT INTO settings (key, value, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
                """,
                (key, json.dumps(value), now),
            )
    return get_settings(db_path)
