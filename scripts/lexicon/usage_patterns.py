"""Extract contiguous grammatical units from the final examples. Verify occurrences independently."""
from collections import Counter,defaultdict
import json,re,sys
from pathlib import Path
from lex_corpora import sentences

root=Path("private/lex")
content={"ADJ","NOUN","ADV","VERB"}
def extract(doc,key):
    if not any(t.tag_ in {"VBZ","VBP","VBD","MD"} for t in doc):
        return
    for t in doc:
        h=t.head
        if key not in (t.lower_,h.lower_,t.lemma_.lower(),h.lemma_.lower()):
            continue
        if t.pos_ not in content or h.pos_ not in content:
            continue
        if any(x.lower_ in {"very","so","really","not","much","get","be","just","also","too","more","most","quite","as","how","less","well","even","rather","then","still","only","first","last","one","many","few","several","other","same","such","new","old","good","bad","next","now","own"} for x in (t,h)):
            continue
        if t.dep_ in ("amod","compound") and h.i==t.i+1 and h.pos_=="NOUN" and t.pos_ in ("ADJ","NOUN"):
            label="modifier"
        elif t.dep_=="dobj" and h.pos_=="VERB" and t.pos_=="NOUN" and t.i>h.i and t.i<=h.i+2 and all(x.lower_ in ("a","an","the") for x in doc[h.i+1:t.i]):
            label="object"
        elif t.dep_=="advmod" and abs(h.i-t.i)==1 and t.lower_.endswith("ly") and h.pos_ in ("VERB","ADJ"):
            label="adverb"
        else:
            continue
        chunk=doc[min(t.i,h.i):max(t.i,h.i)+1].text
        if re.fullmatch(r"[a-z]+(?: [a-z]+){1,2}",chunk):
            yield chunk,label

def collect(rows):
    sys.path.insert(0,str(root/"nlp"))
    import en_core_web_sm
    model=en_core_web_sm.load(disable=["ner"])
    texts=[(r,i,s) for r in rows for i,s in enumerate(r["examples"]) if s]
    result=defaultdict(list)
    for (r,i,s),doc in zip(texts,model.pipe((x[2] for x in texts),batch_size=96)):
        for pair,label in extract(doc,r["word"].lower()):
            if pair not in r["excluded"] and not any(x[0]==pair for x in result[r["word"]]):
                result[r["word"]].append([pair,i,label])
    return result

def verify(data):
    keys={x[0] for group in data.values() for x in group}
    counts={}
    for name in ("brown","reuters","tatoeba"):
        count=Counter()
        for text in sentences(name):
            words=re.findall(r"[a-z]+(?:[-'][a-z]+)*|[.,?!;:]",text.lower())
            matches=set()
            for i,k in enumerate(words):
                if i:matches.add(words[i-1]+" "+k)
                if i>1 and words[i-1] in {"the","a","an"}:matches.add(" ".join(words[i-2:i+1]))
            count.update(matches & keys)
        counts[name]=count
        print(name,len(count),flush=True)
    return counts

if __name__=="__main__":
    data=collect(json.loads((root/"current.json").read_text("utf8")))
    (root/"candidate-patterns.json").write_text(json.dumps(data),"utf8")
    print("candidate entries",len(data),flush=True)
    counts=verify(data)
    (root/"pattern-counts.json").write_text(json.dumps(counts),"utf8")
