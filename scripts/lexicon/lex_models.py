"""Offline-only local inference. Cache by exact text and model."""
from pathlib import Path
import os,json,sqlite3
os.environ['RAYON_NUM_THREADS']='2'
import numpy as np
from tokenizers import Tokenizer
import onnxruntime as rt
root=Path("private/lex")
def texts(rows):
    for w in rows:
        a=w['audit']
        yield w['word']
        yield w['fa']
        yield from a.get('gloss',[])
        if w.get('definition'):yield w['word']+': '+w['definition']
        yield from w['examples']
        if w.get('phrase'):yield w['phrase']
        for s in w.get('senses',[]):
            if s.get("example"):yield s["example"]
        for pair in w.get("collocations",[]):yield from pair
        for num,user,s in a.get("usage",[]):yield s
        for phrase,num,user,s in a.get("chunks",[]):yield phrase;yield s
def infer(items,name="e5"):
    db=sqlite3.connect(root/(name+".sqlite"))
    db.execute("create table if not exists vectors(t text primary key,v blob)")
    cached={k:np.frombuffer(v,dtype=np.float32) for k,v in db.execute("select t,v from vectors")}
    missing=sorted(set(items)-cached.keys(),key=len)
    if not missing:return cached
    print(name,len(missing),flush=True)
    embed=name=="e5"
    tok=Tokenizer.from_file(str(root/("tokenizer.json" if embed else "cola.json")))
    tok.enable_padding(pad_id=tok.token_to_id("<pad>" if embed else "[PAD]") or 0)
    tok.enable_truncation(max_length=100)
    opt=rt.SessionOptions()
    opt.intra_op_num_threads=4
    opt.inter_op_num_threads=1
    model=rt.InferenceSession(str(root/("model.onnx" if embed else "cola.onnx")),opt,providers=['CPUExecutionProvider'])
    for i in range(0,len(missing),64):
        batch=missing[i:i+64]
        tokens=tok.encode_batch([("query: " if embed else "")+s for s in batch])
        ids=np.asarray([x.ids for x in tokens],dtype=np.int64)
        mask=np.asarray([x.attention_mask for x in tokens],dtype=np.int64)
        inputs=dict(input_ids=ids,attention_mask=mask,token_type_ids=np.zeros_like(ids))
        y=model.run(None,{k.name:inputs[k.name] for k in model.get_inputs()})[0]
        if embed:
            y=(y*mask[:,:,None]).sum(1)
            y/=np.linalg.norm(y,axis=1,keepdims=True)
        for t,v in zip(batch,y.astype(np.float32)):
            cached[t]=v
            db.execute("insert or replace into vectors values (?,?)",(t,v.tobytes()))
        if i%1024==0:db.commit();print(i,flush=True)
    db.commit()
    return cached
if __name__=="__main__":
    rows=json.loads((root/'baseline.json').read_text('utf8'))
    print(len(infer(texts(rows))))

