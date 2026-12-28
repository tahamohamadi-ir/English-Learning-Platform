"""Local sentence parser, no browser or network calls."""
import json,sys,sqlite3
from pathlib import Path
root=Path("private/lex")
sys.path.insert(0,str(root/"nlp"))
import en_core_web_sm
model=en_core_web_sm.load(disable=["ner","lemmatizer"])
db=sqlite3.connect(root/"cola.sqlite")
targets=[x[0] for x in db.execute('select t from vectors')]
db.close()
out=root/"syntax.json"
cache=json.loads(out.read_text("utf8")) if out.exists() else {}
missing=[x for x in targets if x not in cache]
print(len(missing),flush=True)
for i,doc in enumerate(model.pipe(missing,batch_size=128)):
    pairs=[]
    for a,b in zip(doc,doc[1:]):
        if a.head==b or b.head==a:pairs.append(a.lower_+' '+b.lower_)
    cache[doc.text]=[any(t.tag_ in ("VBZ","VBP","VBD","MD") or t.dep_=="ROOT" and t.tag_=="VB" for t in doc),pairs]
    if i%5000==0:print(i,flush=True)
out.write_text(json.dumps(cache,ensure_ascii=False),"utf8")
