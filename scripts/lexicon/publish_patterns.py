"""Publish example offsets and occurrence counts, never external sentences."""
import json
from pathlib import Path
root=Path("private/lex")
def read(name):
    return json.loads((root/name).read_text("utf8"))
def publish():
    sources=read("pattern-counts.json")
    rows={x["word"]:x for x in read("current.json")}
    out={}
    for word,candidates in read("candidate-patterns.json").items():
        result=[]
        for phrase,index,kind in candidates:
            hits=[sources[s].get(phrase,0) for s in ("brown","reuters","tatoeba")]
            if phrase in {"got a lot","had the hands","forced images","serious hurts","cell dividing"}:
                continue
            if not sum(hits) and (kind!="modifier" or word not in phrase.split()):
                continue
            if len(set(phrase.split()))!=len(phrase.split()):
                continue
            if phrase not in rows[word]["examples"][index]:
                continue
            result.append(dict(phrase=phrase,index=index,kind=kind,hits=hits))
        if result:
            out[word]=sorted(result,key=lambda x:-sum(x["hits"]))
    Path("data/patterns.json").write_text(json.dumps(out,separators=(",",":")),"utf8")
    print(len(out),sum(len(x) for x in out.values()),sum(bool(sum(x[0]["hits"])) for x in out.values()))
if __name__=="__main__":
    publish()
