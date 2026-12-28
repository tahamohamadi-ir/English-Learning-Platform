"""Benchmark Summit /api/assess (kind='speech') on 8 real IELTS Speaking WAV clips.

Source: public HuggingFace dataset Amanafif554/IELTS-Dataset-WAV-and-Trasnscription (train split).
Uses audio trimmed to <=150s mono 16 kHz WAV. Note: local mode is indirect (transcript + acoustics).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import statistics
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
from pathlib import Path

import httpx
from local_port import service_url

ROOT = Path("private")
DIR = ROOT / "speaking-benchmark"
META = DIR / "sample.json"
DATASET = "Amanafif554/IELTS-Dataset-WAV-and-Trasnscription"


def parse_speaking_band(raw) -> float | None:
    if raw is None or str(raw).strip().lower() in ("none", "null", ""):
        return None
    m = re.search(r"([3-9](?:\.5)?)", str(raw))
    if not m:
        return None
    val = float(m.group(1))
    return val if 3.0 <= val <= 9.0 else None


def summarize_speaking(rows: list[dict]) -> dict:
    errors = [x["estimate"] - x["official"] for x in rows]
    return dict(
        n=len(errors),
        mae=round(statistics.mean(map(abs, errors)), 3),
        bias=round(statistics.mean(errors), 3),
        withinHalf=sum(abs(x) <= 0.5 for x in errors),
        maximum=max(map(abs, errors)),
    )


def fetch_clips(target: int = 8) -> list[dict]:
    DIR.mkdir(parents=True, exist_ok=True)
    if META.exists():
        cached = json.loads(META.read_text("utf8"))
        if len(cached) >= target and all((DIR / c["wav"]).exists() for c in cached[:target]):
            return cached[:target]
    candidates: list[tuple[float, int, str]] = []
    with httpx.Client(timeout=60, follow_redirects=True) as client:
        r = client.get(
            "https://datasets-server.huggingface.co/rows",
            params={"dataset": DATASET, "config": "default", "split": "train", "offset": 0, "length": 100},
        )
        r.raise_for_status()
        for idx, item in enumerate(r.json().get("rows", [])):
            row = item["row"]
            band = parse_speaking_band(row.get("band_score"))
            audio = row.get("audio")
            if band is None or not audio:
                continue
            url = audio[0].get("src") if isinstance(audio, list) and isinstance(audio[0], dict) else (
                audio.get("src") if isinstance(audio, dict) else None
            )
            if url:
                candidates.append((band, idx, url))
        # Spread across distinct band levels (low -> high)
        by_band: dict[float, list[tuple[float, int, str]]] = {}
        for c in candidates:
            by_band.setdefault(c[0], []).append(c)
        ordered: list[tuple[float, int, str]] = []
        round_idx = 0
        while len(ordered) < target * 2:
            added = False
            for b in sorted(by_band):
                if round_idx < len(by_band[b]):
                    ordered.append(by_band[b][round_idx])
                    added = True
            if not added:
                break
            round_idx += 1

        saved: list[dict] = []
        for band, idx, url in ordered:
            if len(saved) >= target:
                break
            wav_name = f"clip-{idx}.wav"
            wav_path = DIR / wav_name
            if not wav_path.exists():
                raw_path = DIR / f"raw-{idx}.bin"
                with client.stream("GET", url, timeout=90) as resp:
                    if resp.status_code != 200:
                        print("SKIP_DL", idx, resp.status_code, flush=True)
                        continue
                    with raw_path.open("wb") as f:
                        for chunk in resp.iter_bytes(256 * 1024):
                            f.write(chunk)
                # Trim 15s intro..+150s -> 16kHz mono WAV (within acoustics.py 4s..420s bounds).
                proc = subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-ss", "15", "-t", "150", "-i", str(raw_path), "-ac", "1", "-ar", "16000", str(wav_path)],
                )
                raw_path.unlink(missing_ok=True)
                if proc.returncode != 0 or not wav_path.exists() or wav_path.stat().st_size < 16000 * 2 * 20:
                    wav_path.unlink(missing_ok=True)
                    print("SKIP_FFMPEG", idx, flush=True)
                    continue
            saved.append(dict(id=f"spk-{idx}", idx=idx, official=band, wav=wav_name))
            print("SAVED", idx, band, wav_path.stat().st_size, flush=True)
    META.write_text(json.dumps(saved, indent=2), "utf8")
    return saved


def upload_wav(path: Path) -> str:
    boundary = "----SummitBenchBoundary"
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="{path.name}"\r\n'
        f"Content-Type: audio/wav\r\n\r\n"
    ).encode() + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(
        service_url() + "/api/upload",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)


def rate_clip(clip_id: str, provider: str, model: str, consent: bool, audio_consent: bool) -> dict:
    payload = dict(
        mode="local" if provider == "local" else "paid",
        model=model,
        kind="speech",
        task="IELTS Academic Speaking practice interview excerpt.",
        clips=[clip_id],
    )
    if provider != "local":
        payload["provider"] = provider
        payload["consent"] = bool(consent)
        payload["audioConsent"] = bool(audio_consent)
    req = urllib.request.Request(
        service_url() + "/api/assess",
        json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=850) as r:
        out = json.load(r)
    st = out["stats"][0]
    return dict(
        mean=out["average"],
        estimate=int(out["average"] * 2 + 0.5) / 2,
        bands=[m["band"] for m in out["marks"]],
        direct=out["direct"],
        wpm=st.get("wpm"),
        pause_ratio=st.get("pause_ratio"),
        replay_count=len(st.get("replay", [])),
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--provider", choices=["local", "openai", "gemini", "openrouter", "opencode", "custom"], default="local")
    parser.add_argument("--model", default="qwen3.5:9b")
    parser.add_argument("--consent", action="store_true")
    parser.add_argument("--audio-consent", action="store_true")
    parser.add_argument("--report-only", action="store_true")
    args = parser.parse_args()
    if args.provider != "local" and not args.consent and not args.report_only:
        parser.error("Pass --consent to authorize paid API calls.")
    clips = fetch_clips()
    version = hashlib.sha256(
        b"".join((Path(__file__).resolve().parents[2] / "backend" / x).read_bytes() for x in ("examiner.py", "acoustics.py", "anchors.py"))
    ).hexdigest()[:12]
    tag = re.sub(r"[^a-zA-Z0-9]+", "-", args.model).strip("-").lower()
    if args.provider != "local":
        tag = f"{args.provider}-{tag}"
    out_dir = ROOT / f"speaking-{tag}-{version}"
    out_dir.mkdir(exist_ok=True)
    records = []
    for c in clips:
        f = out_dir / f"{c['id']}.json"
        if not f.exists():
            if args.report_only:
                continue
            try:
                uploaded = upload_wav(DIR / c["wav"])
                score = rate_clip(uploaded, args.provider, args.model, args.consent, args.audio_consent)
            except urllib.error.HTTPError as e:
                print("Failed", c["id"], e.code, e.read()[:200], flush=True)
                continue
            f.write_text(json.dumps(score), "utf8")
        score = json.loads(f.read_text("utf8"))
        rec = dict(id=c["id"], official=c["official"], **score)
        records.append(rec)
        print(rec, flush=True)
    if not records:
        raise SystemExit("No rated speaking clips.")
    res = dict(
        source=DATASET,
        note="Public mock-interview excerpts (<=150s); includes both examiner and candidate turns where present.",
        provider=args.provider,
        model=args.model,
        results=records,
        overall=summarize_speaking(records),
    )
    print("SUMMARY", json.dumps(res["overall"]), flush=True)
    (out_dir / "summary.json").write_text(json.dumps(res, indent=2), "utf8")


if __name__ == "__main__":
    main()
