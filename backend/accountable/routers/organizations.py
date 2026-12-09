import sqlalchemy as sa
from fastapi import APIRouter

from .. import clock, schemas
from ..db import contacts, deals, get_engine, organizations
from ..services import deletes, records
from .common import require

router = APIRouter(prefix="/organizations", tags=["organizations"])


def _read(conn, org_id: int) -> dict:
    require(conn, organizations, org_id)
    org = records.organizations_list(conn, organizations.c.id == org_id)[0]
    org["contacts"] = records.contacts_list(conn, contacts.c.organization_id == org_id)
    org["deals"] = records.deals_list(conn, deals.c.organization_id == org_id)
    return org


@router.get("", response_model=list[schemas.Organization])
def list_organizations():
    with get_engine().connect() as conn:
        return records.organizations_list(conn)


@router.post("", response_model=schemas.OrganizationDetail, status_code=201)
def create_organization(body: schemas.OrganizationIn):
    now = clock.now()
    with get_engine().begin() as conn:
        org_id = conn.execute(
            sa.insert(organizations)
            .values(**body.model_dump(), created_at=now, updated_at=now)
            .returning(organizations.c.id)
        ).scalar_one()
        return _read(conn, org_id)


@router.get("/{org_id}", response_model=schemas.OrganizationDetail)
def read_organization(org_id: int):
    with get_engine().connect() as conn:
        return _read(conn, org_id)


@router.patch("/{org_id}", response_model=schemas.OrganizationDetail)
def update_organization(org_id: int, body: schemas.OrganizationPatch):
    with get_engine().begin() as conn:
        require(conn, organizations, org_id)
        # Every field is required in the database, so a null means "leave it as it is".
        values = {k: v for k, v in body.model_dump(exclude_unset=True).items() if v is not None}
        if values:
            conn.execute(
                sa.update(organizations).where(organizations.c.id == org_id).values(**values, updated_at=clock.now())
            )
        return _read(conn, org_id)


@router.get("/{org_id}/delete-impact", response_model=schemas.OrganizationImpact)
def organization_delete_impact(org_id: int):
    with get_engine().connect() as conn:
        require(conn, organizations, org_id)
        return deletes.organization_impact(conn, org_id)


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int):
    with get_engine().begin() as conn:
        require(conn, organizations, org_id)
        deletes.delete_organization(conn, org_id)
