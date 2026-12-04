"""The delete rules (concern 7) and the counts the delete dialogs show (R26)."""

import sqlalchemy as sa

from ..db import activities, contacts, deals, organizations
from .deals import column_ids, renumber


def _count(conn: sa.Connection, table: sa.Table, *where) -> int:
    return conn.execute(sa.select(sa.func.count()).select_from(table).where(*where)).scalar_one()


def organization_impact(conn: sa.Connection, org_id: int) -> dict:
    return {
        "contacts": _count(conn, contacts, contacts.c.organization_id == org_id),
        "deals": _count(conn, deals, deals.c.organization_id == org_id),
    }


def contact_impact(conn: sa.Connection, contact_id: int) -> dict:
    return {
        "activities": _count(conn, activities, activities.c.contact_id == contact_id, activities.c.deal_id.is_(None)),
        "deals": _count(conn, deals, deals.c.contact_id == contact_id),
    }


def deal_impact(conn: sa.Connection, deal_id: int) -> dict:
    return {
        "activities": _count(conn, activities, activities.c.deal_id == deal_id, activities.c.kind != "stage_change"),
        "stage_changes": _count(conn, activities, activities.c.deal_id == deal_id, activities.c.kind == "stage_change"),
    }


def delete_organization(conn: sa.Connection, org_id: int) -> None:
    """Its contacts and deals are kept without an organization."""
    conn.execute(sa.update(contacts).where(contacts.c.organization_id == org_id).values(organization_id=None))
    conn.execute(sa.update(deals).where(deals.c.organization_id == org_id).values(organization_id=None))
    conn.execute(sa.delete(organizations).where(organizations.c.id == org_id))


def delete_contact(conn: sa.Connection, contact_id: int) -> None:
    """Its own activities go. Its deals, and activities logged on deals, are kept without it."""
    conn.execute(sa.delete(activities).where(activities.c.contact_id == contact_id, activities.c.deal_id.is_(None)))
    conn.execute(sa.update(activities).where(activities.c.contact_id == contact_id).values(contact_id=None))
    conn.execute(sa.update(deals).where(deals.c.contact_id == contact_id).values(contact_id=None))
    conn.execute(sa.delete(contacts).where(contacts.c.id == contact_id))


def delete_deal(conn: sa.Connection, deal_id: int) -> None:
    """Its activities and stage history go with it."""
    stage = conn.execute(sa.select(deals.c.stage).where(deals.c.id == deal_id)).scalar_one()
    conn.execute(sa.delete(activities).where(activities.c.deal_id == deal_id))
    conn.execute(sa.delete(deals).where(deals.c.id == deal_id))
    renumber(conn, column_ids(conn, stage))
