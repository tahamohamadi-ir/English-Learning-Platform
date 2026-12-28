"""Freeze local QA decisions, preserving the original bank and study history."""
from second_pass import *
from lex_corpora import words
import math
support=read("support.json")
original=read("baseline.json")
syntax=read("syntax.json")
freq=read('freq.json')
candidates=set(phrases(rows))
for k,w in patch.items():
    by[k].update(w,definition="")
    candidates.add(w['phrase'])
    by[k]["senses"]=[]
V=infer(list(texts(rows))+[s for w in rows for s in w['audit'].get('gloss',[])])
C=infer(sentences(rows),"cola")
def dot(a,b):return round(float(V[a]@V[b]),4)
def grammar(x):
    no,yes=C[x]
    return round(1/(1+math.exp(float(no-yes))),4)
def fragment(s):return not syntax[s][0] and grammar(s)<.37
def total(t):return sum(source.get(t,0) for source in freq.values())
def evidence(phrase):
    return sum(bool(src.get(phrase,0)) for src in freq.values())
def within(t,s):return " "+" ".join(words(t))+" " in " "+" ".join(words(s))+" "
blocked=set("fuck shit bitch whore cunt dick bastard asshole slut piss pussy porn fucker fucking bullshit crap damn nigger faggot motherfucker cock".split())
avoid=set()
avoid.update(["may god","may cause","may lead","how long"])
decisions={}
scores=[]
removed=set()
kept=set()
tested=set()
removed_ex=set()
for k,w in by.items():
    a=w['audit'];d=support[k]
    desc=k+': '+w['definition'] if w.get('definition') else k
    def sim(t):return round((dot(k,t)+dot(desc,t))/2,4)
    reference=w['fa']
    best=max(a.get('gloss',[]) or [reference],key=sim)
    delta=round(sim(best)-sim(reference),4)
    d['semantic']=sim(reference)
    if not a.get('match') and not d.get('wiki') and not d.get('edit') and not (w.get('core') or w.get('plus') or a.get('fix') or not w.get("fromPack")) and delta>.05:
        d['check']=True
    if d.get('estimate') and (k in ('exacerbate','subsidise','fifth') or (not d.get('exam') and total(k)<12)):
        d.pop('estimate')
    for s in w["examples"]:
        if fragment(s) and k not in patch:
            d['fragment']=True
    reason=None
    if k in patch and not w['estimated'] and not d.get("direct") and w['pos']!=next(t["pos"] for t in original if t["word"]==k):
        d['reset']=True
    if k in blocked or k=="sexy":reason='register'
    elif w.get("pos")=="proper noun" or k in "soviet khan sierra heather rand gamma sol meg phi sigma derrick pascal midi".split() or k in "georgia jimmy minnesota argentina madison benjamin collins marc neptune james paul johnson scott mike peter tom jack louis andrew peter trump wilson ben charles paul sam bob dick henry hillary davis harris taylor stephen parker johnny carter miller parker gilbert".split() or (w.get("fromPack") and w.get("estimated") and ((len(k)<3 and k not in ("no","pm")) or re.search(r"\b(?:[12]\d{3}-|born |United States (?:writer|actor|singer|general|author|artist|composer)|English (?:writer|actor|poet)|a state in the|a city in|a town in|a river in)",w.get("definition","")))):reason="reference"
    elif d.get('fragment') or d.get('check'):reason="review"
    if reason:d['hold']=reason
    to_remove=[]
    for phrase,num,user,s in a.get("chunks",[]):
        tested.add(phrase)
        # Bind the actual pair in the cited sentence. A raw adjacency is insufficient.
        if (phrase in avoid or not within(phrase,s) or phrase not in syntax[s][1] or grammar(s)<.4
            or (evidence(phrase)<2 and total(phrase)<7) or any(t in blocked for t in phrase.split())):
            to_remove.append(phrase);removed.add(phrase)
        else:kept.add(phrase)
    bad=set()
    for num,user,s in a.get("usage",[]):
        if fragment(s) or not within(k,s) or grammar(s)<.15:
            bad.add(num);removed_ex.add(num)
    if bad:d['dropExamples']=sorted(bad)
    if to_remove:d['dropPairs']=to_remove
    badSenses=[i for i,x in enumerate(w.get('senses',[])) if x.get('example') and fragment(x['example'])]
    if badSenses:d['dropSenses']=badSenses
    badPairs=[i for i,(p,s) in enumerate(w.get('collocations',[])) if fragment(s)]
    if badPairs:d['dropOriginal']=badPairs
    if k in patch:
        d['edit']=patch[k]
        d['dropSenses']=[]
    decisions[k]=d
    old=original[len(scores)]
    shared=(d.get("shared") if k in patch else bool(a.get("match"))) or bool(d.get("wiki"))
    scores.append([k,w['level'],d.get('direct',[''])[0] or d.get('estimate',w['level']),'estimate' if d.get('reset') else d.get('direct',['',a.get('profile','estimate')])[1],d.get('pred',''),d.get('peak',''),d.get('exam',[''])[0],reference,d.get('wiki',''),d['semantic'],best,delta,reason or '',int(k in patch),int(old['estimated']),int(not old['audit'].get('match')),int(shared)])
def csvout(file,cols,data):
    with (root/file).open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f);writer.writerow(cols);writer.writerows(data)
csvout("lex-review.csv",["term","previous level","level","reference","classifier","EFLLex peak","Cambridge exam","Persian","Wiktionary match","E5 similarity","comparison only","gap","exclude from new","edited","previously estimated","previously unmatched","shared gloss after review"],scores)
csvout("sentences.csv",["sentence","CoLA","finite verb signal","flag"],((s,grammar(s),syntax[s][0],fragment(s)) for s in sorted(C)))
csvout("pairs.csv",["phrase","Brown","Reuters","Tatoeba","corpus suggestion"],([t]+[freq[n].get(t,0) for n in ('brown','reuters','tatoeba')]+['kept' if t in kept else 'filtered' if t in removed else 'curated'] for t in sorted(candidates) if len(words(t))>1))
print(len(scores),len(C),len(tested),len(kept),len(removed_ex),collections.Counter(d.get('hold') for d in support.values()))
print(collections.Counter(y for d in support.values() for y in d))
print('levels changed',sum(r[1]!=r[2] for r in scores),'resolved',sum(w['estimated'] and 'direct' in support[w['word']] for w in rows))
print('direct losses',[(k,w['pos']) for k,w in by.items() if not w['estimated'] and k in patch and not support[k].get('direct')])
Path("public/local-review.json").write_text(json.dumps(decisions,ensure_ascii=False,separators=(',',':')),'utf8')
