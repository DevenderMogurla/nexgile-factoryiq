"""Hand-written SQLite connection and parameterized query helpers (NO ORM)."""

from __future__ import annotations

import os
import sqlite3
from pathlib import Path
from typing import Any, Iterator, Sequence

from contextlib import contextmanager

BACKEND_DIR = Path(__file__).resolve().parent.parent
DB_PATH = Path(os.getenv("FACTORYIQ_DB_PATH", str(BACKEND_DIR / "factoryiq.db")))
SCHEMA_PATH = BACKEND_DIR / "schema.sql"
SEED_PATH = BACKEND_DIR / "seed.sql"


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 5000")
    return conn


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    """Yield a SQLite connection with foreign keys enabled and automatic commit/rollback."""
    conn = _connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(force_reset: bool = False) -> None:
    """Create schema and seed realistic demo data if the database is missing or empty."""
    needs_init = force_reset or not DB_PATH.exists() or DB_PATH.stat().st_size == 0
    if not needs_init:
        with get_connection() as conn:
            row = conn.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'projects'"
            ).fetchone()
            needs_init = row is None

    if not needs_init:
        return

    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_connection() as conn:
        conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
        conn.executescript(SEED_PATH.read_text(encoding="utf-8"))


def fetch_all(sql: str, params: Sequence[Any] = ()) -> list[dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(sql, tuple(params)).fetchall()
        return [dict(row) for row in rows]


def fetch_one(sql: str, params: Sequence[Any] = ()) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(sql, tuple(params)).fetchone()
        return dict(row) if row is not None else None


def execute_write(sql: str, params: Sequence[Any] = ()) -> tuple[int, int]:
    """Execute an INSERT/UPDATE/DELETE statement; return (lastrowid, rowcount)."""
    with get_connection() as conn:
        cur = conn.execute(sql, tuple(params))
        return int(cur.lastrowid or 0), int(cur.rowcount)
