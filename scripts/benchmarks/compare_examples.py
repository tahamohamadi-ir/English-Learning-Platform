"""Evaluate sample-based local marking on an unchanged, known development set."""
from pathlib import Path
import json
import httpx
from descriptor_check import GUIDE, ORDER
from benchmark_holdout import CASES,ROOT,payload,summary

def mark(item,examples):
    schema={"type":"object","properties":{
        "comparison":{"type":"string","maxLength":460},
        **{k:{"type":"integer","minimum":1,"maximum":9} for k in ORDER}},
        "required":["comparison",*ORDER],"additionalProperties":False}
    instruction=GUIDE.replace("Return one rating per dimension","Return one integer per dimension").replace("Dimensions in order:", "expert=9 skilled=8 strong=7 adequate=6 limited=5 weak=4 severe=3 fragments=2 isolated=1. Dimensions in order:")
    instruction+=" Use the scored scripts for scale calibration across topics. Compare the candidate with BOTH examples in one sentence citing specific language before giving scores. Scores on examples are overall, not limits. Separate content and language. Score the final script only."
    data={"examples":[x for x in examples if x["kind"]==item["kind"]],"candidate":{"task":item["task"],"answer":item["answer"]}}
    msgs=[dict(role="system",content=instruction),dict(role="user",content=json.dumps(data,ensure_ascii=False))]
    with httpx.Client(timeout=360,trust_env=False) as client:
        response=client.post("http://127.0.0.1:18337/api/chat",json=dict(model="qwen3.5:4b",think=False,stream=False,messages=msgs,format=schema,options=dict(temperature=0,num_ctx=4096,num_predict=340)))
    result=json.loads(response.raise_for_status().json()["message"]["content"])
    return [result[k] for k in ORDER]

if __name__=="__main__":
    examples=json.loads(Path("private/marker-examples.json").read_text("utf8"))
    scores=[]
    for task,pages,ref in CASES:
        item=payload(task,pages,"qwen3.5:4b")
        bands=mark(item,examples)
        scores.append(dict(page=pages[0],bands=bands,estimate=int(sum(bands)/2+.5)/2))
        print(scores[-1],flush=True)
    (ROOT/"example-pilot.json").write_text(json.dumps(scores),"utf8")
    baseline=json.loads((ROOT/"holdout-4b-e996a82b413c/summary.json").read_text("utf8"))
    labels={x["page"]:x["official"] for x in baseline["results"]}
    print(summary([dict(**r,official=labels[r["page"]]) for r in scores]))
