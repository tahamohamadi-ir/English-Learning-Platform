from datetime import datetime
from fastapi.testclient import TestClient
import server


def test_relearning_intervals():
    client = TestClient(server.app, base_url=server.origin)
    card = {}
    for rating, expected in [(1, 60), (3, 600), (3, None), (1, 600)]:
        result = client.post(f"/api/review/{rating}", json=card)
        assert result.status_code == 200
        card = result.json()
        seconds = (
            datetime.fromisoformat(card["due"])
            - datetime.fromisoformat(card["last_review"])
        ).total_seconds()
        if expected:
            assert seconds == expected
        else:
            assert seconds >= 86400
