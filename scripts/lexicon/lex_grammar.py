from lex_models import root, infer, json
def sentences(rows):
    for w in rows:
        yield from w["examples"]
        for s in w.get("senses",[]):
            if s.get("example"):yield s["example"]
        for pair in w.get("collocations",[]):yield pair[1]
        for x in w['audit'].get("usage",[])+w['audit'].get("chunks",[]):yield x[-1]
    for f in ["data/bookCombinations.txt","data/word_fixes.txt"]:
        for line in (root.parent.parent/f).read_text('utf-8-sig').splitlines():
            if line:yield line.split('|')[-1]
if __name__=="__main__":
    print(len(infer(sentences(json.loads((root/'baseline.json').read_text('utf8'))),"cola")))

