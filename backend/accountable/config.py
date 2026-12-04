"""Where the database lives. Tests and the end-to-end run set ACCOUNTABLE_DB to their own file."""

import os
from pathlib import Path

DEFAULT_DB = Path(__file__).resolve().parents[2] / "data" / "accountable.db"


def db_path() -> Path:
    path = Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB).resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    return path
