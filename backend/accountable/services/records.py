"""Reading organizations, contacts and deals in the shape the API returns them."""

from typing import TypedDict

import sqlalchemy as sa

from .. import clock, rules
from ..db import contacts, deals, organizations
from .timeline import contact_name


def organizations_list(conn: sa.Connection, *where) -> list[dict]:
    contact_count = sa.select(sa.func.count()).where(contacts.c.organization_id == organizations.c.id).scalar_subquery()
    open_deals = deals.c.organization_id == organizations.c.id, deals.c.stage.in_(rules.OPEN_STAGES)
    open_count = sa.select(sa.func.count()).where(*open_deals).scalar_subquery()
    open_value = sa.select(sa.func.coalesce(sa.func.sum(deals.c.value_cents), 0)).where(*open_deals).scalar_subquery()
    query = (
        sa.select(
            organizations,
            contact_count.label("contact_count"),
            open_count.label("open_deal_count"),
            open_value.label("open_cents"),
        )
        .where(*where)
        .order_by(organizations.c.name, organizations.c.id)
    )
    return [
        {
            "id": r.id,
            "name": r.name,
            "website": r.website,
            "industry": r.industry,
            "notes": r.notes,
            "contact_count": r.contact_count,
            "open_deal_count": r.open_deal_count,
            "open_value": r.open_cents / 100,
        }
        for r in conn.execute(query)
    ]


def contacts_list(conn: sa.Connection, *where) -> list[dict]:
    query = (
        sa.select(contacts, organizations.c.name.label("organization_name"))
        .select_from(contacts.outerjoin(organizations, contacts.c.organization_id == organizations.c.id))
        .where(*where)
        .order_by(contacts.c.last_name, contacts.c.first_name, contacts.c.id)
    )
    return [
        {
            "id": r.id,
            "first_name": r.first_name,
            "last_name": r.last_name,
            "name": contact_name(r.first_name, r.last_name),
            "email": r.email,
            "phone": r.phone,
            "job_title": r.job_title,
            "organization_id": r.organization_id,
            "organization_name": r.organization_name,
            "status": r.status,
        }
        for r in conn.execute(query)
    ]


def deals_list(conn: sa.Connection, *where) -> list[dict]:
    today = clock.today()
    query = (
        sa.select(deals, organizations.c.name.label("organization_name"), contacts.c.first_name, contacts.c.last_name)
        .select_from(
            deals.outerjoin(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
                contacts, deals.c.contact_id == contacts.c.id
            )
        )
        .where(*where)
        .order_by(deals.c.position, deals.c.id)
    )
    return [
        {
            "id": r.id,
            "name": r.name,
            "organization_id": r.organization_id,
            "organization_name": r.organization_name,
            "contact_id": r.contact_id,
            "contact_name": contact_name(r.first_name, r.last_name),
            "stage": r.stage,
            "value": r.value_cents / 100,
            "probability": r.probability,
            "expected": round(r.value_cents * r.probability / 100) / 100,
            "close_date": r.close_date,
            "late": rules.is_late(r.stage, r.close_date, today),
            "position": r.position,
        }
        for r in conn.execute(query)
    ]


class BoardColumn(TypedDict):
    stage: str
    name: str
    count: int
    total: float
    expected: float
    deals: list[dict]


def board(conn: sa.Connection) -> dict:
    all_deals = deals_list(conn)
    columns: list[BoardColumn] = []
    for key, name, _ in rules.STAGES:
        cards = [d for d in all_deals if d["stage"] == key]
        columns.append(
            {
                "stage": key,
                "name": name,
                "count": len(cards),
                "total": sum(d["value"] for d in cards),
                "expected": round(sum(d["expected"] for d in cards), 2),
                "deals": cards,
            }
        )
    open_columns = [c for c in columns if c["stage"] in rules.OPEN_STAGES]
    return {
        "columns": columns,
        "open_total": sum(c["total"] for c in open_columns),
        "open_expected": round(sum(c["expected"] for c in open_columns), 2),
    }
