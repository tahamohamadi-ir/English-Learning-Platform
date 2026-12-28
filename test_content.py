import json
from pathlib import Path


def test_bilingual_integrity():
    lessons=json.loads(Path("private/course.json").read_text("utf-8-sig"))
    assert len({l["slug"] for l in lessons})==len(lessons)==75
    questions=set()
    cards=set()
    for lesson in lessons:
        fa,en=lesson["fa"],lesson["en"]
        for d in (fa,en):
            assert d["title"].strip() and d["summary"].strip() and d.get("objectives",[d["summary"]])
            assert all(not isinstance(p,str) or p.strip() for p in d["blocks"])
        def quiz(d):return [x for x in d["blocks"] if isinstance(x,dict)]
        assert [x["id"] for x in quiz(fa)]==[x["id"] for x in quiz(en)]
        for a,b in zip(quiz(fa),quiz(en)):
            assert a["id"] not in questions
            questions.add(a["id"])
            for translated in (a,b):
                q={**a,**translated}
                assert q["prompt"].strip()
                if q["type"]=="text":
                    assert q["model_answer"].strip() and q["rubric"].strip()
                    continue
                assert q["explain"].strip()
                key=q["answer"]
                if q["type"] in ("mcq","spot"):
                    labels=q.get("choices",q.get("lines"))
                    assert 0<=key<len(labels) and len(set(labels))==len(labels),q["id"]
                elif q["type"]=="match":
                    assert [i for i,j in key]==list(range(len(q["left"])))
                    assert all(0<=j<len(q["right"]) for i,j in key)
                elif q["type"]=="order":
                    assert sorted(key)==list(range(len(q["items"])))
                else:
                    assert q["type"]=="sort"
                    assert len(key)==len(q["items"]) and all(0<=i<len(q["bins"]) for i in key)
        assert [c["id"] for c in fa["cards"]]==[c["id"] for c in en["cards"]]
        for c in en["cards"]:
            assert c["id"] not in cards and c["q"].strip() and c["a"].strip()
            cards.add(c["id"])
    assert len(questions)==311 and len(cards)==205

