"""Reproducible second pass on the immutable first audit. No network calls."""
import csv,json,collections,re,os,sqlite3
from pathlib import Path
import numpy as np
import pymupdf
from sklearn.ensemble import ExtraTreesClassifier
from sklearn.model_selection import train_test_split
from lex_models import root,infer,texts
from lex_grammar import sentences
from lex_corpora import phrases
def read(n):return json.loads((root/n).read_text('utf8'))
rows=read("baseline.json")
by={w["word"]:w for w in rows}
patch={}
for line in Path('data/priority_terms.txt').read_text('utf-8-sig').splitlines():
    if not line:continue
    k,pos,t,p,*ex=line.split('|')
    assert k in by and len(ex)==2 and all(k in s.lower() for s in ex), k
    patch[k]=dict(pos=pos,fa=t,phrase=p,examples=ex)
def key(s):return re.sub(r"[\s\u200c\u064b-\u065fـ]","",s.translate(str.maketrans("آيك","ایک")))
def fa_words(s):return {key(t) for t in re.split("[،؛/,]",re.sub(r"\([^()]*\)","",s)) if len(key(t))>1}
def norms(s):return re.sub(r"[^a-z0-9' -]+","",s.lower()).strip()
levels=["A1","A2","B1","B2","C1","C2"]
def vocab():
    out={}
    for file in sorted((root/'levels').glob('*vocabulary*.csv')):
        for row in csv.DictReader(file.open(encoding='utf-8-sig')):
            for k in row['headword'].split('/'):
                out.setdefault((k.lower(),row['pos'].replace("modal auxiliary","modal verb")),(row['CEFR'],'CEFR-J' if file.name.startswith('cefr') else 'Octanove'))
    for src in ('3000','5000'):
        band=None
        for page in pymupdf.open(root/('list'+src+'.pdf')):
            for l in page.get_text().splitlines():
                l=l.strip()
                if l in levels:band=l;continue
                if not band:continue
                m=re.match(r"^([a-zA-Z'-]+)(?:\d)?(?: \([^)]+\))? (.*)$",l)
                if not m:continue
                for item in m[2].split(','):
                    tag={'adj.':'adjective','n.':'noun','v.':'verb','adv.':'adverb','prep.':'preposition','det.':'determiner','pron.':'pronoun','number':'number','modal v.':'modal verb','conj.':'conjunction'}.get(item.strip())
                    if tag:out[m[1].lower(),tag]=(band,"Oxford "+src)
    return out
def other_sources():
    phrases={}
    band=None
    for page in pymupdf.open(root/'phrases.pdf'):
        for line in page.get_text().splitlines():
            line=line.strip()
            if line in levels:band=line;continue
            if band and not line.endswith('?'):
                text=re.sub(r'\b(?:sb|sth|yourself)(?:/(?:sb|sth|yourself))*\b',' ',line.lower())
                phrase=" ".join(norms(text).split())
                if ' ' in phrase:phrases.setdefault(phrase,band)
    exams={}
    for exam in ["a2","b1"]:
        for n,page in enumerate(pymupdf.open(root/(exam+".pdf")),1):
            for l in page.get_text().lower().splitlines():
                m=re.fullmatch(r"([a-z' -]+) \(([^)]+)\)",l.strip())
                if m and len(m[2])<19:exams.setdefault(m[1].strip(),[exam.upper(),n])
    efl={}
    for r in csv.reader((root/'efl.tsv').open(encoding='utf8'),delimiter='\t'):
        if r[0]=='word':continue
        pos={"JJ":"adjective","NN":"noun","VB":"verb","RB":"adverb"}.get(r[1][:2])
        if pos:efl[r[0].lower(),pos]=[float(x) for x in r[2:7]]
    return phrases,exams,efl
