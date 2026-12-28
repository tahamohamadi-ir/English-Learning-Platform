"""Opt-in local model smoke test. Never sends requests to a paid provider."""
from pathlib import Path
import tempfile,subprocess,json,time,sys
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
from server import whisper
from examiner import Submission,assess

def run(kind,task,answer="",fa=False):
    start=time.monotonic()
    t=Submission(kind=kind,task=task,model="qwen3.5:4b",answer=answer,clips=["sample"] if kind=="speech" else [],fa=fa)
    try:
        result=assess(t,lambda _:clip,whisper)
    except Exception:
        import traceback
        traceback.print_exc()
        failures.append(kind)
        return
    assert len(result["marks"])==4
    print(kind,result["average"],result["words"],int(time.monotonic()-start),result["marks"][0],flush=True)

failures=[]
if __name__=="__main__":
    samples=Path("src/lib/examples.ts").read_text("utf8").split(chr(96))
    run("report","Summarise the survey on interest in evening classes. 2010 33%, 2015 39%, 2020 60%, 2025 61%.",samples[1],True)
    with tempfile.TemporaryDirectory() as d:
        clip=Path(d)/"sample.wav"
        start=json.loads(Path("data/timings.json").read_text())[3][0]
        subprocess.run(["ffmpeg","-v","error","-ss",str(start),"-i","public/papers/3.mp3","-t","34","-ar","16000",str(clip)],check=True)
        run("speech","Discuss how sound affects people visiting parks.")
    run("essay","Should cities charge drivers for entering busy districts? Do benefits outweigh disadvantages?",samples[3])
    assert not failures,failures

