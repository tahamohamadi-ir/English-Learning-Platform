import os, json
from pathlib import Path

os.environ["HF_HUB_DISABLE_XET"] = "1"
from faster_whisper import WhisperModel

model = WhisperModel(
    "base.en", local_files_only=True, device="cpu", compute_type="int8"
)
for i in list(range(1, 128)):
    p = Path(f"private/speak/Track {i:03}.mp3")
    if not p.exists() or p.with_suffix(".json").exists():
        continue
    seg, _ = model.transcribe(str(p), beam_size=1, word_timestamps=True, language="en")
    p.with_suffix(".json").write_text(
        json.dumps(
            [
                [round(w.start, 2), round(w.end, 2), w.word.strip()]
                for s in seg
                for w in s.words
            ]
        )
    )
    print(i, flush=True)
