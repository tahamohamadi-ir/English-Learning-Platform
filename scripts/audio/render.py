"""Build the sixteen private practice tracks from original, editable scripts."""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
import tts_engine


def paper(n: int, section: str, engine: str = "auto", force: bool = False):
    title, *rows = section.strip().splitlines()
    assert len(rows) == 10, (n, len(rows))
    out = Path("public/papers")
    out.mkdir(exist_ok=True, parents=True)
    context = Path("data/contexts.txt").read_text("utf8").splitlines()[2 * n : 2 * n + 2]
    tag = hashlib.sha256((section + str(context) + "v3").encode()).hexdigest()
    meta = out / f"{n}.json"
    resolved = tts_engine.resolve_engine(engine)
    if (
        not force
        and meta.exists()
        and json.loads(meta.read_text())["hash"] == tag
        and json.loads(meta.read_text()).get("engine") == resolved
    ):
        return

    hz = 24000 if resolved in ("kokoro", "edge", "gemini") else 22050

    def silence(t: float) -> bytes:
        return bytes(round(hz * t) * 2)

    def say(i: int, text: str) -> bytes:
        pcm, sr = tts_engine.synthesize_pcm(
            text, voice=tts_engine.VOICE_NAMES[i], engine=resolved, speed=0.95
        )
        assert sr == hz, (sr, hz, resolved)
        return pcm + silence(0.22)

    a, b = [(2, 3), (1, 0), (0, 1), (3, 2)][n // 4]
    kind = n % 4
    if kind == 1:
        a = b
    if kind == 3:
        a = (n // 4 + 1) % 4
    scene = [
        "a conversation in which a customer is making arrangements with a member of staff",
        "a talk giving information to a group of visitors",
        "a discussion about an academic project",
        "a university lecture",
    ][kind]
    sample = (
        say(
            0,
            f"You will hear {scene}. You will hear the recording once only. For each question, choose the correct option or complete the notes as instructed. Part {kind + 1}. {title}. First, you have some time to look at questions {kind * 10 + 1} to {kind * 10 + 5}.",
        )
        + silence(1)
    )
    cuts = []
    for j, row in enumerate(rows):
        if j == 5:
            sample += silence(2) + say(0, f"Now look at questions {kind * 10 + 6} to {kind * 10 + 10}.")
        if j in (2, 7):
            for k, utterance in enumerate(context[j // 5].split(" / ")):
                first, second = (b, a) if n in [0, 4, 8] else (a, b)
                sample += say([first, second][k], utterance) + silence(0.4)
        cuts.append(len(sample) // 2)
        for k, line in enumerate(row.split("|")[-1].split(" / ")):
            sample += say([a, b, a, b][k], line) + silence(0.25)
        sample += silence(0.5)
    sample += say(0, f"That is the end of part {kind + 1}. You now have some time to check your answers.")
    length = len(sample) / 2 / hz
    # Keep natural speaking rates and reserve quiet time for preview and checking.
    scale = max(0.86, min(1.12, length / 307))

    def tempo(buf: bytes) -> bytes:
        return subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-f", "s16le", "-ar", str(hz), "-ac", "1", "-i", "pipe:", "-af", f"atempo={scale}", "-f", "s16le", "pipe:"],
            input=buf,
            capture_output=True,
            check=True,
        ).stdout

    pts = [0, cuts[0] * 2, cuts[5] * 2, len(sample)]
    intro, first, last = [tempo(sample[l:r]) for l, r in zip(pts, pts[1:])]
    spare = 405 - (len(intro) + len(first) + len(last)) / 2 / hz
    pause = min(65, max(14, spare * 0.37))
    clip = intro + silence(pause) + first + silence(pause) + last + silence(max(2, spare - 2 * pause))
    timings = [round(c / hz / scale + (1 if j < 5 else 2) * pause, 2) for j, c in enumerate(cuts)]
    dest = out / f"{n}.mp3"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(hz), "-ac", "1", "-i", "pipe:", "-b:a", "96k", str(dest)],
        input=clip,
        check=True,
    )
    meta.write_text(
        json.dumps(
            dict(
                hash=tag,
                starts=timings,
                duration=len(clip) / 2 / hz,
                raw=length,
                voices=[a, b],
                engine=resolved,
            )
        )
    )
    print(n, title, resolved, round(length), round(pause), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=["auto", "kokoro", "edge", "gemini", "piper"], default="auto")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("tracks", nargs="*", type=int)
    args = parser.parse_args()
    selected = set(args.tracks)
    for n, section in enumerate(Path("data/listening.txt").read_text("utf8").strip().lstrip("@").split("\n@")):
        if selected and n not in selected:
            continue
        paper(n, section, engine=args.engine, force=args.force)
