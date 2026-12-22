"""Top-level db.py convenience module re-exporting SQLite helpers and queries."""

from db.connection import DB_PATH, execute_write, fetch_all, fetch_one, get_connection, init_db
from db import queries

__all__ = [
    "DB_PATH",
    "get_connection",
    "init_db",
    "fetch_all",
    "fetch_one",
    "execute_write",
    "queries",
]
