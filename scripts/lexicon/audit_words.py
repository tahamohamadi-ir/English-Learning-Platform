"""Cross-check the complete merged bank, keeping independent evidence distinct."""

from pathlib import Path
import json, re, csv, collections, unicodedata

root = Path("private/lex")


def read(name):
    return json.loads((root / name).read_text("utf8"))


def fa(s):
    s = unicodedata.normalize("NFKC", s).translate(str.maketrans("يكآ", "یکا"))
    return re.sub(r"[\s\u200c\u064b-\u065fـ]", "", s)


def meanings(s):
    return [
        t.strip()
        for t in re.split("[،؛,|/]", re.sub(r"\([^()]*\)|\[[^]]*\]", "", s))
        if re.fullmatch(r"[آ-ی\s\u200c]+", t) and 2 <= len(t.strip()) <= 60
    ]


def tokens(s):
    return set(re.findall("[a-z]+(?:[-'][a-z]+)*", s.lower()))


profiles = collections.defaultdict(dict)
for file in sorted((root / "levels").glob("*vocabulary*.csv")):
    for r in csv.DictReader(file.open(encoding="utf-8-sig")):
        for k in r["headword"].split("/"):
            pos = r["pos"]
            if pos in ("have-verb", "be-verb", "do-verb", "vern"):
                pos = "verb"
            if pos == "modal auxiliary":
                pos = "modal verb"
            profiles[k.strip().lower()].setdefault(pos, r["CEFR"])
import pymupdf

ox = {}
roles = {
    "adj.": "adjective",
    "adv.": "adverb",
    "v.": "verb",
    "n.": "noun",
    "prep.": "preposition",
    "det.": "determiner",
    "conj.": "conjunction",
    "pron.": "pronoun",
    "modal v.": "modal verb",
    "exclam.": "interjection",
}
for n in (3000, 5000):
    band = None
    for page in pymupdf.open(root / f"list{n}.pdf"):
        for line in page.get_text().splitlines():
            line = line.strip().lower().replace("\xa0", " ")
            if re.fullmatch("[abc][12]", line):
                band = line.upper()
                continue
            if not band or " " not in line:
                continue
            term, items = line.split(" ", 1)
            for item in items.split(","):
                role = roles.get(item.strip())
                if role:
                    ox.setdefault((term, role), (band, "Oxford " + str(n)))
dic = {}
for r in csv.DictReader(
    (root / "bilingual.tsv").open(encoding="utf-8-sig"), delimiter="\t"
):
    dic.setdefault(r["headword"].lower(), r["definition"])
fix = {}
for line in Path("data/word_fixes.txt").read_text("utf-8-sig").strip().splitlines():
    if not line.strip():continue
    k, pos, t, phrase, *examples = line.split("|")
    fix[k] = dict(pos=pos, fa=t, phrase=phrase, examples=examples)
pages = collections.defaultdict(dict)
for path in sorted(root.glob("*-*.txt")):
    name, n = path.stem.split("-")
    page = int(n)
    if name == "Cambridge" and (page < 6 or page > 175):
        continue
    for term in tokens(path.read_text("utf8")):
        if len(term) < 4:
            continue
        rank = 0 if name == "Cambridge" and page >= 170 else 1
        pages[term][name] = min((rank, page), pages[term].get(name, (9, 999)))
