import io
import itertools
from datetime import date

import pytest
import sqlalchemy as sa

from accountable import rules, seed
from accountable.db import activities, contacts, deals, organizations

TODAY = date(2026, 12, 4)


def counts(engine):
    with engine.connect() as conn:
        return {
            t.name: conn.execute(sa.select(sa.func.count()).select_from(t)).scalar_one()
            for t in (organizations, contacts, deals)
        } | {
            "activities": conn.execute(
                sa.select(sa.func.count()).select_from(activities).where(activities.c.kind != "stage_change")
            ).scalar_one()
        }


def test_a_new_database_fills_itself(sample_client):
    assert len(sample_client.get("/api/organizations").json()) == 12


def test_sample_data_shape():
    data = seed.sample_data(TODAY)
    assert len(data["organizations"]) == 12
    assert len(data["contacts"]) == 40
    assert 30 <= len(data["deals"]) <= 36
    user_activities = [a for a in data["activities"] if a["kind"] != "stage_change"]
    assert len(user_activities) == 80
    assert {d["stage"] for d in data["deals"]} == set(rules.STAGE_KEYS)
    assert {c["status"] for c in data["contacts"]} == set(rules.STATUSES)
    assert len({o["industry"] for o in data["organizations"]}) >= 6
    assert all(5000 <= d["value_cents"] / 100 <= 150000 for d in data["deals"])
    assert 3 <= sum(rules.is_late(d["stage"], d["close_date"], TODAY) for d in data["deals"]) <= 4
    states = [rules.follow_up_state(a["follow_up_date"], a["follow_up_done"], TODAY) for a in user_activities]
    assert states.count("overdue") >= 2 and states.count("soon") >= 3 and states.count("done") >= 2


def test_won_deals_in_each_of_the_last_12_months():
    data = seed.sample_data(TODAY)
    months = {rules.month_start(d["close_date"]) for d in data["deals"] if d["stage"] == "won"}
    assert set(rules.last_12_months(TODAY)) <= months


def test_stage_history_matches_each_deal():
    data = seed.sample_data(TODAY)
    for d in data["deals"]:
        moves = sorted(
            (a for a in data["activities"] if a["deal_id"] == d["id"] and a["kind"] == "stage_change"),
            key=lambda a: a["occurred_at"],
        )
        if d["stage"] == "new":
            assert moves == []
        else:
            assert moves[0]["from_stage"] == "new"
            assert moves[-1]["to_stage"] == d["stage"]
            assert all(a["to_stage"] == b["from_stage"] for a, b in itertools.pairwise(moves))


def test_won_deals_main_contacts_are_customers():
    data = seed.sample_data(TODAY)
    status = {c["id"]: c["status"] for c in data["contacts"]}
    assert all(status[d["contact_id"]] == "customer" for d in data["deals"] if d["stage"] == "won")


def test_the_same_data_every_time():
    assert seed.sample_data(TODAY) == seed.sample_data(TODAY)


def test_dates_are_relative_to_today():
    later = date(2027, 3, 4)
    a, b = seed.sample_data(TODAY), seed.sample_data(later)
    assert [d["name"] for d in a["deals"]] == [d["name"] for d in b["deals"]]
    assert max(x["close_date"] for x in b["deals"]) > max(x["close_date"] for x in a["deals"])


def run(monkeypatch, capsys, args, answer=None):
    monkeypatch.setattr("sys.stdin", io.StringIO(answer if answer is not None else ""))
    code = seed.main(args)
    return code, capsys.readouterr().out


@pytest.fixture
def changed(engine, client):
    seed.load(engine, sample=True)
    client.post("/api/organizations", json={"name": "My real customer"})
    return engine


def test_seed_doesnt_ask_when_nothing_changed(engine, monkeypatch, capsys):
    seed.load(engine, sample=True)
    code, out = run(monkeypatch, capsys, [])
    assert code == 0 and "Type yes" not in out
    assert counts(engine)["organizations"] == 12


def test_seed_asks_after_a_change_and_waits_for_yes(changed, monkeypatch, capsys):
    code, out = run(monkeypatch, capsys, [], "no\n")
    assert code == 1 and "This replaces your data with the sample data. Type yes to continue." in out
    assert counts(changed)["organizations"] == 13
    code, out = run(monkeypatch, capsys, [], "yes\n")
    assert code == 0 and counts(changed)["organizations"] == 12


def test_seed_stops_when_there_is_nothing_to_answer_with(changed, monkeypatch, capsys):
    code, out = run(monkeypatch, capsys, [])
    assert code == 1 and "npm run seed -- --yes" in out
    assert counts(changed)["organizations"] == 13


def test_yes_skips_the_question(changed, monkeypatch, capsys):
    code, out = run(monkeypatch, capsys, ["--yes"])
    assert code == 0 and "Type yes" not in out
    assert counts(changed)["organizations"] == 12


def test_empty_leaves_no_records(changed, monkeypatch, capsys):
    code, out = run(monkeypatch, capsys, ["--empty"], "yes\n")
    assert code == 0 and "deletes all your data" in out
    assert counts(changed) == {"organizations": 0, "contacts": 0, "deals": 0, "activities": 0}


def test_after_seeding_the_data_counts_as_unchanged(changed, monkeypatch, capsys):
    run(monkeypatch, capsys, ["--yes"])
    code, out = run(monkeypatch, capsys, [])
    assert code == 0 and "Type yes" not in out
