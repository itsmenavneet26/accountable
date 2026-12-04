from helpers import contact, deal, log, org


def test_deleting_an_organization_keeps_its_contacts_and_deals(client):
    o = org(client)
    c = contact(client, organization_id=o["id"])
    d = deal(client, organization_id=o["id"])
    assert client.get(f"/api/organizations/{o['id']}/delete-impact").json() == {"contacts": 1, "deals": 1}
    assert client.delete(f"/api/organizations/{o['id']}").status_code == 204
    assert client.get(f"/api/contacts/{c['id']}").json()["organization_id"] is None
    assert client.get(f"/api/deals/{d['id']}").json()["organization_id"] is None
    assert client.get(f"/api/organizations/{o['id']}").status_code == 404


def test_deleting_a_contact_deletes_only_its_own_activities(client):
    c = contact(client)
    d = deal(client, contact_id=c["id"])
    log(client, "On the contact", contact_id=c["id"])
    log(client, "On the contact too", contact_id=c["id"])
    on_deal = log(client, "On the deal", deal_id=d["id"])
    assert on_deal["contact_id"] == c["id"]
    assert client.get(f"/api/contacts/{c['id']}/delete-impact").json() == {"activities": 2, "deals": 1}

    client.delete(f"/api/contacts/{c['id']}")
    kept = client.get(f"/api/deals/{d['id']}").json()
    assert kept["contact_id"] is None
    assert [e["description"] for e in kept["timeline"]] == ["On the deal"]
    assert kept["timeline"][0]["contact_id"] is None


def test_deleting_a_deal_deletes_its_activities_and_stage_history(client):
    c = contact(client)
    d = deal(client, contact_id=c["id"])
    log(client, "On the deal", deal_id=d["id"])
    client.patch(f"/api/deals/{d['id']}", json={"stage": "qualified"})
    assert client.get(f"/api/deals/{d['id']}/delete-impact").json() == {"activities": 1, "stage_changes": 1}

    client.delete(f"/api/deals/{d['id']}")
    assert client.get(f"/api/deals/{d['id']}").status_code == 404
    assert client.get(f"/api/contacts/{c['id']}").json()["timeline"] == []


def test_deleting_a_deal_closes_the_gap_in_its_column(client):
    a, b, c = deal(client, "A"), deal(client, "B"), deal(client, "C")
    client.delete(f"/api/deals/{b['id']}")
    board = client.get("/api/pipeline").json()
    assert [d["position"] for d in board["columns"][0]["deals"]] == [0, 1]
