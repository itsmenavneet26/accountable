"""Stage changes and moves on the board (R13, R15, R16, R42)."""

import sqlalchemy as sa

from .. import clock, rules
from ..db import activities, contacts, deals


def column_ids(conn: sa.Connection, stage: str, exclude: int | None = None) -> list[int]:
    query = sa.select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    if exclude is not None:
        query = query.where(deals.c.id != exclude)
    return list(conn.execute(query).scalars())


def renumber(conn: sa.Connection, ids: list[int]) -> None:
    for position, deal_id in enumerate(ids):
        conn.execute(sa.update(deals).where(deals.c.id == deal_id).values(position=position))


def apply_closed_effects(conn: sa.Connection, stage: str, contact_id: int | None) -> dict:
    """Won or Lost sets the close date to today; Won makes the main contact a customer."""
    values = {}
    if stage in rules.CLOSED_STAGES:
        values["close_date"] = clock.today()
    if stage == "won" and contact_id is not None:
        conn.execute(
            sa.update(contacts).where(contacts.c.id == contact_id).values(status="customer", updated_at=clock.now())
        )
    return values


def change_stage(conn: sa.Connection, deal_id: int, new_stage: str) -> None:
    """Move a deal to a new stage with every effect, leaving its position to the caller."""
    deal = conn.execute(sa.select(deals).where(deals.c.id == deal_id)).one()
    if deal.stage == new_stage:
        return
    now = clock.now()
    values = {"stage": new_stage, "probability": rules.default_probability(new_stage), "updated_at": now}
    values |= apply_closed_effects(conn, new_stage, deal.contact_id)
    conn.execute(sa.update(deals).where(deals.c.id == deal_id).values(**values))
    conn.execute(
        sa.insert(activities).values(
            kind="stage_change",
            deal_id=deal_id,
            contact_id=deal.contact_id,
            description=f"Moved from {rules.STAGE_NAMES[deal.stage]} to {rules.STAGE_NAMES[new_stage]}",
            from_stage=deal.stage,
            to_stage=new_stage,
            occurred_at=now,
            follow_up_date=None,
            follow_up_done=False,
            created_at=now,
            updated_at=now,
        )
    )


def move(conn: sa.Connection, deal_id: int, stage: str, index: int) -> None:
    """Put a deal at a place in a stage's column, renumbering both columns."""
    old_stage = conn.execute(sa.select(deals.c.stage).where(deals.c.id == deal_id)).scalar_one()
    if old_stage != stage:
        change_stage(conn, deal_id, stage)
        renumber(conn, column_ids(conn, old_stage, exclude=deal_id))
    target = column_ids(conn, stage, exclude=deal_id)
    index = max(0, min(index, len(target)))
    target.insert(index, deal_id)
    renumber(conn, target)


def put_on_top(conn: sa.Connection, deal_id: int, stage: str) -> None:
    """A new deal, or one whose stage changed outside the board, goes to the top of its column."""
    renumber(conn, [deal_id] + column_ids(conn, stage, exclude=deal_id))
