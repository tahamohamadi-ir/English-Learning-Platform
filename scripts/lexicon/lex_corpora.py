from pathlib import Path
import bz2,re,csv,zipfile,collections,json
root=Path("private/lex")
def sentences(name):
    if name=="tatoeba":
        for line in bz2.open(root/'tatoeba.bz2','rt',encoding='utf8'):
            yield line.split('\t')[2]
        return
    with zipfile.ZipFile(root/(name+".zip")) as f:
        for path in f.namelist():
            if name=="brown" and re.fullmatch("brown/c[a-z][0-9]+",path):
                for line in f.read(path).decode('latin1').splitlines():yield ' '.join(x.rsplit('/',1)[0] for x in line.split())
            elif name=="reuters" and re.fullmatch("reuters/(test|training)/[0-9]+",path):
                yield from re.split(r'[.!?]',f.read(path).decode('latin1'))
def words(s):return re.findall("[a-z]+(?:[-'][a-z]+)*",s.lower())
def phrases(rows):
    for w in rows:
        yield w['word']
        if w.get('phrase'):yield w['phrase']
        for pair in w.get("collocations",[]):yield pair[0]
        for pair in w['audit'].get("chunks",[]):yield pair[0]
    for f,i in [('data/priority_terms.txt',3),('data/bookCombinations.txt',1)]:
        for line in Path(f).read_text('utf-8-sig').splitlines():
            if line:yield line.split('|')[i]
if __name__=="__main__":
    lookup=collections.defaultdict(dict)
    for t in phrases(json.loads((root/'baseline.json').read_text('utf8'))):
        keys=words(t)
        if keys:lookup[keys[0]][tuple(keys)]=t
    sizes={k:sorted(set(map(len,v))) for k,v in lookup.items()}
    result={}
    for name in ['brown','reuters','tatoeba']:
        counts=collections.Counter()
        for text in sentences(name):
            ts=words(text)
            for i,k in enumerate(ts):
                if k not in sizes:continue
                for n in sizes[k]:
                    if i+n<=len(ts) and (t:=lookup[k].get(tuple(ts[i:i+n]))):counts[t]+=1
        result[name]=counts
        print(name,len(counts),flush=True)
        (root/'freq.json').write_text(json.dumps(result),'utf8')
