from fastapi import APIRouter

from .. import schemas
from ..db import get_engine
from ..services.dashboard import dashboard as figures

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=schemas.Dashboard)
def dashboard():
    with get_engine().connect() as conn:
        return figures(conn)
