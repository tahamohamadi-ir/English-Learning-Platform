"""Benchmark Summit /api/assess on 16 OCR-free typed Task 2 essays (Bands 5.0-8.5).

Source: community dataset chillies/IELTS-writing-task-2-evaluation (test split).
Useful for OCR-free band separation tests, NOT an official Cambridge examiner panel.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import statistics
import urllib.error
import urllib.request
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))

import httpx
from local_port import service_url

ROOT = Path("private")
CACHE = ROOT / "typed-writing-sample.json"
DATASET = "chillies/IELTS-writing-task-2-evaluation"
BUCKETS = (
    ("5.0-5.5", 5.0, 5.5),
    ("6.0-6.5", 6.0, 6.5),
    ("7.0-7.5", 7.0, 7.5),
    ("8.0-8.5", 8.0, 8.5),
)


def parse_band(raw) -> float | None:
    m = re.search(r"([1-9](?:\.5)?)", str(raw))
    if not m:
        return None
    val = float(m.group(1))
    return val if 1.0 <= val <= 9.0 else None


def clean_text(raw: str) -> str:
    return re.sub(r"\s+", " ", str(raw or "")).strip()


def is_clean_sample(prompt: str, essay: str, band: float | None) -> bool:
    if band is None or len(prompt.split()) < 8 or len(essay.split()) < 180 or len(essay) > 6000:
        return False
    if re.search(r"examiner comment|overall band|\bband\s*[1-9]\b", essay, re.I):
        return False
    return True


def fetch_sample(per_bucket: int = 4) -> list[dict]:
    if CACHE.exists():
        cached = json.loads(CACHE.read_text("utf8"))
        if len(cached) == per_bucket * len(BUCKETS):
            return cached
    picked: list[dict] = []
    counts = {name: 0 for name, _, _ in BUCKETS}
    offset = 0
    seen_essays: set[str] = set()
    with httpx.Client(timeout=30) as client:
        while sum(counts.values()) < per_bucket * len(BUCKETS) and offset < 500:
            r = client.get(
                "https://datasets-server.huggingface.co/rows",
                params={"dataset": DATASET, "config": "default", "split": "test", "offset": offset, "length": 100},
            )
            r.raise_for_status()
            rows = r.json().get("rows", [])
            if not rows:
                break
            for item in rows:
                row = item["row"]
                prompt = clean_text(row.get("prompt", ""))
                essay = clean_text(row.get("essay", ""))
                band = parse_band(row.get("band"))
                if not is_clean_sample(prompt, essay, band):
                    continue
                sig = hashlib.sha256(essay.lower().encode()).hexdigest()
                if sig in seen_essays:
                    continue
                for name, lo, hi in BUCKETS:
                    if lo <= band <= hi and counts[name] < per_bucket:
                        seen_essays.add(sig)
                        counts[name] += 1
                        picked.append(
                            dict(
                                id=f"{name}-{counts[name]}",
                                bucket=name,
                                official=band,
                                prompt=prompt,
                                essay=essay,
                            )
                        )
                        break
            offset += 100
    ROOT.mkdir(exist_ok=True)
    CACHE.write_text(json.dumps(picked, indent=2, ensure_ascii=False), "utf8")
    return picked


def summarize(rows: list[dict]) -> dict:
    errors = [x["estimate"] - x["official"] for x in rows]
    high = [x for x in rows if x["official"] >= 7.0]
    return dict(
        n=len(errors),
        mae=round(statistics.mean(map(abs, errors)), 3),
        bias=round(statistics.mean(errors), 3),
        withinHalf=sum(abs(x) <= 0.5 for x in errors),
        maximum=max(map(abs, errors)),
        band7PlusTotal=len(high),
        band7PlusDetected=sum(x["estimate"] >= 7.0 for x in high),
    )


def rate_one(item: dict) -> dict:
    req = urllib.request.Request(
        service_url() + "/api/assess",
        json.dumps(item).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=850) as r:
        out = json.load(r)
    return dict(
        mean=out["average"],
        estimate=int(out["average"] * 2 + 0.5) / 2,
        bands=[m["band"] for m in out["marks"]],
        confidence=out["review"]["confidence"],
        review=out["review"]["status"],
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--provider", choices=["local", "openai", "gemini", "openrouter", "opencode", "custom"], default="local")
    parser.add_argument("--model", default="qwen3.5:9b")
    parser.add_argument("--consent", action="store_true")
    parser.add_argument("--report-only", action="store_true")
    args = parser.parse_args()
    if args.provider != "local" and not args.consent and not args.report_only:
        parser.error("Pass --consent to authorize paid API calls.")
    samples = fetch_sample()
    version = hashlib.sha256(
        b"".join((Path(__file__).resolve().parents[2] / "backend" / x).read_bytes() for x in ("examiner.py", "anchors.py", "rating_review.py"))
    ).hexdigest()[:12]
    tag = re.sub(r"[^a-zA-Z0-9]+", "-", args.model).strip("-").lower()
    if args.provider != "local":
        tag = f"{args.provider}-{tag}"
    out_dir = ROOT / f"typed-writing-{tag}-{version}"
    out_dir.mkdir(exist_ok=True)
    records = []
    for sample in samples:
        payload = dict(
            mode="local" if args.provider == "local" else "paid",
            model=args.model,
            kind="essay",
            task=sample["prompt"],
            answer=sample["essay"],
        )
        if args.provider != "local":
            payload["provider"] = args.provider
            payload["consent"] = bool(args.consent)
        digest = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()[:12]
        f = out_dir / f"{sample['id']}-{digest}.json"
        if not f.exists():
            if args.report_only:
                continue
            try:
                score = rate_one(payload)
            except urllib.error.HTTPError as e:
                print("Failed", sample["id"], e.code, e.read()[:200], flush=True)
                continue
            f.write_text(json.dumps(score), "utf8")
        score = json.loads(f.read_text("utf8"))
        rec = dict(id=sample["id"], bucket=sample["bucket"], official=sample["official"], **score)
        records.append(rec)
        print(rec, flush=True)
    if not records:
        raise SystemExit("No rated samples.")
    res = dict(
        source=DATASET,
        note="Community typed Task 2 dataset (OCR-free), NOT an official Cambridge examiner panel.",
        provider=args.provider,
        model=args.model,
        results=records,
        overall=summarize(records),
    )
    print("SUMMARY", json.dumps(res["overall"]), flush=True)
    (out_dir / "summary.json").write_text(json.dumps(res, indent=2), "utf8")


if __name__ == "__main__":
    main()
