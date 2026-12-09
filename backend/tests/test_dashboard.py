from helpers import contact, deal, log


def closed(client, stage, value, close_date):
    d = deal(client, value=value)
    client.patch(f"/api/deals/{d['id']}", json={"stage": stage})
    client.patch(f"/api/deals/{d['id']}", json={"close_date": close_date})
    return d


def test_figures_on_a_known_dataset(client):
    closed(client, "won", 10000, "2026-12-02")
    closed(client, "won", 20000, "2026-06-15")
    closed(client, "won", 40000, "2025-12-31")  # the 12 months before
    closed(client, "won", 99000, "2024-01-01")  # too old to count
    closed(client, "lost", 5000, "2026-06-20")
    deal(client, value=1000)  # new, 10%
    deal(client, value=2000, stage="proposal")  # 50%
    deal(client, value=4000, stage="negotiation", probability=80)
    c = contact(client)
    log(client, "Overdue", contact_id=c["id"], follow_up_date="2026-12-01")
    log(client, "Today", contact_id=c["id"], follow_up_date="2026-12-04")
    log(client, "Soon", contact_id=c["id"], follow_up_date="2026-12-18")
    log(client, "Later", contact_id=c["id"], follow_up_date="2026-12-19")
    log(client, "No follow-up", contact_id=c["id"])

    d = client.get("/api/dashboard").json()
    assert d["revenue_won"] == 30000
    assert d["revenue_won_previous"] == 40000
    assert d["deals_won"] == 2
    assert d["open_pipeline"] == 7000
    assert d["expected_revenue"] == 100 + 1000 + 3200
    assert d["overdue_follow_ups"] == 1

    months = {m["month"]: m for m in d["months"]}
    assert next(iter(months)) == "2026-01" and list(months)[-1] == "2026-12"
    assert months["2026-12"] == {"month": "2026-12", "revenue": 10000, "won": 1, "lost": 0}
    assert months["2026-06"] == {"month": "2026-06", "revenue": 20000, "won": 1, "lost": 1}

    funnel = [(f["stage"], f["value"]) for f in d["funnel"]]
    assert funnel == [
        ("new", 176000),
        ("qualified", 175000),
        ("proposal", 175000),
        ("negotiation", 173000),
        ("won", 169000),
    ]
    assert d["funnel"][1]["share_of_previous"] == 99

    assert [f["description"] for f in d["follow_ups"]] == ["Overdue", "Today", "Soon"]
    assert [f["follow_up_days"] for f in d["follow_ups"]] == [-3, 0, 14]


def test_recent_activity_is_the_ten_newest_entries(client):
    c = contact(client)
    for day in range(1, 13):
        log(client, f"Day {day}", contact_id=c["id"], occurred_at=f"2026-11-{day:02d}T10:00:00")
    d = deal(client)
    client.patch(f"/api/deals/{d['id']}", json={"stage": "qualified"})
    recent = client.get("/api/dashboard").json()["recent_activity"]
    assert len(recent) == 10
    assert recent[0]["description"] == "Moved from New to Qualified"
    assert recent[1]["description"] == "Day 12"


def test_figures_change_straight_away(client):
    c = contact(client)
    d = deal(client, value=8000)
    before = client.get("/api/dashboard").json()
    client.patch(f"/api/deals/{d['id']}", json={"stage": "won"})
    a = log(client, "Chase them", contact_id=c["id"], follow_up_date="2026-12-01")
    after = client.get("/api/dashboard").json()
    assert after["revenue_won"] == before["revenue_won"] + 8000
    assert after["deals_won"] == before["deals_won"] + 1
    assert after["overdue_follow_ups"] == before["overdue_follow_ups"] + 1
    client.patch(f"/api/activities/{a['id']}", json={"follow_up_done": True})
    assert client.get("/api/dashboard").json()["follow_ups"] == []
