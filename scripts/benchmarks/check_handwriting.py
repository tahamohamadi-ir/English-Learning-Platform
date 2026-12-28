"""Paired sensitivity check retaining original OCR and baseline scores."""
import json
from benchmark_holdout import ROOT, payload, rate
edits = {
    12: [
        ("up to ten", "upto ten"), ("a gradual fall","a slight fall"),
        ("champ. up to","sharp. upto"), ("The After","After"),
        ("fairly five","forty five"), ("it in at","it is at"),
        ("radio one audiences in at","radio audiences is at"),
        ("audience then gradually","audience gradually"),
        ("four am","four Am")
    ]
}
if __name__=="__main__":
    item=payload(1,[12],"qwen3.5:4b")
    for a,b in edits[12]:
        assert item["answer"].count(a)==1
        item["answer"]=item["answer"].replace(a,b)
    result=rate(item)
    (ROOT/"holdout-4b"/"reviewed-page12.json").write_text(json.dumps(result),"utf8")
    print(result)
