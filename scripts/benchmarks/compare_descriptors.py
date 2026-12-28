from benchmark_holdout import payload,CASES,ROOT,summary
from descriptor_check import second_read
import json

if __name__=="__main__":
    scores=[]
    for task,pages,ref in CASES:
        item=payload(task,pages,"qwen3.5:4b")
        bands=second_read(item["kind"],item["task"],item["answer"],item["model"])
        scores.append(dict(page=pages[0],bands=bands,estimate=int(sum(bands)/2+.5)/2))
        print(scores[-1],flush=True)
    (ROOT/"descriptor-pilot.json").write_text(json.dumps(scores),"utf8")
    baseline=json.loads((ROOT/"holdout-4b-e996a82b413c/summary.json").read_text("utf8"))
    labels={x["page"]:x["official"] for x in baseline["results"]}
    print(summary([dict(**r,official=labels[r["page"]]) for r in scores]))
