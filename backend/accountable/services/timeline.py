"""Timelines for a contact (R18) and a deal (R32), and the shape of one entry."""

import sqlalchemy as sa

from .. import clock, rules
from ..db import activities, contacts, deals


def contact_name(first: str | None, last: str | None) -> str | None:
    if last is None:
        return None
    return f"{first} {last}".strip()


def entries_query() -> sa.Select:
    return (
        sa.select(activities, contacts.c.first_name, contacts.c.last_name, deals.c.name.label("deal_name"))
        .select_from(
            activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id).outerjoin(
                deals, activities.c.deal_id == deals.c.id
            )
        )
        .order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    )


def entry(row, today=None) -> dict:
    today = today or clock.today()
    return {
        "id": row.id,
        "kind": row.kind,
        "description": row.description,
        "occurred_at": row.occurred_at,
        "contact_id": row.contact_id,
        "contact_name": contact_name(row.first_name, row.last_name),
        "deal_id": row.deal_id,
        "deal_name": row.deal_name,
        "from_stage": row.from_stage,
        "to_stage": row.to_stage,
        "follow_up_date": row.follow_up_date,
        "follow_up_done": row.follow_up_done,
        "follow_up_state": rules.follow_up_state(row.follow_up_date, row.follow_up_done, today),
        "follow_up_days": (row.follow_up_date - today).days if row.follow_up_date else None,
    }


def for_contact(conn: sa.Connection, contact_id: int) -> list[dict]:
    """Its own activities, plus those logged on deals while it was their main contact."""
    rows = conn.execute(entries_query().where(activities.c.contact_id == contact_id))
    return [entry(r) for r in rows]


def for_deal(conn: sa.Connection, deal_id: int) -> list[dict]:
    rows = conn.execute(entries_query().where(activities.c.deal_id == deal_id))
    return [entry(r) for r in rows]
