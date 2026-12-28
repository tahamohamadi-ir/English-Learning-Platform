"""Local reasoning-enabled assessment experiment. Persist final scores only."""
from benchmark_holdout import CASES,ROOT,payload
from descriptor_check import ORDER, GUIDE
from pathlib import Path
import json,httpx

def assess_local(item):
    rubric=GUIDE.replace("Return one rating per dimension","Return one integer per dimension").replace("Dimensions in order:", "expert=9 skilled=8 strong=7 adequate=6 limited=5 weak=4 severe=3 fragments=2 isolated=1. Dimensions in order:")
    schema={"type":"object","properties":{k:{"type":"integer","minimum":1,"maximum":9} for k in ORDER},"required":list(ORDER),"additionalProperties":False}
    data={k:item[k] for k in ("kind","task","answer")}
    messages=[dict(role="system",content=rubric),dict(role="user",content=json.dumps(data,ensure_ascii=False))]
    with httpx.Client(timeout=360,trust_env=False) as client:
        response=client.post("http://127.0.0.1:18337/api/chat",json=dict(model=item["model"],think=True,stream=False,messages=messages,format=schema,options=dict(temperature=0,num_ctx=6144,num_predict=3100)))
    output=response.raise_for_status().json()["message"]["content"]
    if not output.strip():
        return None
    marks=json.loads(output)
    bands=[marks[k] for k in ORDER]
    if not all(type(n) is int and 1<=n<=9 for n in bands):
        raise ValueError("Invalid scores")
    return bands

if __name__=="__main__":
    path=ROOT/"reasoned-pilot.json"
    records=json.loads(path.read_text("utf8")) if path.exists() else []
    for task,pages,ref in CASES:
        if any(r["page"]==pages[0] for r in records):continue
        item=payload(task,pages,"qwen3.5:4b")
        bands=assess_local(item)
        if not bands:
            print("No score",pages[0],flush=True)
            continue
        records.append(dict(page=pages[0],bands=bands,estimate=int(sum(bands)/2+.5)/2))
        path.write_text(json.dumps(records),"utf8")
        print(records[-1],flush=True)
