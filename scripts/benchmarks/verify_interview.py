"""Exercise multi-recording assessment without writing to the learner database."""
import json,tempfile,subprocess,sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
from examiner import Submission,assess
from server import whisper
with tempfile.TemporaryDirectory() as d:
    items={}
    times=json.loads(Path("data/timings.json").read_text())
    for i,track in enumerate([2,3,7]):
        path=Path(d)/f"test{i}.wav"
        subprocess.run(["ffmpeg","-v","error","-ss",str(times[track][0]),"-i",f"public/papers/{track}.mp3","-t","24","-ar","16000",str(path)],check=True)
        items[str(i)]=path
    request=Submission(kind="speech",model="qwen3.5:9b",clips=list(items),task="Three short English practice extracts about markets, parks and seeds. Assess the spoken language across the three topics.")
    report=assess(request,items.__getitem__,whisper)
    assert report["limited"] and not report["direct"]
    assert len(report["stats"])==3 and len(report["marks"])==4
    print(report["model"],report["words"],[t["phones_sampled"] for t in report["stats"]],"PASS")

