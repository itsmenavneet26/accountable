import sqlalchemy as sa
from fastapi import APIRouter

from .. import clock, schemas
from ..db import contacts, deals, get_engine, organizations
from ..services import deletes, records, timeline
from .common import require

router = APIRouter(prefix="/contacts", tags=["contacts"])


def _read(conn, contact_id: int) -> dict:
    require(conn, contacts, contact_id)
    contact = records.contacts_list(conn, contacts.c.id == contact_id)[0]
    contact["deals"] = records.deals_list(conn, deals.c.contact_id == contact_id)
    contact["timeline"] = timeline.for_contact(conn, contact_id)
    return contact


@router.get("", response_model=list[schemas.Contact])
def list_contacts():
    with get_engine().connect() as conn:
        return records.contacts_list(conn)


@router.post("", response_model=schemas.ContactDetail, status_code=201)
def create_contact(body: schemas.ContactIn):
    now = clock.now()
    with get_engine().begin() as conn:
        require(conn, organizations, body.organization_id, linked=True)
        contact_id = conn.execute(
            sa.insert(contacts).values(**body.model_dump(), created_at=now, updated_at=now).returning(contacts.c.id)
        ).scalar_one()
        return _read(conn, contact_id)


@router.get("/{contact_id}", response_model=schemas.ContactDetail)
def read_contact(contact_id: int):
    with get_engine().connect() as conn:
        return _read(conn, contact_id)


@router.patch("/{contact_id}", response_model=schemas.ContactDetail)
def update_contact(contact_id: int, body: schemas.ContactPatch):
    with get_engine().begin() as conn:
        require(conn, contacts, contact_id)
        # Only the organization can be cleared; a null for any other field means "leave it as it is".
        values = {
            k: v for k, v in body.model_dump(exclude_unset=True).items() if v is not None or k == "organization_id"
        }
        require(conn, organizations, values.get("organization_id"), linked=True)
        if values:
            conn.execute(
                sa.update(contacts).where(contacts.c.id == contact_id).values(**values, updated_at=clock.now())
            )
        return _read(conn, contact_id)


@router.get("/{contact_id}/delete-impact", response_model=schemas.ContactImpact)
def contact_delete_impact(contact_id: int):
    with get_engine().connect() as conn:
        require(conn, contacts, contact_id)
        return deletes.contact_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int):
    with get_engine().begin() as conn:
        require(conn, contacts, contact_id)
        deletes.delete_contact(conn, contact_id)
