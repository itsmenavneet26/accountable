"""Request and response models, with the validation rules."""

from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

Text = Annotated[str, StringConstraints(strip_whitespace=True)]
Required = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
Kind = Literal["note", "call", "email"]


def _email(value: str) -> str:
    if value and ("@" not in value or "." not in value.split("@")[-1] or " " in value):
        raise ValueError("Enter an email address like name@company.com")
    return value


Email = Annotated[Text, AfterValidator(_email)]
MAX_VALUE = 1_000_000_000_000  # a trillion; keeps cents well inside SQLite's 64-bit integers
Money = Annotated[float, Field(ge=0, le=MAX_VALUE, allow_inf_nan=False)]
Percent = Annotated[int, Field(ge=0, le=100)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


# Requests


class OrganizationIn(Strict):
    name: Required
    website: Text = ""
    industry: Text = ""
    notes: Text = ""


class OrganizationPatch(Strict):
    name: Required | None = None
    website: Text | None = None
    industry: Text | None = None
    notes: Text | None = None


class ContactIn(Strict):
    first_name: Text = ""
    last_name: Required
    email: Email = ""
    phone: Text = ""
    job_title: Text = ""
    organization_id: int | None = None
    status: Status = "lead"


class ContactPatch(Strict):
    first_name: Text | None = None
    last_name: Required | None = None
    email: Email | None = None
    phone: Text | None = None
    job_title: Text | None = None
    organization_id: int | None = None
    status: Status | None = None


class DealIn(Strict):
    name: Required
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage = "new"
    value: Money
    probability: Percent | None = None
    close_date: date | None = None


class DealPatch(Strict):
    name: Required | None = None
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage | None = None
    value: Money | None = None
    probability: Percent | None = None
    close_date: date | None = None


class MoveIn(Strict):
    stage: Stage
    index: Annotated[int, Field(ge=0)]


class ActivityIn(Strict):
    kind: Kind
    contact_id: int | None = None
    deal_id: int | None = None
    description: Required
    occurred_at: datetime | None = None
    follow_up_date: date | None = None


class ActivityPatch(Strict):
    kind: Kind | None = None
    description: Required | None = None
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    follow_up_done: bool | None = None


# Responses


class Organization(BaseModel):
    id: int
    name: str
    website: str
    industry: str
    notes: str
    contact_count: int
    open_deal_count: int
    open_value: float


class Contact(BaseModel):
    id: int
    first_name: str
    last_name: str
    name: str
    email: str
    phone: str
    job_title: str
    organization_id: int | None
    organization_name: str | None
    status: Status


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    value: float
    probability: int
    expected: float
    close_date: date | None
    late: bool
    position: int


class Entry(BaseModel):
    id: int
    kind: Literal["note", "call", "email", "stage_change"]
    description: str
    occurred_at: datetime
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    from_stage: Stage | None
    to_stage: Stage | None
    follow_up_date: date | None
    follow_up_done: bool
    follow_up_state: Literal["overdue", "today", "soon", "later", "done"] | None
    follow_up_days: int | None


class OrganizationDetail(Organization):
    contacts: list[Contact]
    deals: list[Deal]


class ContactDetail(Contact):
    deals: list[Deal]
    timeline: list[Entry]


class DealDetail(Deal):
    timeline: list[Entry]


class OrganizationImpact(BaseModel):
    contacts: int
    deals: int


class ContactImpact(BaseModel):
    activities: int
    deals: int


class DealImpact(BaseModel):
    activities: int
    stage_changes: int


class Column(BaseModel):
    stage: Stage
    name: str
    count: int
    total: float
    expected: float
    deals: list[Deal]


class Board(BaseModel):
    columns: list[Column]
    open_total: float
    open_expected: float


class Month(BaseModel):
    month: str
    revenue: float
    won: int
    lost: int


class FunnelStep(BaseModel):
    stage: Stage
    value: float
    share_of_previous: int | None


class Dashboard(BaseModel):
    today: date
    revenue_won: float
    revenue_won_previous: float
    open_pipeline: float
    expected_revenue: float
    deals_won: int
    overdue_follow_ups: int
    months: list[Month]
    funnel: list[FunnelStep]
    recent_activity: list[Entry]
    follow_ups: list[Entry]


class Clock(BaseModel):
    today: date
    now: datetime
