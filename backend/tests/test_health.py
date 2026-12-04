def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_clock_uses_fixed_today(client):
    assert client.get("/api/clock").json()["today"] == "2026-12-04"
