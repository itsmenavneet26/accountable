import statistics
import time

import pytest

PATHS = [
    "/api/organizations",
    "/api/contacts",
    "/api/deals",
    "/api/pipeline",
    "/api/dashboard",
    "/api/organizations/1",
    "/api/contacts/1",
    "/api/deals/1",
]


@pytest.mark.parametrize("path", PATHS)
def test_answers_in_under_200_ms_on_the_sample_data(sample_client, path):
    sample_client.get(path)  # warm up
    timings = []
    for _ in range(3):
        start = time.perf_counter()
        assert sample_client.get(path).status_code == 200
        timings.append(time.perf_counter() - start)
    assert statistics.median(timings) < 0.2


def test_a_move_answers_in_under_200_ms(sample_client):
    start = time.perf_counter()
    assert sample_client.post("/api/deals/20/move", json={"stage": "proposal", "index": 1}).status_code == 200
    assert time.perf_counter() - start < 0.2
