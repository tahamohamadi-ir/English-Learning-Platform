"""Report calibration, discrimination and target errors separately on matching scripts."""
from itertools import combinations
from collections import Counter
import json
import re
import math
from benchmark_holdout import ROOT,CASES,summary


def metrics(rows):
    if not rows or len(set(r["page"] for r in rows))!=len(rows):
        raise ValueError("Missing or repeated scripts")
    ids={p[0]:task for task,p,_ in CASES}
    pairs=Counter()
    for a,b in combinations(rows,2):
        if ids[a["page"]]!=ids[b["page"]] or a["official"]==b["official"]:
            continue
        sign=(a["estimate"]-b["estimate"])*(a["official"]-b["official"])
        pairs["right" if sign>0 else "tie" if sign==0 else "wrong"]+=1
    distribution=Counter(r["estimate"] for r in rows)
    return dict(**summary(rows),pairOrder=dict(pairs),
        distinct=len(distribution),largestCluster=max(distribution.values()),
        missedTarget=sum(x["estimate"]<7<=x["official"] for x in rows),
        falseTarget=sum(x["official"]<7<=x["estimate"] for x in rows))


def evaluate(records,labels):
    if {r["page"] for r in records}!=set(labels):
        raise ValueError("Incomplete or mismatched samples")
    rows=[dict(r,official=labels[r["page"]]) for r in records]
    return metrics(rows)


def pilot_status(records,labels,log=""):
    pages=[r["page"] for r in records]
    failed={int(page) for page in re.findall(r"^No score (\d+)\s*$",log,re.M)}
    if len(set(pages))!=len(pages) or (set(pages)|failed)-set(labels):
        raise ValueError("Unexpected or duplicate sample")
    valid=set()
    for r in records:
        score=r.get("estimate")
        if type(score) in (float,int) and math.isfinite(score) and 1<=score<=9:
            valid.add(r["page"])
        else:
            failed.add(r["page"])
    failed-=valid
    pending=set(labels)-valid-failed
    status=dict(expected=len(labels),scored=len(valid),noScore=sorted(failed),
                pending=sorted(pending),unscoredTarget=sum(labels[i]>=7 for i in set(labels)-valid))
    if len(valid)==len(labels):
        status.update(evaluate(records,labels))
    return status


def main():
    report={}
    def baseline(model):
        path=ROOT/f"holdout-{model}-e996a82b413c"/"summary.json"
        return json.loads(path.read_text("utf8"))["results"]
    labels={x["page"]:x["official"] for x in baseline("4b")}
    assert len(labels)==len(CASES)
    for model in ["4b","9b"]:
        report[model]=evaluate(baseline(model),labels)
    for mode in ["descriptor","example","reasoned"]:
        path=ROOT/f"{mode}-pilot.json"
        log=path.with_suffix(".log")
        if not path.exists() and not log.exists():continue
        rows=json.loads(path.read_text("utf8")) if path.exists() else []
        report[mode]=pilot_status(rows,labels,log.read_text("utf-8-sig",errors="replace") if log.exists() else "")
    for name,row in report.items():print(name,row)
    (ROOT/"writing-comparison.json").write_text(json.dumps(report,indent=2),"utf8")

if __name__=="__main__":
    main()
