"""Today's date and the time now. ACCOUNTABLE_TODAY (YYYY-MM-DD) fixes the date for tests."""

import os
from datetime import date, datetime


def today() -> date:
    fixed = os.environ.get("ACCOUNTABLE_TODAY")
    return date.fromisoformat(fixed) if fixed else date.today()


def now() -> datetime:
    """The local time now, on today's date (which may be fixed), to the second."""
    return datetime.combine(today(), datetime.now().time()).replace(microsecond=0)
