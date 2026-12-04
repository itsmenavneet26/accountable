import pytest
from fastapi.testclient import TestClient
from helpers import contact, deal, log, org


def test_organizations_crud_and_counts(client):
    o = org(client, "Acme Ltd", industry="Retail", website="acme.com")
    assert o["name"] == "Acme Ltd" and o["contacts"] == [] and o["deals"] == []
    contact(client, organization_id=o["id"])
    deal(client, value=5000, organization_id=o["id"])
    deal(client, value=7000, organization_id=o["id"], stage="won")
    row = client.get("/api/organizations").json()[0]
    assert (row["contact_count"], row["open_deal_count"], row["open_value"]) == (1, 1, 5000)
    assert client.patch(f"/api/organizations/{o['id']}", json={"name": "Acme Group"}).json()["name"] == "Acme Group"
    detail = client.get(f"/api/organizations/{o['id']}").json()
    assert len(detail["contacts"]) == 1 and len(detail["deals"]) == 2


def test_contacts_crud(client):
    o = org(client)
    c = client.post("/api/contacts", json={"first_name": "Dana", "last_name": "Whitfield", "email": "dana@acme.com",
                                           "organization_id": o["id"]}).json()
    assert c["name"] == "Dana Whitfield" and c["status"] == "lead" and c["organization_name"] == "Acme Ltd"
    updated = client.patch(f"/api/contacts/{c['id']}", json={"status": "qualified", "organization_id": None}).json()
    assert updated["status"] == "qualified" and updated["organization_id"] is None
    assert [x["id"] for x in client.get("/api/contacts").json()] == [c["id"]]
    assert client.delete(f"/api/contacts/{c['id']}").status_code == 204
    assert client.get("/api/contacts").json() == []


def test_deals_crud(client):
    o, c = org(client), contact(client)
    d = deal(client, "Pilot", 12500, organization_id=o["id"], contact_id=c["id"], close_date="2026-12-01")
    assert (d["organization_name"], d["contact_name"], d["value"], d["late"]) == ("Acme Ltd", "Jo Smith", 12500, True)
    assert d["expected"] == 1250
    updated = client.patch(f"/api/deals/{d['id']}", json={"name": "Pilot 2", "close_date": None}).json()
    assert updated["name"] == "Pilot 2" and updated["late"] is False
    assert len(client.get("/api/deals").json()) == 1


def test_activities_crud(client):
    c = contact(client)
    a = log(client, "Intro call", contact_id=c["id"])
    assert a["kind"] == "call" and a["occurred_at"].startswith("2026-12-04")
    edited = client.patch(f"/api/activities/{a['id']}", json={"description": "Intro call, went well",
                                                              "follow_up_date": "2026-12-01"}).json()
    assert edited["follow_up_state"] == "overdue" and edited["follow_up_days"] == -3
    done = client.patch(f"/api/activities/{a['id']}", json={"follow_up_done": True}).json()
    assert done["follow_up_state"] == "done"
    assert client.delete(f"/api/activities/{a['id']}").status_code == 204
    assert client.get(f"/api/contacts/{c['id']}").json()["timeline"] == []


@pytest.mark.parametrize("path,body,message", [
    ("/api/organizations", {"name": "  "}, "Name is required."),
    ("/api/contacts", {"first_name": "Jo"}, "Last name is required."),
    ("/api/contacts", {"last_name": "Smith", "email": "not-an-email"}, "Email: Enter an email address"),
    ("/api/contacts", {"last_name": "Smith", "status": "vip"}, "Status must be one of"),
    ("/api/deals", {"name": "X", "value": -1}, "Value must be zero or more."),
    ("/api/deals", {"name": "X", "value": 1, "probability": 101}, "Probability must be a whole number"),
    ("/api/deals", {"name": "X", "value": 1, "stage": "maybe"}, "Stage must be one of"),
    ("/api/deals", {"value": 1}, "Name is required."),
    ("/api/activities", {"kind": "call", "description": ""}, "Description is required."),
])
def test_invalid_values_return_422_with_plain_messages(client, path, body, message):
    response = client.post(path, json=body)
    assert response.status_code == 422
    assert message in response.json()["detail"]


def test_links_to_missing_records_are_refused(client):
    assert client.post("/api/contacts", json={"last_name": "X", "organization_id": 99}).status_code == 422
    assert client.post("/api/deals", json={"name": "X", "value": 1, "contact_id": 99}).status_code == 422
    assert client.post("/api/activities", json={"kind": "note", "description": "x", "deal_id": 99}).status_code == 422
    both = client.post("/api/activities", json={"kind": "note", "description": "x"})
    assert both.status_code == 422 and "contact or on a deal" in both.json()["detail"]


@pytest.mark.parametrize("path", ["/api/organizations/99", "/api/contacts/99", "/api/deals/99"])
def test_unknown_ids_return_404(client, path):
    assert client.get(path).status_code == 404
    assert client.patch(path, json={}).status_code == 404
    assert client.delete(path).status_code == 404
    assert client.get(f"{path}/delete-impact").status_code == 404


def test_unknown_activity_returns_404(client):
    assert client.patch("/api/activities/99", json={}).status_code == 404
    assert client.delete("/api/activities/99").status_code == 404


def test_stage_change_entries_cant_be_edited_or_deleted(client):
    d = deal(client)
    client.patch(f"/api/deals/{d['id']}", json={"stage": "qualified"})
    entry = client.get(f"/api/deals/{d['id']}").json()["timeline"][0]
    assert client.patch(f"/api/activities/{entry['id']}", json={"description": "x"}).status_code == 409
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 409


def test_writes_mark_the_data_as_changed(client, engine):
    from accountable.db import has_changed
    client.get("/api/organizations")
    with engine.connect() as conn:
        assert not has_changed(conn)
    org(client)
    with engine.connect() as conn:
        assert has_changed(conn)


def test_changes_survive_a_restart(client):
    """A new app and engine on the same file is what a restart does (criterion 2)."""
    o = org(client, "Kept Ltd")
    c = contact(client, "Kept", organization_id=o["id"])
    d = deal(client, "Kept deal", 4200, contact_id=c["id"])
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "proposal", "index": 0})
    log(client, "Kept call", deal_id=d["id"])

    from accountable import db
    db._engine_for.cache_clear()
    from accountable.main import app
    with TestClient(app) as fresh:
        assert fresh.get(f"/api/organizations/{o['id']}").json()["name"] == "Kept Ltd"
        kept = fresh.get(f"/api/deals/{d['id']}").json()
        assert kept["stage"] == "proposal" and kept["value"] == 4200
        assert [e["description"] for e in kept["timeline"]] == ["Kept call", "Moved from New to Proposal"]
