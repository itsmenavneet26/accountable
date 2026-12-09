import sqlalchemy as sa
from fastapi import APIRouter

from .. import clock, rules, schemas
from ..db import contacts, deals, get_engine, organizations
from ..services import deals as deal_service
from ..services import deletes, records, timeline
from .common import require

router = APIRouter(prefix="/deals", tags=["deals"])


def _read(conn, deal_id: int) -> dict:
    require(conn, deals, deal_id)
    deal = records.deals_list(conn, deals.c.id == deal_id)[0]
    deal["timeline"] = timeline.for_deal(conn, deal_id)
    return deal


@router.get("", response_model=list[schemas.Deal])
def list_deals():
    with get_engine().connect() as conn:
        return records.deals_list(conn)


@router.post("", response_model=schemas.DealDetail, status_code=201)
def create_deal(body: schemas.DealIn):
    now = clock.now()
    with get_engine().begin() as conn:
        require(conn, organizations, body.organization_id, linked=True)
        require(conn, contacts, body.contact_id, linked=True)
        values = body.model_dump(exclude={"value"})
        if values["probability"] is None:
            values["probability"] = rules.default_probability(body.stage)
        closed = deal_service.apply_closed_effects(conn, body.stage, body.contact_id)
        if body.close_date is None:
            values |= closed
        deal_id = conn.execute(
            sa.insert(deals)
            .values(
                **values,
                value_cents=round(body.value * 100),
                position=0,
                created_at=now,
                updated_at=now,
            )
            .returning(deals.c.id)
        ).scalar_one()
        deal_service.put_on_top(conn, deal_id, body.stage)
        return _read(conn, deal_id)


@router.get("/{deal_id}", response_model=schemas.DealDetail)
def read_deal(deal_id: int):
    with get_engine().connect() as conn:
        return _read(conn, deal_id)


@router.patch("/{deal_id}", response_model=schemas.DealDetail)
def update_deal(deal_id: int, body: schemas.DealPatch):
    with get_engine().begin() as conn:
        require(conn, deals, deal_id)
        values = body.model_dump(exclude_unset=True)
        require(conn, organizations, values.get("organization_id"), linked=True)
        require(conn, contacts, values.get("contact_id"), linked=True)
        if "value" in values:
            if values["value"] is None:
                values.pop("value")
            else:
                values["value_cents"] = round(values.pop("value") * 100)
        for required in ("name", "stage", "probability"):
            if values.get(required, "") is None:
                values.pop(required)
        # Other fields first, so a stage change applies to the new main contact.
        stage = values.pop("stage", None)
        probability = values.pop("probability", None)
        if values:
            conn.execute(sa.update(deals).where(deals.c.id == deal_id).values(**values, updated_at=clock.now()))
        old_stage = conn.execute(sa.select(deals.c.stage).where(deals.c.id == deal_id)).scalar_one()
        if stage and stage != old_stage:
            deal_service.change_stage(conn, deal_id, stage)
            if values.get("close_date") is not None:
                # A close date typed with the stage change wins over today's date, as it does on create.
                conn.execute(sa.update(deals).where(deals.c.id == deal_id).values(close_date=values["close_date"]))
            deal_service.renumber(conn, deal_service.column_ids(conn, old_stage, exclude=deal_id))
            deal_service.put_on_top(conn, deal_id, stage)
        if probability is not None:
            conn.execute(sa.update(deals).where(deals.c.id == deal_id).values(probability=probability))
        return _read(conn, deal_id)


@router.post("/{deal_id}/move", response_model=schemas.Board)
def move_deal(deal_id: int, body: schemas.MoveIn):
    with get_engine().begin() as conn:
        require(conn, deals, deal_id)
        deal_service.move(conn, deal_id, body.stage, body.index)
        return records.board(conn)


@router.get("/{deal_id}/delete-impact", response_model=schemas.DealImpact)
def deal_delete_impact(deal_id: int):
    with get_engine().connect() as conn:
        require(conn, deals, deal_id)
        return deletes.deal_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int):
    with get_engine().begin() as conn:
        require(conn, deals, deal_id)
        deletes.delete_deal(conn, deal_id)
