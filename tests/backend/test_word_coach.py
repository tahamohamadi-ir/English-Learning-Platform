import json
import httpx
import word_coach
from test_server import client
import pytest

card = dict(
    fa="در نظر گرفتن",
    pos="verb phrase",
    level="B2",
    topic="expressions",
    phrase="take into account the cost",
    family="account",
    syn="consider",
    ant="",
    examples=[
        "We should take into account the cost.",
        "Please take into account all relevant factors.",
    ],
)


def test_word_services(client, monkeypatch):
    calls = []

    def answer(self, url, **kw):
        calls.append((url, kw["json"]))
        msg = dict(content=json.dumps(card))
        return httpx.Response(
            200,
            json=dict(message=msg, choices=[dict(message=msg)]),
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(httpx.Client, "post", answer)
    monkeypatch.setattr(word_coach.keyring, "get_password", lambda *a: "sample")

    def send(**kw):
        return client.request(
            "POST",
            "/api/word-card",
            json={**dict(word="take into account", model="qwen3.5:4b"), **kw},
        )

    assert send(mode="paid").status_code == 403
    assert send(model="invalid").status_code == 400
    assert send(word="۱۲").status_code == 422
    assert not calls
    assert send().json()["family"] == ""
    assert calls[0][0].startswith("http://127.0.0.1:")
    assert (
        send(mode="paid", model="gpt-4.1-mini", consent=True).json()["fa"] == card["fa"]
    )
    assert calls[1][0].startswith("https://api.openai.com/")
    assert json.loads(calls[1][1]["messages"][1]["content"]) == {
        "term": "take into account"
    }
    assert len(calls) == 2


@pytest.mark.parametrize(
    "bad",
    [
        dict(fa="English"),
        dict(level="C5"),
        dict(examples=card["examples"][:1] * 2),
        dict(examples=["This does not use it.", card["examples"][1]]),
    ],
)
def test_bad_proposals(bad):
    with pytest.raises(ValueError):
        word_coach.validate_card("take into account", json.dumps({**card, **bad}))


def test_books(client):
    for title in ("Cambridge", "Reading", "Writing", "Speaking"):
        r = client.get("/api/vocab-book/" + title, headers={"Range": "bytes=0-4"})
        assert r.status_code == 206 and r.content == b"%PDF-"
    assert client.get("/api/vocab-book/other").status_code == 404
