from datetime import date

import pytest
from fastapi.testclient import TestClient

TODAY = date(2026, 12, 4)


@pytest.fixture(autouse=True)
def fresh_db(tmp_path, monkeypatch):
    """Every test gets its own database file and a fixed today."""
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    monkeypatch.setenv("ACCOUNTABLE_TODAY", TODAY.isoformat())
    return path


@pytest.fixture
def engine(fresh_db):
    from accountable.db import get_engine, metadata, set_changed

    engine = get_engine()
    metadata.create_all(engine)
    with engine.begin() as conn:
        set_changed(conn, False)
    return engine


@pytest.fixture
def client(engine):
    """An app on an empty database (the file exists, so it isn't seeded)."""
    from accountable.main import app

    with TestClient(app) as c:
        yield c


@pytest.fixture
def sample_client(fresh_db):
    """An app on a new database, which seeds itself."""
    from accountable.main import app

    with TestClient(app) as c:
        yield c
