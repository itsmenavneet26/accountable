"""Helpers the routers share."""

import sqlalchemy as sa
from fastapi import HTTPException

from ..db import contacts, deals, organizations

MAX_ID = 2**63 - 1  # the largest id SQLite can store

LABELS = {organizations: "organization", contacts: "contact", deals: "deal"}


def require(conn: sa.Connection, table: sa.Table, record_id: int | None, *, linked: bool = False) -> None:
    """404 for a missing record in the path; 422 for a missing linked record in the body."""
    if record_id is None:
        return
    in_range = 1 <= record_id <= MAX_ID
    found = in_range and conn.execute(sa.select(table.c.id).where(table.c.id == record_id)).first()
    if not found:
        label = LABELS.get(table, "record")
        if linked:
            raise HTTPException(422, f"That {label} doesn't exist any more. Choose another one.")
        raise HTTPException(404, f"This {label} doesn't exist. It may have been deleted.")
