from helpers import contact, deal, log


def test_contact_timeline_includes_its_deals_newest_first(client):
    c = contact(client)
    d = deal(client, contact_id=c["id"])
    log(client, "First", contact_id=c["id"], occurred_at="2026-12-01T10:00:00")
    log(client, "Second", deal_id=d["id"], occurred_at="2026-12-02T10:00:00")
    log(client, "Third", contact_id=c["id"], occurred_at="2026-12-03T10:00:00")
    client.patch(f"/api/deals/{d['id']}", json={"stage": "qualified"})
    timeline = client.get(f"/api/contacts/{c['id']}").json()["timeline"]
    assert [e["description"] for e in timeline] == ["Moved from New to Qualified", "Third", "Second", "First"]
    assert timeline[2]["deal_name"] == "Big deal"


def test_deal_timeline_has_only_its_own_entries(client):
    c = contact(client)
    d = deal(client, contact_id=c["id"])
    log(client, "On the contact", contact_id=c["id"])
    log(client, "On the deal", deal_id=d["id"])
    assert [e["description"] for e in client.get(f"/api/deals/{d['id']}").json()["timeline"]] == ["On the deal"]


def test_history_stays_with_the_contact_it_happened_with(client):
    first, second = contact(client, "First"), contact(client, "Second")
    d = deal(client, contact_id=first["id"])
    log(client, "With the first", deal_id=d["id"])
    client.patch(f"/api/deals/{d['id']}", json={"contact_id": second["id"]})
    log(client, "With the second", deal_id=d["id"])
    assert [e["description"] for e in client.get(f"/api/contacts/{first['id']}").json()["timeline"]] == [
        "With the first"
    ]
    assert [e["description"] for e in client.get(f"/api/contacts/{second['id']}").json()["timeline"]] == [
        "With the second"
    ]
