"""Edge cases found in the review of the first build."""

import threading

from fastapi.testclient import TestClient
from helpers import contact, deal, org

HUGE_ID = 99999999999999999999


def test_a_null_patch_leaves_required_fields_alone(client):
    c = contact(client, last="Smith")
    for field in ("last_name", "first_name", "email", "status"):
        response = client.patch(f"/api/contacts/{c['id']}", json={field: None})
        assert response.status_code == 200, field
    assert client.get(f"/api/contacts/{c['id']}").json()["last_name"] == "Smith"
    o = org(client, "Acme Ltd")
    response = client.patch(f"/api/organizations/{o['id']}", json={"name": None, "notes": None})
    assert response.status_code == 200 and response.json()["name"] == "Acme Ltd"


def test_a_null_organization_still_unlinks_a_contact(client):
    o = org(client)
    c = contact(client, organization_id=o["id"])
    assert client.patch(f"/api/contacts/{c['id']}", json={"organization_id": None}).json()["organization_id"] is None


def test_values_too_big_to_store_are_refused(client):
    for value in (1e20, "Infinity", "NaN"):
        response = client.post("/api/deals", json={"name": "x", "value": value})
        assert response.status_code == 422, value
        assert "Value must be less than" in response.json()["detail"], value
    d = deal(client)
    assert client.patch(f"/api/deals/{d['id']}", json={"value": 1e20}).status_code == 422


def test_ids_too_big_to_store_are_not_found(client):
    for kind in ("organizations", "contacts", "deals"):
        assert client.get(f"/api/{kind}/{HUGE_ID}").status_code == 404
    assert client.patch(f"/api/activities/{HUGE_ID}", json={"description": "x"}).status_code == 404
    response = client.post("/api/contacts", json={"last_name": "x", "organization_id": HUGE_ID})
    assert response.status_code == 422 and "doesn't exist any more" in response.json()["detail"]


def test_a_close_date_typed_with_won_is_kept_on_edit(client):
    d = deal(client)
    updated = client.patch(f"/api/deals/{d['id']}", json={"stage": "won", "close_date": "2026-11-20"}).json()
    assert updated["stage"] == "won" and updated["close_date"] == "2026-11-20"


def test_moving_to_won_without_a_date_still_uses_today(client):
    d = deal(client)
    assert client.patch(f"/api/deals/{d['id']}", json={"stage": "won"}).json()["close_date"] == "2026-12-04"


def test_requests_for_other_hosts_are_refused(client):
    from accountable.main import app

    with TestClient(app, base_url="http://evil.example") as other:
        assert other.get("/api/health").status_code == 400
    assert client.get("/api/health").status_code == 200


def test_seed_gives_up_on_a_pipe_nobody_writes_to(monkeypatch, capsys):
    from accountable import seed

    class SilentPipe:
        def isatty(self):
            return False

        def readline(self):
            threading.Event().wait(5)
            return "yes\n"

    monkeypatch.setattr("sys.stdin", SilentPipe())
    monkeypatch.setattr(seed, "PIPE_WAIT_SECONDS", 0.1)
    assert seed.confirm("Type yes to continue.") is False
