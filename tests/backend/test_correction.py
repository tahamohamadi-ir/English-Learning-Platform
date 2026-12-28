import json
import httpx
import pytest
import correction
from test_server import client

sample = dict(
    mode="local",
    model="qwen3.5:4b",
    kind="exercise",
    task="Rewrite: It rose.",
    reference="It increased.",
    answer="It went up.",
)
ok = dict(
    grammar="pass",
    meaning="pass",
    instruction="pass",
    category="none",
    fragment="",
    correction="",
    why="معنی حفظ شده است.",
    tip="زمان فعل را حفظ کن.",
)


def mock_model(monkeypatch, result):
    urls = []

    def send(self, url, **kw):
        urls.append(url)
        assert "consent" not in kw["json"]["messages"][1]["content"]
        msg = {"content": json.dumps(result)}
        body = (
            {"choices": [{"message": msg}]}
            if url.startswith("https")
            else {"message": msg}
        )
        return httpx.Response(200, json=body, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx.Client, "post", send)
    monkeypatch.setattr(correction.keyring, "get_password", lambda *a: "test-only")
    return urls


def check(client, **kwargs):
    return client.request("POST", "/api/correct", json={**sample, **kwargs})


def test_modes(client, monkeypatch):
    urls = mock_model(monkeypatch, ok)
    assert check(client, mode="paid").status_code == 403
    assert check(client, answer=" ").status_code == 422
    assert check(client, model="unknown").status_code == 400
    assert not urls
    assert check(client).json()["verdict"] == "correct"
    assert (
        check(client, mode="paid", model="gpt-4.1-mini", consent=True).json()["verdict"]
        == "correct"
    )
    assert urls == [
        "http://127.0.0.1:18337/api/chat",
        "https://api.openai.com/v1/chat/completions",
    ]


@pytest.mark.parametrize(
    "changes,expected",
    [
        ({"meaning": "unsure"}, "uncertain"),
        ({"meaning": "fail"}, "uncertain"),
        (
            {"meaning": "fail", "fragment": "invented", "correction": "It rose."},
            "wrong",
        ),
        ({"category": "task", "correction": "It rose."}, "uncertain"),
    ],
)
def test_evidence(client, monkeypatch, changes, expected):
    mock_model(monkeypatch, {**ok, **changes})
    r = check(client).json()
    assert r["verdict"] == expected and r["fragment"] == ""


def test_no_paid_fallback(client, monkeypatch):
    urls = mock_model(monkeypatch, {})
    assert check(client).status_code == 503
    assert urls == ["http://127.0.0.1:18337/api/chat"]


def test_rules(client, monkeypatch):
    urls = mock_model(monkeypatch, ok)
    assert (
        check(
            client,
            kind="gap",
            task="Two ___. (box)",
            reference="Two boxes.",
            answer="boxs",
        ).json()["category"]
        == "number"
    )
    assert (
        check(
            client,
            kind="transform",
            reference="Does she study?",
            answer="Does she studies?",
        ).json()["category"]
        == "auxiliary"
    )
    assert not urls
