"""Render the 24 offline listening-detail clips with neural TTS (Kokoro-82M default)."""
import argparse
import subprocess
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
import tts_engine

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=["auto", "kokoro", "edge", "gemini", "piper"], default="auto")
    parser.add_argument("keys", nargs="*")
    args = parser.parse_args()
    selected = set(args.keys)
    resolved = tts_engine.resolve_engine(args.engine)
    for i, line in enumerate(Path("data/detailListening.txt").read_text("utf-8-sig").splitlines()):
        key, kind, _, _, _, script, _ = line.split("|")
        if selected and key not in selected:
            continue
        voice = ["GB female", "US male"][i % 2]
        wav = tts_engine.synthesize_wav(script, voice=voice, engine=resolved, speed=0.98)
        assert wav.startswith(b"RIFF")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", "pipe:0", "-af", "atempo=0.92", "-b:a", "96k", f"public/detail-{key}.mp3"],
            input=wav,
            check=True,
        )
        print(key, resolved, flush=True)
