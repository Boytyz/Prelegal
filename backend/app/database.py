"""The temporary SQLite database, rebuilt from scratch each time the server starts."""

import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path

DATABASE_PATH = Path(tempfile.gettempdir()) / "prelegal.db"

SCHEMA = """
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
"""


def connect(path: Path = DATABASE_PATH) -> sqlite3.Connection:
    """Opens a connection to the database."""
    return sqlite3.connect(path)


def reset_database(path: Path = DATABASE_PATH) -> None:
    """Deletes any existing database and creates an empty one from the schema."""
    path.unlink(missing_ok=True)
    with closing(connect(path)) as connection:
        connection.executescript(SCHEMA)
