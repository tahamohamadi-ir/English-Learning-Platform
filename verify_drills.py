from local_port import service_url
"""Exercise the local generation API on synthetic errors, without touching progress."""

import httpx
import sys
import json

if __name__ == "__main__":
    frames = [
        dict(
            question="The list of prizes ___ on the website.",
            focus="Head noun and a plural distractor",
        ),
        dict(question="The reviewers ___ a new section.", focus="Plural agreement"),
        dict(question="Each of the reports ___ a chart.", focus="Singular each"),
    ]
    for cat, target in [
        ("agreement", 5),
        ("reading", 5),
        ("listening", 6),
        ("agreement", 7),
        ("reading", 7),
        ("listening", 5),
    ]:
        data = dict(
            mode="local",
            model=sys.argv[1] if len(sys.argv) > 1 else "qwen3.5:4b",
            category=cat,
            topic=cat,
            example="Each of them work."
            if cat == "agreement"
            else "Which service was delayed?",
            correction="Each of them works." if cat == "agreement" else "The shuttle.",
            style="gap" if cat == "agreement" else cat,
            level=target - 5,
            theme={5: "Libraries", 6: "Public transport", 7: "Urban wildlife"}[target],
            avoid=[],
            target=target,
            frames=frames if cat == "agreement" else [],
        )
        r = httpx.post(service_url()+"/api/drill", json=data, timeout=500)
        print(
            cat,
            target,
            r.status_code,
            json.dumps(r.json(), ensure_ascii=False),
            flush=True,
        )
        assert r.status_code in (200, 422, 503)
        if r.is_success:
            d = r.json()
            if cat == "agreement":
                assert 0 <= d["frame"] < len(frames)
            else:
                assert (
                    len({d[k] for k in ("answer", "wrong1", "wrong2")}) == 3
                    and "شاهد از متن" in d["why"]
                )
