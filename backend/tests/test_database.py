from contextlib import closing

from app.database import connect, reset_database


def count_users(path):
    with closing(connect(path)) as connection:
        return connection.execute("SELECT COUNT(*) FROM users").fetchone()[0]


def test_reset_database_creates_an_empty_users_table(tmp_path):
    path = tmp_path / "test.db"

    reset_database(path)

    assert count_users(path) == 0


def test_reset_database_discards_existing_data(tmp_path):
    path = tmp_path / "test.db"
    reset_database(path)
    with closing(connect(path)) as connection:
        connection.execute(
            "INSERT INTO users (email, password_hash) VALUES ('ada@example.com', 'hash')"
        )
        connection.commit()
    assert count_users(path) == 1

    reset_database(path)

    assert count_users(path) == 0
