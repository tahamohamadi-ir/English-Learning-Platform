import pytest
import drill
from test_server import client
from fastapi import HTTPException

request = dict(
    mode="local",
    model="qwen3.5:4b",
    category="agreement",
    topic="Verbs",
    example="She run",
    correction="She runs",
    style="gap",
    theme="Travel",
    level=0,
    avoid=[],
)
item = dict(
    context="",
    question="My uncle ___ by bus every day.",
    answer="travels",
    wrong1="travel",
    wrong2="travelling",
    why="Choose a singular verb.",
)


def test_permission(client):
    assert (
        client.post("/api/drill", json={**request, "mode": "paid"}).status_code == 403
    )
    assert (
        client.post("/api/drill", json={**request, "model": "bad"}).status_code == 400
    )
    assert client.post("/api/drill", json={**request, "level": 6}).status_code == 422


@pytest.mark.parametrize("mode", ["local", "paid"])
def test_verify(client, monkeypatch, mode):
    calls = []

    def mock(a, out, msg, *args):
        calls.append(a.mode)
        if out == drill.Item:
            return out(**item)
        assert "Choose a singular verb" not in msg[1]["content"]
        return out(
            answer="B",
            relevant=True,
            explanation_fa="فاعل مفرد است و فعل باید مفرد باشد.",
        )

    monkeypatch.setattr(drill, "structured", mock)
    monkeypatch.setattr("secrets.randbelow", lambda n: 1)
    response = client.post(
        "/api/drill", json={**request, "mode": mode, "consent": mode == "paid"}
    )
    assert response.status_code == 200
    assert calls == [mode, mode]
    assert response.json()["answer"] == "travels"


def test_reject(client, monkeypatch):
    def mock(a, out, msg, *args):
        if out == drill.Item:
            return out(**item)
        return out(
            answer="invalid", relevant=False, explanation_fa="این سؤال جواب مشخص ندارد."
        )

    monkeypatch.setattr(drill, "structured", mock)
    for extra in [{}, {"avoid": [item["question"]]}, {"category": "articles"}]:
        assert client.post("/api/drill", json={**request, **extra}).status_code == 422


def test_duplicate_time_and_leaked_key(client, monkeypatch):
    def mock(a, out, msg, *args):
        return out(
            context="The doors will open at 8:30 am.\nAnswer: 8:30 am",
            question="When will the doors open?",
            answer="8:30 am",
            wrong1="9 am",
            wrong2="The doors open at 8:30am today.",
            why="The revised time is correct.",
        )

    monkeypatch.setattr(drill, "structured", mock)
    assert (
        client.post(
            "/api/drill",
            json={**request, "category": "listening", "style": "listening"},
        ).status_code
        == 422
    )


def test_content_controls(client, monkeypatch):
    context = "The coach service normally runs from the central library. It will depart at nine o'clock this morning because of road repairs near the old entrance."
    data = {
        **item,
        "context": context,
        "question": "What time will the coach leave?",
        "answer": "9:00 am",
        "wrong1": "8:00 am",
        "wrong2": "10:00 am",
    }
    review = dict(
        answer="B",
        relevant=True,
        sentence=2,
        explanation_fa="زمان حرکت در جمله دوم اعلام شده است.",
    )

    def mock(a, out, msg, *args):
        return out(**(data if out == drill.Item else review))

    monkeypatch.setattr(drill, "structured", mock)
    monkeypatch.setattr("secrets.randbelow", lambda n: 1)

    def send(**extra):
        return client.post(
            "/api/drill",
            json={**request, "category": "listening", "style": "listening", **extra},
        )

    assert send().json()["why"].endswith(context.split(". ")[1])
    assert send(target=7).status_code == 422
    review["also_possible"] = ["C"]
    assert send().status_code == 422
    review["also_possible"] = []
    review["sentence"] = 3
    assert send().status_code == 422
    review["sentence"] = 2
    data["wrong2"] = "At the station"
    assert send().status_code == 422


def test_local_controlled_generation(client, monkeypatch):
    frames = [dict(question="Which is correct?", focus="Past simple")]
    monkeypatch.setattr(
        drill,
        "structured",
        lambda *a: drill.Plan(frame=0, setting="work", form="editing"),
    )
    assert (
        client.post("/api/drill", json={**request, "frames": frames}).json()["frame"]
        == 0
    )
    assert (
        client.post(
            "/api/drill",
            json={**request, "frames": frames, "mode": "paid", "consent": True},
        ).status_code
        == 422
    )


def test_similar_choices_and_questions():
    assert drill.similar("Did the class open?", "DID THE CLASS OPEN!")
    with pytest.raises(ValueError):
        drill.Item(**{**item, "answer": "9:00 am", "wrong1": "09:00 AM."})


def test_reading_four_options_and_grounded_quote(client, monkeypatch):
    context = "The city council funded a small survey in June. Local students collected the forms and sent them to university researchers for independent analysis in July."

    def mock(a, out, msg, *args):
        if out == drill.ReadingItem:
            return out(
                context=context,
                question="Who analysed the forms?",
                answer="University researchers",
                wrong1="Local students",
                wrong2="Council staff",
                wrong3="Independent journalists",
                why="The university studied the responses.",
            )
        return out(
            answer="D",
            sentence=2,
            relevant=True,
            explanation_fa="دانشجویان فرم‌ها را فرستادند و پژوهشگران دانشگاه تحلیل کردند.",
        )

    monkeypatch.setattr(drill, "structured", mock)
    monkeypatch.setattr("secrets.randbelow", lambda n: n - 1)
    response = client.post(
        "/api/drill", json={**request, "category": "reading", "style": "reading"}
    )
    assert response.status_code == 200
    assert response.json()["why"].endswith(context.split(". ")[1])
    assert response.json()["wrong3"] == "Independent journalists"
