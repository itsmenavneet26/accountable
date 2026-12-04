"""The business rules that need no database: stages, late, follow-ups, funnel, months."""

from datetime import date

STAGES = [
    ("new", "New", 10),
    ("qualified", "Qualified", 25),
    ("proposal", "Proposal", 50),
    ("negotiation", "Negotiation", 75),
    ("won", "Won", 100),
    ("lost", "Lost", 0),
]
STAGE_KEYS = [key for key, _, _ in STAGES]
STAGE_NAMES = {key: name for key, name, _ in STAGES}
OPEN_STAGES = ["new", "qualified", "proposal", "negotiation"]
CLOSED_STAGES = ["won", "lost"]
STATUSES = ["lead", "qualified", "customer"]
ACTIVITY_KINDS = ["note", "call", "email"]
FOLLOW_UP_DAYS = 14


def default_probability(stage: str) -> int:
    return next(p for key, _, p in STAGES if key == stage)


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    return stage in OPEN_STAGES and close_date is not None and close_date < today


def follow_up_state(follow_up_date: date | None, done: bool, today: date) -> str | None:
    """overdue, today, soon (next 14 days), later or done; None when there's no follow-up."""
    if follow_up_date is None:
        return None
    if done:
        return "done"
    days = (follow_up_date - today).days
    if days < 0:
        return "overdue"
    if days == 0:
        return "today"
    return "soon" if days <= FOLLOW_UP_DAYS else "later"


def funnel(values_by_stage: dict[str, int]) -> list[tuple[str, int]]:
    """Value that reached each stage from New to Won: deals at that stage now or later, Lost left out."""
    reached = []
    for i, stage in enumerate(STAGE_KEYS[:5]):
        reached.append((stage, sum(values_by_stage.get(s, 0) for s in STAGE_KEYS[i:5])))
    return reached


def last_12_months(today: date) -> list[date]:
    """The first day of each of the last 12 months, oldest first, ending with this month."""
    months = []
    year, month = today.year, today.month
    for _ in range(12):
        months.append(date(year, month, 1))
        year, month = (year, month - 1) if month > 1 else (year - 1, 12)
    return months[::-1]


def month_start(d: date) -> date:
    return d.replace(day=1)


def add_months(d: date, n: int) -> date:
    total = d.year * 12 + d.month - 1 + n
    return date(total // 12, total % 12 + 1, 1)
