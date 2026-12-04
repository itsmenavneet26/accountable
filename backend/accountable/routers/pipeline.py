from fastapi import APIRouter

from .. import schemas
from ..db import get_engine
from ..services import records

router = APIRouter(prefix="/pipeline", tags=["pipeline"])


@router.get("", response_model=schemas.Board)
def pipeline():
    with get_engine().connect() as conn:
        return records.board(conn)
