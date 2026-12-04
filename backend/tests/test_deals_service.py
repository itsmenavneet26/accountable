from helpers import column, contact, deal


def test_new_deal_takes_its_stage_probability(client):
    assert deal(client, stage="proposal")["probability"] == 50
    assert deal(client)["probability"] == 10


def test_probability_set_by_hand_is_kept_until_the_stage_changes(client):
    d = deal(client, stage="proposal")
    assert client.patch(f"/api/deals/{d['id']}", json={"probability": 65}).json()["probability"] == 65
    assert client.patch(f"/api/deals/{d['id']}", json={"value": 2000}).json()["probability"] == 65
    assert client.patch(f"/api/deals/{d['id']}", json={"stage": "negotiation"}).json()["probability"] == 75


def test_each_stage_change_writes_one_entry(client):
    d = deal(client)
    client.patch(f"/api/deals/{d['id']}", json={"stage": "qualified"})
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "proposal", "index": 0})
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "proposal", "index": 0})  # same stage: no entry
    timeline = client.get(f"/api/deals/{d['id']}").json()["timeline"]
    assert [e["description"] for e in timeline] == ["Moved from Qualified to Proposal", "Moved from New to Qualified"]
    assert all(e["kind"] == "stage_change" for e in timeline)


def test_won_sets_close_date_and_makes_the_contact_a_customer(client):
    c = contact(client)
    d = deal(client, contact_id=c["id"], close_date="2027-02-01")
    won = client.post(f"/api/deals/{d['id']}/move", json={"stage": "won", "index": 0}).json()
    card = next(x for x in won["columns"][4]["deals"] if x["id"] == d["id"])
    assert card["close_date"] == "2026-12-04"
    assert card["probability"] == 100
    assert client.get(f"/api/contacts/{c['id']}").json()["status"] == "customer"


def test_lost_sets_close_date_only(client):
    c = contact(client)
    d = deal(client, contact_id=c["id"], close_date="2027-02-01")
    lost = client.patch(f"/api/deals/{d['id']}", json={"stage": "lost"}).json()
    assert lost["close_date"] == "2026-12-04"
    assert lost["probability"] == 0
    assert client.get(f"/api/contacts/{c['id']}").json()["status"] == "lead"


def test_moving_out_of_won_changes_neither_date_nor_contact(client):
    c = contact(client)
    d = deal(client, contact_id=c["id"])
    client.patch(f"/api/deals/{d['id']}", json={"stage": "won"})
    back = client.patch(f"/api/deals/{d['id']}", json={"stage": "negotiation"}).json()
    assert back["close_date"] == "2026-12-04"
    assert back["probability"] == 75
    assert client.get(f"/api/contacts/{c['id']}").json()["status"] == "customer"


def test_a_deal_with_no_contact_can_be_won(client):
    d = deal(client)
    assert client.patch(f"/api/deals/{d['id']}", json={"stage": "won"}).json()["stage"] == "won"


def test_a_new_deal_goes_to_the_top_of_its_column(client):
    a, b, c = deal(client, "A"), deal(client, "B"), deal(client, "C")
    assert column(client, "new") == [c["id"], b["id"], a["id"]]


def _positions(client, stage):
    board = client.get("/api/pipeline").json()
    return [d["position"] for d in next(c for c in board["columns"] if c["stage"] == stage)["deals"]]


def test_moves_within_a_column(client):
    ids = [deal(client, n)["id"] for n in "DCBA"][::-1]  # column order A B C D
    a, b, c, d = ids
    client.post(f"/api/deals/{c}/move", json={"stage": "new", "index": 0})
    assert column(client, "new") == [c, a, b, d]
    client.post(f"/api/deals/{c}/move", json={"stage": "new", "index": 3})
    assert column(client, "new") == [a, b, d, c]
    client.post(f"/api/deals/{c}/move", json={"stage": "new", "index": 1})
    assert column(client, "new") == [a, c, b, d]
    client.post(f"/api/deals/{a}/move", json={"stage": "new", "index": 99})  # past the end: the bottom
    assert column(client, "new") == [c, b, d, a]
    assert _positions(client, "new") == [0, 1, 2, 3]


def test_moves_to_another_column_at_any_index(client):
    n1, n2 = deal(client, "N1")["id"], deal(client, "N2")["id"]
    q = [deal(client, f"Q{i}", stage="qualified")["id"] for i in range(3)][::-1]
    client.post(f"/api/deals/{n1}/move", json={"stage": "qualified", "index": 1})
    assert column(client, "qualified") == [q[0], n1, q[1], q[2]]
    assert column(client, "new") == [n2]
    assert _positions(client, "qualified") == [0, 1, 2, 3]
    assert _positions(client, "new") == [0]


def test_move_returns_the_new_board(client):
    d = deal(client)
    board = client.post(f"/api/deals/{d['id']}/move", json={"stage": "proposal", "index": 0}).json()
    assert board["columns"][2]["count"] == 1
    assert board["open_total"] == 1000
    assert board["open_expected"] == 500
