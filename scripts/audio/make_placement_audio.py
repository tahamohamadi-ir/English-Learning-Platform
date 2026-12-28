"""Regenerate original placement listening clips with neural TTS (Kokoro-82M default)."""
import argparse
import subprocess
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
import tts_engine

scripts = [
    "Welcome to the Riverside repair workshop. We're meeting on Saturday, not Sunday as the first poster said. Doors open at nine, but the demonstration begins at half past nine. Please come to the library basement. The hall upstairs is being painted. Bring a broken household item and we'll provide the tools. There is no charge for advice, although you'll need to pay for any spare parts.",
    "Our team wanted to know whether trees made journeys on foot more comfortable. We expected air temperature to explain most of the difference. In fact, the two routes had almost identical air temperatures. What varied was exposure to direct sunlight. We asked the same volunteers to walk both routes, reversing the order for half the group to limit the influence of fatigue. Most preferred the shaded route. Before recommending changes across the city, we need to repeat the study in winter, when shade might be less welcome.",
]

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--engine",
        choices=["auto", "kokoro", "edge", "gemini", "piper"],
        default="auto",
    )
    args = parser.parse_args()
    resolved = tts_engine.resolve_engine(args.engine)
    for i, script in enumerate(scripts):
        voice = ["GB female", "US male"][i]
        wav = tts_engine.synthesize_wav(script, voice=voice, engine=resolved, speed=1.0)
        assert wav.startswith(b"RIFF")
        atempo = 0.91 if i == 0 else 0.79
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-i",
                "pipe:0",
                "-af",
                f"atempo={atempo}",
                f"public/placement-{i}.wav",
            ],
            input=wav,
            check=True,
        )
        print(f"placement-{i}.wav", resolved, voice, flush=True)
