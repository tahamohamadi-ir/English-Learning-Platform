"""Private CPU benchmark for the word replay selector. No IELTS bands.
SpeechOcean762, CC BY 4.0, https://www.openslr.org/101
"""
from pathlib import Path
from types import SimpleNamespace
from collections import defaultdict
import io,json,tarfile,time,wave,re
import numpy as np
from acoustics import probe,RATE
ROOT=Path("private")
def metadata():
    items={}
    speakers=set()
    for split in ("train","test"):
        ages=dict(x.split() for x in (ROOT/f"ocean-{split}-spk2age").read_text().splitlines())
        if speakers.intersection(ages):raise ValueError("Overlapping speakers")
        speakers.update(ages)
        for line in (ROOT/f"ocean-{split}-text").read_text().splitlines():
            key,script=line.split(maxsplit=1)
            if int(ages[key[1:5]])>=18:
                items[key]=(split,script)
    return items

class GrowingFile:
    def __init__(self,f):
        self.f=f
    def read(self,n):
        for _ in range(121):
            chunk=self.f.read(n)
            if chunk:return chunk
            time.sleep(1)
        raise TimeoutError("No new archive bytes for two minutes")

def extract(wav,script):
    with wave.open(io.BytesIO(wav)) as f:
        if (f.getframerate(),f.getsampwidth(),f.getnchannels())!=(RATE,2,1):raise ValueError("Unexpected audio")
        y=np.frombuffer(f.readframes(f.getnframes()),dtype="<i2").astype("float32")/32768
    words=[SimpleNamespace(word=w,start=i) for i,w in enumerate(script.split())]
    scores=defaultdict(list)
    for margin,term,at,phone in probe(y,words):
        if len(term)>=4 and np.isfinite(margin):
            scores[int(at)].append(round(margin,4))
    return dict(scores)

def run():
    wanted=metadata()
    out=ROOT/"ocean-margins.jsonl"
    seen={json.loads(line)["key"] for line in out.read_text().splitlines()} if out.exists() else set()
    print("adult sentences",len(wanted),flush=True)
    with (ROOT/"ocean.tar.gz").open("rb") as src,tarfile.open(fileobj=GrowingFile(src),mode="r|gz") as archive,out.open("a",encoding="utf8") as dest:
        for member in archive:
            if not member.name.endswith(".WAV"): continue
            key=Path(member.name).stem
            if key not in wanted or key in seen:continue
            if Path(member.name).parent.name!="SPEAKER"+key[1:5]:raise ValueError(key)
            split,script=wanted[key]
            scores=extract(archive.extractfile(member).read(),script)
            print(json.dumps(dict(key=key,split=split,scores=scores)),file=dest,flush=True)
            seen.add(key)
            if len(seen)%100==0:print("processed",len(seen),flush=True)
    if seen!=set(wanted):raise ValueError("Incomplete audio")
    print("complete",len(seen))
if __name__=="__main__":run()