ctx = read("contexts.json")
report = {}
stats = collections.Counter()
log = []
for w in read("merged.json"):
    k = w["word"].lower()
    d = {}
    reference = dic.get(k, "")
    alternatives = meanings(reference)
    ranked=list(map(fa,alternatives[:4]))
    def position(s):
        return min([ranked.index(fa(v)) for v in meanings(s["fa"]) if fa(v) in ranked]+[99])
    best=position(w)
    if w.get('fromPack') and k not in fix and best>1:
        for i,sense in enumerate(w.get("senses",[])):
            rank=position(sense)
            if rank>=min(best,2) or not ((k,sense["pos"]) in ox or sense["pos"] in profiles[k]):continue
            if re.search(r'[\u0590-\u05ff\u0900-\u0fff\u0400-\u04ff\u4e00-\u9fff]',sense['fa']):continue
            if not re.search(r'\b'+re.escape(k)+r'(s|d|ed|ing|es)?\b',sense['example'],re.I):continue
            best=rank;d["preferred"]=i
    if "preferred" in d:
        stats["reordered"]+=1
    entry=fix.get(k,w) if "preferred" not in d else w["senses"][d["preferred"]]
    if k in ("pm","pass","grey","smith","plate","run","centre","fly","science","barber","affinity","north","south","bank","flat","flight","club","plant","current","capital","lead","base","college","charge"):
        d["topic"]={"pm":"time","pass":"school","grey":"quality","smith":"profession","plate":"food","run":"sport","centre":"place","fly":"travel","science":"science","barber":"profession","affinity":"relationship","north":"place","south":"place","bank":"money","flat":"home","flight":"travel","club":"society","plant":"plant","current":"time","capital":"money","lead":"action","base":"general","college":"school","charge":"money"}[k]
    if k in fix:
        d["fix"] = fix[k]
        stats["edited"] += 1
    pos = (
        entry.get("pos", "")
        .replace("uncountable noun", "noun")
        .replace("article", "determiner")
    )
    level = profiles[k].get(pos)
    if level:
        d["level"] = level
        d["profile"] = "CEFR-J" if level[0] != "C" else "Octanove"
        stats["pos"] += 1
    elif profiles[k]:
        d["other"] = profiles[k]
        if len(set(profiles[k].values())) == 1 and not pos:
            d["level"] = next(iter(profiles[k].values()))
            stats["headword"] += 1
    if (k, pos) in ox:
        new, source = ox[k, pos]
        if level and level != new:
            d["compare"] = [d["profile"], level]
            stats["disagree"] += 1
        if not level:
            stats["pos"] += 1
        stats["ox"] += 1
        d["level"] = new
        d["profile"] = source
    if d.get("level", w["level"]) != w["level"]:
        stats["changed"] += 1
    target = entry["fa"]
    hits = [m for m in meanings(target) if fa(m) in set(map(fa, alternatives))]
    if reference:
        stats["dictionary"] += 1
    if hits:
        d["match"] = hits[0]
        stats["overlap"] += 1
    elif reference:
        d["lookup"] = True
    if alternatives:
        d["gloss"] = list(dict.fromkeys(alternatives))[:4]
    refs = {name: v[1] for name, v in pages[k].items()}
    if refs:
        d["refs"] = refs
        stats["book"] += 1
        if any(x.startswith("Oxford") for x in refs):
            stats["Oxford"] += 1
    if k in ctx:
        corp = ctx[k]
        if corp.get("usage"):
            d["usage"] = corp["usage"]
            stats["usage"] += 1
            stats["sentences"] += len(d["usage"])
        if corp.get("chunks"):
            d["chunks"] = corp["chunks"]
            stats["chunks"] += 1
    log.append(
        [
            w["word"],
            pos,
            w["fa"],
            target,
            d.get("match", ""),
            bool(reference),
            w["level"],
            d.get("level", w["level"]),
            d.get("profile", "estimate"),
            len(refs),
        ]
    )
    report[w["word"]] = d
assert len(report) == 9168 and all(
    x.get("level", "A1") in ["A1", "A2", "B1", "B2", "C1", "C2"]
    for x in report.values()
)
with (root / "audit.csv").open("w", encoding="utf-8-sig", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(
        [
            "term",
            "pos",
            "before",
            "after",
            "shared gloss",
            "dictionary",
            "old level",
            "new level",
            "level source",
            "books",
        ]
    )
    writer.writerows(log)
Path("public/word-review.json").write_text(
    json.dumps(report, ensure_ascii=False, separators=(",", ":")), "utf8"
)
Path("public/review-credits.txt").write_text(
    """Level comparisons with Oxford University Press, The Oxford 3000 and 5000 by CEFR level.
https://www.oxfordlearnersdictionaries.com/external/pdf/wordlists/oxford-3000-5000/The_Oxford_3000_by_CEFR_level.pdf
https://www.oxfordlearnersdictionaries.com/external/pdf/wordlists/oxford-3000-5000/The_Oxford_5000_by_CEFR_level.pdf
Level annotations adapted from The CEFR-J Wordlist Version 1.5, Yukio Tono, Tokyo University of Foreign Studies, Tono Laboratory, http://www.cefr-j.org/download.html via https://github.com/openlanguageprofiles/olp-en-cefrj .
Octanove Labs C1/C2 v1.0 via the same repository. Adapted Octanove annotations are shared under CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/
English corpus sentences, with contributor names and IDs from https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences_detailed.tsv.bz2 . CC BY 2.0 FR https://creativecommons.org/licenses/by/2.0/fr/ . Adjacent pairs selected by frequency and grammatical pattern. Sentence links and author credits displayed with examples.
Oxford Word Skills 2nd edition official samples https://www.oup.es/oxford-word-skills-2nd-edition/ and private course books are indexed by occurrence only.
English-Persian Dictionary v3.1, abbreviated glosses for comparison. https://github.com/shahabahreini/English-Persian-Dictionary/releases/tag/v3.1.0
"""
    + (root / "bilingual-license").read_text("utf8"),
    "utf8",
)
print(
    stats,
    len(report),
    len({c[0] for d in report.values() for c in d.get("chunks", [])}),
)
