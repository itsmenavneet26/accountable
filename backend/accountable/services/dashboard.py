"""Every dashboard figure (R50 to R55), worked out from the database each time."""

from datetime import timedelta

import sqlalchemy as sa

from .. import clock, rules
from ..db import activities, deals
from .timeline import entries_query, entry


def dashboard(conn: sa.Connection) -> dict:
    today = clock.today()
    months = rules.last_12_months(today)
    start = months[0]
    end = rules.add_months(months[-1], 1)
    previous_start = rules.add_months(start, -12)

    rows = conn.execute(sa.select(deals.c.stage, deals.c.value_cents, deals.c.probability, deals.c.close_date)).all()

    series = {m: {"revenue": 0, "won": 0, "lost": 0} for m in months}
    revenue_previous = 0
    for r in rows:
        if r.stage not in rules.CLOSED_STAGES or r.close_date is None:
            continue
        if start <= r.close_date < end:
            bucket = series[rules.month_start(r.close_date)]
            bucket[r.stage] += 1
            if r.stage == "won":
                bucket["revenue"] += r.value_cents
        elif r.stage == "won" and previous_start <= r.close_date < start:
            revenue_previous += r.value_cents

    open_rows = [r for r in rows if r.stage in rules.OPEN_STAGES]
    values_by_stage: dict[str, int] = {}
    for r in rows:
        values_by_stage[r.stage] = values_by_stage.get(r.stage, 0) + r.value_cents

    revenue = sum(b["revenue"] for b in series.values())
    overdue = conn.execute(
        sa.select(sa.func.count())
        .select_from(activities)
        .where(activities.c.follow_up_date < today, activities.c.follow_up_done.is_(False))
    ).scalar_one()

    recent = [entry(r, today) for r in conn.execute(entries_query().limit(10))]
    follow_ups = [
        entry(r, today)
        for r in conn.execute(
            entries_query()
            .where(
                activities.c.follow_up_date.is_not(None),
                activities.c.follow_up_done.is_(False),
                activities.c.follow_up_date <= today + timedelta(days=rules.FOLLOW_UP_DAYS),
            )
            .order_by(None)
            .order_by(activities.c.follow_up_date, activities.c.id)
        )
    ]

    funnel = []
    previous = None
    for stage, value in rules.funnel(values_by_stage):
        share = round(value / previous * 100) if previous else None
        funnel.append({"stage": stage, "value": value / 100, "share_of_previous": share})
        previous = value

    return {
        "today": today,
        "revenue_won": revenue / 100,
        "revenue_won_previous": revenue_previous / 100,
        "open_pipeline": sum(r.value_cents for r in open_rows) / 100,
        "expected_revenue": round(sum(r.value_cents * r.probability / 100 for r in open_rows)) / 100,
        "deals_won": sum(b["won"] for b in series.values()),
        "overdue_follow_ups": overdue,
        "months": [
            {"month": m.isoformat()[:7], "revenue": b["revenue"] / 100, "won": b["won"], "lost": b["lost"]}
            for m, b in series.items()
        ],
        "funnel": funnel,
        "recent_activity": recent,
        "follow_ups": follow_ups,
    }
