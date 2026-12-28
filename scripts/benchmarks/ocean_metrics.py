"""Evaluate acoustic replay candidates against SpeechOcean762 expert word accuracy.
Only adult read speech with known prompts. No IELTS scale conversion.
"""
import json,argparse
from collections import defaultdict
import numpy as np
from ocean_probe import ROOT,metadata

def counts(scores,words,threshold=-1.5,mode="min"):
    """Compare eligible tokens at one threshold. accuracy <7 excludes accent-only labels."""
    n=positive=selected=hit=0
    candidates=[]
    for i,values in scores.items():
        if not values:continue
        quality=words[int(i)]["accuracy"]
        if not 0<=quality<=10:raise ValueError("Invalid accuracy")
        target=quality<7
        low=sorted(values)
        signal={"min":low[0],"worst_two":sum(low[:2])/len(low[:2]),"mean":sum(low)/len(low)}[mode]
        n+=1
        positive+=target
        candidates.append((signal,words[int(i)]["text"].lower(),int(i),target))
    chosen=set()
    for signal,term,idx,target in sorted(candidates):
        if signal>=threshold or len(chosen)>=3:break
        if term in chosen:continue
        chosen.add(term)
        selected+=1
        hit+=target
    return np.array([n,positive,selected,hit],dtype=int)

def summary(rows,reps=2000):
    if not rows:raise ValueError("No matching speakers")
    data=np.stack(list(rows.values()))
    n,positive,selected,hit=map(int,data.sum(0))
    def ratio(a,b):return round(a/b,4) if b else None
    samples=np.random.default_rng(42).integers(0,len(data),size=(reps,len(data)))
    nt,pos,pick,correct=data[samples].sum(1).T
    valid=(nt>0)&(pick>0)
    uncertainty=None
    if len(data)>=10 and valid.sum()>=reps*.95:
        uplift=correct[valid]/pick[valid]-pos[valid]/nt[valid]
        uncertainty=np.round(np.percentile(uplift,[2.5,97.5]),4).tolist()
    return dict(speakers=len(rows),eligible=n,expertBelow7=positive,flagged=selected,trueFlags=hit,
        falseFlags=selected-hit,missed=positive-hit,baseRate=ratio(positive,n),
        precision=ratio(hit,selected),recall=ratio(hit,positive),upliftCI=uncertainty)

def observations(split,partial=False):
    if split not in ("train","test") or (split=="test" and partial):
        raise ValueError("Use complete test split only")
    wanted={k:v for k,v in metadata().items() if v[0]==split}
    labels=json.loads((ROOT/"ocean-resource-scores.json").read_text())
    seen=set()
    samples=[]
    for line in (ROOT/"ocean-margins.jsonl").read_text().splitlines():
        r=json.loads(line)
        if r["split"]!=split:continue
        k=r["key"]
        if k not in wanted or k in seen:raise ValueError("Wrong split or duplicate")
        seen.add(k)
        label=labels[k]
        if [w["text"] for w in label["words"]]!=wanted[k][1].split():
            raise ValueError("Unaligned reference "+k)
        samples.append((k[1:5],r["scores"],label["words"]))
    if not partial and seen!=set(wanted):raise ValueError("Wait for complete split")
    return samples,len(wanted)

def aggregate(samples,mode,threshold):
    rows=defaultdict(lambda:np.zeros(4,dtype=int))
    for speaker,scores,words in samples:
        rows[speaker]+=counts(scores,words,threshold,mode)
    return dict(rows)

def evaluate(split,mode="min",threshold=-1.5,partial=False):
    samples,expected=observations(split,partial)
    rows=aggregate(samples,mode,threshold)
    return dict(split=split,mode=mode,threshold=threshold,processed=len(samples),expected=expected,
        complete=len(samples)==expected,**summary(rows))

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--split",choices=["train","test"],default="train")
    parser.add_argument("--mode",choices=["min","worst_two","mean"],default="min")
    parser.add_argument("--threshold",type=float,default=-1.5)
    parser.add_argument("--partial",action="store_true")
    args=parser.parse_args()
    if args.split=="test" and args.partial:parser.error("Use complete test split only")
    print(json.dumps(evaluate(**vars(args)),indent=2))

