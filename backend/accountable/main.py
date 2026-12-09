"""The FastAPI app."""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse

from . import clock, schemas
from .db import get_engine, init_db, set_changed
from .routers import activities, contacts, dashboard, deals, organizations, pipeline

FIELD_NAMES = {
    "name": "Name",
    "last_name": "Last name",
    "first_name": "First name",
    "email": "Email",
    "value": "Value",
    "probability": "Probability",
    "stage": "Stage",
    "status": "Status",
    "kind": "Type",
    "description": "Description",
    "close_date": "Close date",
    "follow_up_date": "Follow-up date",
    "occurred_at": "Date",
    "index": "Position",
}


def _message(error: dict) -> str:
    field = next((str(p) for p in reversed(error["loc"]) if isinstance(p, str) and p != "body"), "")
    label = FIELD_NAMES.get(field, field.replace("_", " ").capitalize() or "The request")
    kind = error["type"]
    if kind in ("missing", "string_too_short"):
        return f"{label} is required."
    if kind == "greater_than_equal" and field == "value":
        return "Value must be zero or more."
    if field == "value" and kind in ("less_than_equal", "finite_number"):
        return "Value must be less than 1,000,000,000,000."
    if field == "probability":
        return "Probability must be a whole number from 0 to 100."
    if kind == "literal_error":
        return f"{label} must be one of: {error['ctx']['expected']}."
    if kind == "value_error":
        return f"{label}: {error['msg'].removeprefix('Value error, ')}."
    if kind == "extra_forbidden":
        return f"{label} can't be set here."
    return f"{label}: {error['msg']}."


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Accountable", lifespan=lifespan)
# The API only ever runs on this computer. Checking the Host header stops a web page from reaching it
# through DNS rebinding. "testserver" is the host FastAPI's TestClient uses in the backend tests.
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost", "testserver"])


@app.exception_handler(RequestValidationError)
async def plain_validation_errors(_request: Request, exc: RequestValidationError):
    return JSONResponse({"detail": " ".join(_message(e) for e in exc.errors())}, status_code=422)


@app.middleware("http")
async def mark_changed(request: Request, call_next):
    """Any successful write means the data is no longer the plain sample data (R5)."""
    response = await call_next(request)
    if request.method in ("POST", "PATCH", "DELETE") and response.status_code < 400:
        with get_engine().begin() as conn:
            set_changed(conn, True)
    return response


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/clock", response_model=schemas.Clock)
def clock_now():
    return {"today": clock.today(), "now": clock.now()}


for module in (organizations, contacts, deals, activities, pipeline, dashboard):
    app.include_router(module.router, prefix="/api")
