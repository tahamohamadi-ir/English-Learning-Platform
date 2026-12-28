"""Run using .venv Python and local Academy. No examiner text in scoring inputs."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
from local_port import service_url
import argparse
import hashlib
import json
import re
import statistics
import time
import urllib.error
import urllib.request

ROOT = Path("private")
TASKS = [
    "Compare further education in Britain in 1970/71, 1980/81 and 1990/91. Approximate thousands in that order. Men part-time 1000,860,900 and full-time 100,150,230. Women part-time 750,820,1100 and full-time 50,210,240. Allow approximate graph readings.",
    "Compare the daily radio and TV audience curves in Britain, October to December 1992, age over four. Radio rises from around 5% at 6am to 27% at 8-9am, then generally declines with small fluctuations. TV is low in the morning, overtakes radio about 1pm near 15%, peaks near 45-48% at 8pm, falls sharply late at night. Both very low after 2am.",
    "Describe brick production. A digger extracts clay. Metal grid and roller break it up. Add sand and water, use a wire cutter or mould, dry in oven 24-48 hours. Kiln moderate 200-980 C then high 870-1300 C, cooling chamber 48-72 hours, packaging then truck delivery.",
    "Children raised in families with little money are better prepared for adult challenges than those from wealthy families. How far do you agree? Give reasons and examples.",
    "International tourism benefits destinations but affects residents and the environment. Do its drawbacks outweigh its benefits? Give reasons and examples.",
]
# Task, handwriting pages, examiner page
CASES = [
    (0, [9], 9),
    (0, [10], 10),
    (1, [11], 11),
    (1, [12], 12),
    (2, [13], 13),
    (2, [14], 15),
    (2, [16], 17),
    (3, [18], 18),
    (3, [19, 20], 20),
    (3, [21, 22], 22),
    (4, [23], 24),
    (4, [25, 26], 26),
]


def load_official_scores() -> dict[int, float]:
    cached = ROOT / "holdout-9b-e996a82b413c" / "summary.json"
    if cached.exists():
        data = json.loads(cached.read_text("utf8"))
        scores = {int(r["page"]): float(r["official"]) for r in data.get("results", [])}
        if len(scores) == len(CASES):
            return scores
    import pymupdf
    pdf = ROOT / "holdout.pdf"
    assert hashlib.sha256(pdf.read_bytes()).hexdigest() == "f9b5b43fbb3f070741f970ecf2adbfaaef8b2f520eb5e2d350bae39557b1c7af"
    doc = pymupdf.open(pdf)
    return {
        pages[0]: float(re.search(r"Examiner comment\s*Band\s*([0-9.]+)", doc[ref - 1].get_text(), re.I)[1])
        for _, pages, ref in CASES
    }


def payload(task, pages, model, provider="local", consent=False):
    texts = []
    for page in pages:
        path = ROOT / f"ocr-{page}.txt"
        raw = path.read_text("utf-8-sig").strip()
        if len(raw.split()) < 10 or re.search(r"examiner comment|band\s*[0-9]|sample script", raw, re.I):
            raise ValueError(f"Check extraction page {page}")
        texts.append(raw)
    item = dict(
        model=model,
        mode="local" if provider == "local" else "paid",
        kind="report" if task < 3 else "essay",
        task=TASKS[task],
        answer=" ".join(texts),
    )
    if provider != "local":
        item["provider"] = provider
        item["consent"] = bool(consent)
    return item


def rate(item):
    req = urllib.request.Request(
        service_url() + "/api/assess",
        json.dumps(item).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=850) as r:
        out = json.load(r)
    assert out["model"] == item["model"] and out["mode"] == item["mode"]
    return dict(
        mean=out["average"],
        estimate=int(out["average"] * 2 + 0.5) / 2,
        bands=[m["band"] for m in out["marks"]],
        confidence=out["review"]["confidence"],
        review=out["review"]["status"],
        version=out["calibration"]["version"],
    )


def summary(rows):
    errors = [x["estimate"] - x["official"] for x in rows]
    high = [x for x in rows if x["official"] >= 7]
    return dict(
        n=len(errors),
        mae=round(statistics.mean(map(abs, errors)), 3),
        bias=round(statistics.mean(errors), 3),
        withinHalf=sum(abs(x) <= 0.5 for x in errors),
        maximum=max(map(abs, errors)),
        band7PlusTotal=len(high),
        band7PlusDetected=sum(x["estimate"] >= 7 for x in high),
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--provider", choices=["local", "openai", "gemini", "openrouter", "opencode", "custom"], default="local")
    parser.add_argument("--model", default="qwen3.5:4b")
    parser.add_argument("--consent", action="store_true")
    parser.add_argument("--report-only", action="store_true")
    parser.add_argument("--wait-files", action="store_true")
    args = parser.parse_args()
    if args.provider != "local" and not args.consent and not args.report_only:
        parser.error("Pass --consent to authorize paid API calls.")
    official_scores = load_official_scores()
    version = hashlib.sha256(
        b"".join((Path(__file__).resolve().parents[2] / "backend" / x).read_bytes() for x in ("examiner.py", "anchors.py", "rating_review.py"))
    ).hexdigest()[:12]
    tag = re.sub(r"[^a-zA-Z0-9]+", "-", args.model).strip("-").lower()
    if args.provider != "local":
        tag = f"{args.provider}-{tag}"
    run = ROOT / f"holdout-{tag}-{version}"
    print("New scoring run", run, flush=True)
    run.mkdir(exist_ok=True)
    records = []
    for task, pages, _ in CASES:
        if args.wait_files:
            deadline = time.monotonic() + 1200
            while not all((ROOT / f"ocr-{page}.txt").exists() for page in pages) and time.monotonic() < deadline:
                time.sleep(3)
        item = payload(task, pages, args.model, provider=args.provider, consent=args.consent)
        digest = hashlib.sha256(json.dumps(item, sort_keys=True).encode()).hexdigest()
        file = run / f"{pages[0]}-{digest}.json"
        if not file.exists():
            if args.report_only:
                continue
            try:
                score = rate(item)
            except urllib.error.HTTPError as e:
                print("Failed", pages, e.code, e.read()[:200], flush=True)
                continue
            file.write_text(json.dumps(score), "utf8")
        score = json.loads(file.read_text("utf8"))
        official = official_scores[pages[0]]
        records.append(dict(page=pages[0], kind=item["kind"], official=official, **score))
        print(records[-1], flush=True)
    if records:
        print("OCR pilot", summary(records), flush=True)
    if len(records) != len(CASES):
        raise SystemExit("Incomplete coverage")
    result = dict(
        provider=args.provider,
        model=args.model,
        method="Handwriting OCR, approximate visual prompts",
        results=records,
        overall=summary(records),
    )
    for k in ("report", "essay"):
        result[k] = summary([x for x in records if x["kind"] == k])
    (run / "summary.json").write_text(json.dumps(result, indent=2), "utf8")


if __name__ == "__main__":
    main()
