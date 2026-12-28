"""Train-only speaker folds for choosing a replay prompt policy, never a band."""
import argparse
import json
import numpy as np
from ocean_metrics import aggregate, observations, summary

BASE = ("min", -1.5)
GRID = [BASE] + [(mode, -t / 2) for mode in ("min", "worst_two", "mean")
                 for t in range(3, 21)]


def choose(table, speakers, min_recall=0.50):
    """Prefer fewer false suggestions while retaining >=min_recall of low-rated words."""
    choices = []
    for key, rows in table.items():
        _, positive, selected, hit = np.sum([rows[s] for s in speakers], axis=0)
        if positive and selected and hit / positive >= min_recall:
            choices.append((hit / selected, hit / positive, key))
    return max(choices)[2] if choices else BASE


def paired_interval(baseline, candidate, reps=2000):
    """Paired speaker resampling, conditional on the fitted fold predictions."""
    ids = sorted(baseline)
    indexes = np.random.default_rng(42).integers(len(ids), size=(reps,len(ids)))
    def precision(rows):
        totals = np.stack([rows[s] for s in ids])[indexes].sum(1)
        return np.divide(totals[:,3], totals[:,2], out=np.full(reps,np.nan),
                         where=totals[:,2]>0)
    delta = precision(candidate) - precision(baseline)
    if np.isfinite(delta).sum() < .95 * reps:
        return None
    return np.nanpercentile(delta,[2.5,97.5]).round(4).tolist()


def compare(samples, min_recall=0.50):
    speakers = sorted({s for s,_,_ in samples})
    if len(speakers)<10:
        raise ValueError("Need at least ten training speakers")
    table = {key:aggregate(samples,*key) for key in GRID}
    held = {}
    folds = []
    for i in range(5):
        validation = speakers[i::5]
        training = sorted(set(speakers)-set(validation))
        key = choose(table,training,min_recall=min_recall)
        held.update({s:table[key][s] for s in validation})
        folds.append(dict(speakers=len(validation),policy=key))
    return dict(minRecall=min_recall,baseline=summary(table[BASE]),outOfFold=summary(held),
                precisionDeltaCI=paired_interval(table[BASE],held),
                folds=folds,fitOnTrain=choose(table,speakers,min_recall=min_recall))


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--partial",action="store_true")
    parser.add_argument("--min-recall",type=float,default=0.50)
    args=parser.parse_args()
    samples,expected=observations("train",args.partial)
    print(json.dumps(dict(processed=len(samples),expected=expected,
                          complete=len(samples)==expected,**compare(samples,min_recall=args.min_recall)),indent=2))

