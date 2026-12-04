from datetime import date, timedelta

from accountable import rules

TODAY = date(2026, 12, 4)


def test_default_probabilities():
    assert [rules.default_probability(s) for s in rules.STAGE_KEYS] == [10, 25, 50, 75, 100, 0]


def test_late_only_for_open_deals_past_their_close_date():
    yesterday = TODAY - timedelta(days=1)
    assert rules.is_late("proposal", yesterday, TODAY)
    assert not rules.is_late("proposal", TODAY, TODAY)
    assert not rules.is_late("proposal", None, TODAY)
    assert not rules.is_late("won", yesterday, TODAY)
    assert not rules.is_late("lost", yesterday, TODAY)


def test_follow_up_states():
    day = lambda n: TODAY + timedelta(days=n)  # noqa: E731
    assert rules.follow_up_state(None, False, TODAY) is None
    assert rules.follow_up_state(day(-1), False, TODAY) == "overdue"
    assert rules.follow_up_state(day(0), False, TODAY) == "today"
    assert rules.follow_up_state(day(14), False, TODAY) == "soon"
    assert rules.follow_up_state(day(15), False, TODAY) == "later"
    assert rules.follow_up_state(day(-1), True, TODAY) == "done"


def test_funnel_is_cumulative_and_never_grows():
    values = {"new": 10, "qualified": 20, "proposal": 30, "negotiation": 40, "won": 50, "lost": 1000}
    funnel = rules.funnel(values)
    assert [s for s, _ in funnel] == ["new", "qualified", "proposal", "negotiation", "won"]
    assert [v for _, v in funnel] == [150, 140, 120, 90, 50]


def test_last_12_months_cover_exactly_a_year():
    months = rules.last_12_months(date(2026, 3, 15))
    assert len(months) == 12
    assert months[0] == date(2025, 4, 1)
    assert months[-1] == date(2026, 3, 1)
    assert len(set(months)) == 12
