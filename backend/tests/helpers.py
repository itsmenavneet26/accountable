"""Small builders for tests that need a few known records."""


def org(client, name="Acme Ltd", **extra):
    return client.post("/api/organizations", json={"name": name, **extra}).json()


def contact(client, last="Smith", **extra):
    return client.post("/api/contacts", json={"first_name": "Jo", "last_name": last, **extra}).json()


def deal(client, name="Big deal", value=1000, **extra):
    return client.post("/api/deals", json={"name": name, "value": value, **extra}).json()


def log(client, description="Called them", kind="call", **target):
    return client.post("/api/activities", json={"kind": kind, "description": description, **target}).json()


def column(client, stage):
    board = client.get("/api/pipeline").json()
    return [d["id"] for d in next(c for c in board["columns"] if c["stage"] == stage)["deals"]]