def wiktionary():
    wiki=collections.defaultdict(dict)
    for line in (root/"persian.jsonl").open(encoding="utf8"):
        x=json.loads(line)
        if not re.fullmatch(r"[آ-ی\u200c\u064b-\u065f ]+",x["word"]):continue
        for s in x["senses"]:
            if set(s.get("tags",[]))&{"obsolete","archaic","vulgar","offensive","rare","form-of","slang"}:continue
            for gloss in s.get("glosses",[]):
                for piece in re.split("[,;]",gloss):
                    k=re.sub(r"^(?:to |an? |the )","",piece.strip().lower())
                    if k in by:wiki[k][key(x['word'])]=x['word']
    return wiki
def run():
    ox=vocab()
    ph,exam,efl=other_sources()
    wiki=wiktionary()
    freq=read("freq.json")
    assert len(freq)==3
    labels={}
    extras={}
    initial={w['word']:dict(w) for w in rows}
    numeric=set("one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million".split())
    for k,w in by.items():
        a=w['audit']
        if k in patch:w.update(patch[k],definition="")
        tag="number" if k in numeric else w.get('pos','')
        d=extras[k]={}
        if k in patch:d["edit"]=patch[k]
        if w['estimated'] or k in patch:
            label=ox.get((k,tag))
            if label:d['direct']=label
            elif k in ph:d['direct']=[ph[k],"Oxford Phrase List"]
            if k in exam:d["exam"]=exam[k]
            if (k,tag) in efl:
                vals=efl[k,tag]
                if max(vals)>0:d["peak"]=levels[int(np.argmax(vals))]
        else:labels[k]=levels.index(w['level'])
        if not a.get('match') or k in patch:
            common=fa_words(w['fa'])&wiki[k].keys()
            if common:d['wiki']=wiki[k][sorted(common)[0]]
            if k in patch:
                d['shared']=bool(fa_words(w['fa'])&{key(t) for t in a.get('gloss',[])})
    kinds=['noun','verb','adjective','adverb']
    def features(k):
        w=by[k]
        pos=w.get("pos","")
        vals=efl.get((k,pos),[0]*5)
        return [len(k),len(k.split()),len(re.findall("[aeiouy]+",k)),int(k.endswith(("tion","ism","ity","ment","ive","ous"))),*[int(pos==t) for t in kinds],*[np.log1p(src.get(k,0)) for src in freq.values()],*[np.log1p(v) for v in vals],int(k in exam),int(exam.get(k,[''])[0]=='A2')]
    words=list(by)
    X=np.asarray([features(k) for k in words])
    y=np.asarray([labels.get(k,-1) for k in words])
    train,test=train_test_split(np.flatnonzero(y>=0),test_size=.2,random_state=49,stratify=y[y>=0])
    model=ExtraTreesClassifier(n_estimators=130,min_samples_leaf=4,n_jobs=3,random_state=49)
    model.fit(X[train],y[train])
    delta=abs(model.predict(X[test])-y[test])
    print("held out",len(test),np.mean(delta==0),np.mean(delta<=1),flush=True)
    model.fit(X[y>=0],y[y>=0])
    probs=model.predict_proba(X)
    for k,pr in zip(words,probs):
        w=by[k];d=extras[k]
        if not initial[k]['estimated']:continue
        guess=levels[int(np.argmax(pr))]
        d['pred']=guess
        if d.get("direct"):continue
        # Exam lists indicate coverage, never an exact CEFR assignment.
        if k in exam and levels.index(w["level"])>levels.index(exam[k][0]) and guess<=exam[k][0] and w.get('pos') in kinds:
            d['estimate']=exam[k][0]
        elif d.get('peak')==guess and max(pr)>.46 and w['level']!=guess and w.get('pos') in kinds:
            d['estimate']=guess
    (root/'support.json').write_text(json.dumps(extras,ensure_ascii=False),'utf8')
    print(collections.Counter(y for d in extras.values() for y in d),flush=True)
if __name__=="__main__":run()
