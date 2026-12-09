import sqlalchemy as sa
from fastapi import APIRouter, HTTPException

from .. import clock, schemas
from ..db import activities, contacts, deals, get_engine
from ..services.timeline import entries_query, entry
from .common import MAX_ID, require

router = APIRouter(prefix="/activities", tags=["activities"])


def _read(conn, activity_id: int) -> dict:
    return entry(conn.execute(entries_query().where(activities.c.id == activity_id)).one())


def _editable(conn, activity_id: int) -> None:
    kind = (
        None
        if not 1 <= activity_id <= MAX_ID
        else conn.execute(sa.select(activities.c.kind).where(activities.c.id == activity_id)).scalar()
    )
    if kind is None:
        raise HTTPException(404, "This activity doesn't exist. It may have been deleted.")
    if kind == "stage_change":
        raise HTTPException(409, "Stage changes are recorded by Accountable and can't be changed or deleted.")


@router.post("", response_model=schemas.Entry, status_code=201)
def log_activity(body: schemas.ActivityIn):
    if (body.contact_id is None) == (body.deal_id is None):
        raise HTTPException(422, "Log the activity on a contact or on a deal.")
    now = clock.now()
    with get_engine().begin() as conn:
        require(conn, contacts, body.contact_id, linked=True)
        require(conn, deals, body.deal_id, linked=True)
        values = body.model_dump()
        if body.deal_id is not None:
            # Concern 5: the activity stays with the deal's main contact at this moment.
            values["contact_id"] = conn.execute(
                sa.select(deals.c.contact_id).where(deals.c.id == body.deal_id)
            ).scalar()
        values["occurred_at"] = body.occurred_at or now
        activity_id = conn.execute(
            sa.insert(activities)
            .values(
                **values,
                follow_up_done=False,
                created_at=now,
                updated_at=now,
            )
            .returning(activities.c.id)
        ).scalar_one()
        return _read(conn, activity_id)


@router.patch("/{activity_id}", response_model=schemas.Entry)
def update_activity(activity_id: int, body: schemas.ActivityPatch):
    with get_engine().begin() as conn:
        _editable(conn, activity_id)
        values = body.model_dump(exclude_unset=True)
        for required in ("kind", "description", "occurred_at", "follow_up_done"):
            if required in values and values[required] is None:
                values.pop(required)
        if values:
            conn.execute(
                sa.update(activities).where(activities.c.id == activity_id).values(**values, updated_at=clock.now())
            )
        return _read(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int):
    with get_engine().begin() as conn:
        _editable(conn, activity_id)
        conn.execute(sa.delete(activities).where(activities.c.id == activity_id))
