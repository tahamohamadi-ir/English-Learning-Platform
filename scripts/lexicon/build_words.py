"""Build the offline vocabulary pack. See WORD_SOURCES.md for inputs."""

import json, re, tarfile, sys, collections, hashlib
from pathlib import Path

src, wn, cue = map(Path, sys.argv[1:4])
out = Path("public")


def read(name):
    return json.loads((src / "data/json" / f"{name}.json").read_text("utf8"))


def normal(s):
    return re.sub(r"\W+", " ", s.lower()).strip()


def unique(seq):
    return list(dict.fromkeys(seq))


with tarfile.open(wn) as archive:
    groups = {}
    gloss = {}
    links = {}
    for file, part in [("noun", "n"), ("verb", "v"), ("adj", "a"), ("adv", "r")]:
        lines = (
            archive.extractfile("dict/data." + file).read().decode("utf8").splitlines()
        )
        notice = "\n".join(re.sub(r"^ +\d+ ?", "", l) for l in lines[:29])
        for line in lines:
            if not line or line.startswith(" "):
                continue
            data, desc = line.split("|", 1)
            fields = data.split()
            ref = (part, fields[0])
            n = int(fields[3], 16)
            words = [
                re.sub(r"\((a|p|ip)\)$", "", x).replace("_", " ")
                for x in fields[4 : 4 + 2 * n : 2]
            ]
            groups[ref] = words
            i = 4 + 2 * n
            ptr = []
            for j in range(i + 1, i + 1 + int(fields[i]) * 4, 4):
                rel, offset, pos, code = fields[j : j + 4]
                if rel in ("!", "+"):
                    ptr.append(
                        (
                            rel,
                            (pos, offset),
                            int(code[:2], 16) - 1,
                            int(code[2:], 16) - 1,
                        )
                    )
            if ptr:
                links[ref] = ptr
            for word in words:
                gloss[(word, part, normal(desc.split('; "')[0]))] = ref
license_text = (
    "Summit offline vocabulary. Filtered, merged and adapted from the following datasets.\n\nOpenjam https://github.com/amirj4m/openjam (5722cbe373d8207b3c62a12621ab4a4b95cb9de6)\n"
    + (src / "LICENSE").read_text("utf8")
    + "\n\nhttps://wordnet.princeton.edu/\n"
    + notice
    + "\n\nEnglishCue (2026). English collocations dataset. https://englishcue.app/datasets/english-collocations\nLicensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\nSelected examples and collocations grouped by headword and cross-indexed.\n"
)
(out / "vocabulary-credits.txt").write_text(license_text, "utf8")
translations = {r["sense_id"]: r["meaning"] for r in read("translations_fa")}
ipa = {r["word_id"]: r["ipa"] for r in read("phonetics")}
tags = {r["id"]: r["slug"] for r in read("categories")}
cats = collections.defaultdict(list)
for r in read("word_categories"):
    cats[r["word_id"]].append(tags[r["category_id"]])
forms = collections.defaultdict(list)
for r in read("word_forms"):
    forms[r["word_id"]].append(r["form"])
raw = read("words_en")
known = {w["english"] for w in raw}
academic = set(Path("data/academic-terms.txt").read_text("utf-8-sig").split())
coll = collections.defaultdict(list)
for r in json.loads(cue.read_text("utf8"))["data"]:
    for key in unique([r["headword"]] + re.findall("[a-z]+", r["collocation"])):
        if key == r["headword"] or (
            len(key) >= 4
            and key
            not in (
                "your",
                "some",
                "with",
                "from",
                "into",
                "about",
                "something",
                "someone",
                "down",
                "over",
                "away",
                "their",
            )
        ):
            coll[key].append([r["collocation"], r["example"]])


def clean(s):
    return re.sub(r"\s+", " ", s).strip()


def safe(x):
    return bool(re.fullmatch("[a-z][a-z -]{1,34}", x)) and (x in known or " " in x)


def fields(w):
    result = []
    word = w["english"]
    if (
        not re.fullmatch(r"[a-z]+(?:[-'][a-z]+)*", word)
        or len(word) < 2
        or word in ("constructor", "prototype", "undefined", "null")
    ):
        return []
    for s in w["senses"]:
        pos = s["part_of_speech"]
        text = clean(s.get("example_en") or "")
        desc = clean(s["definition_en"])
        fa = clean(translations.get(s["id"]) or "")
        if (
            not re.search("[آ-ی]", fa)
            or len(fa) > 125
            or len(text.split()) < 5
            or not re.search("[a-z]", text)
            or not re.search(r"[.!?]$", text)
        ):
            continue
        if not re.search(
            r"\b" + re.escape(word[: max(3, len(word) - 2)]) + r"[a-z]*\b", text, re.I
        ) and not any(
            re.search(r"\b" + re.escape(x) + r"\b", text, re.I) for x in forms[w["id"]]
        ):
            continue
        if re.search(
            r"(born in \d|^\d|^\(slang\)|\b(obscene|vulgar|derogatory|offensive|genus|pornographic)\b)",
            desc,
            re.I,
        ):
            continue
        if (
            word not in academic
            and w["level_source"] == "frequency"
            and re.search(r"\b" + word.capitalize() + r"\b", text[1:])
        ):
            continue
        tag = {"noun": "n", "verb": "v", "adjective": "a", "adverb": "r"}.get(pos)
        ref = gloss.get((word, tag, normal(desc)))
        related = collections.defaultdict(list)
        if ref:
            related["syn"] = [x for x in groups[ref] if x != word and safe(x)]
            for rel, target, i, j in links.get(ref, []):
                if i >= 0 and groups[ref][i] == word and target in groups and j >= 0:
                    val = groups[target][j]
                    if safe(val) and val != word:
                        related["ant" if rel == "!" else "family"].append(val)
        result.append(
            dict(
                fa=fa,
                definition=desc,
                pos=pos,
                example=text[0].upper() + text[1:],
                **{k: ", ".join(unique(v)[:4]) for k, v in related.items() if v},
            )
        )
    return result


pack = []
for w in raw:
    word = w["english"]
    level = w["level"]
    topics = cats[w["id"]]
    if (
        level == "C2"
        and word not in academic
        and not (
            set(topics)
            & {
                "science",
                "technology",
                "health",
                "school",
                "nature",
                "money",
                "work",
                "society",
            }
            and w["frequency_rank"] < 19000
        )
    ):
        continue
    senses = fields(w)
    if not senses:
        continue
    record = dict(
        word=word,
        level=level,
        topics=topics or ["general"],
        senses=senses,
        ipa=ipa.get(w["id"]),
        forms=unique(forms[w["id"]])[:6],
        collocations=coll.get(word, [])[:30],
    )
    if w["level_source"] == "frequency":
        record["estimated"] = True
    if word in academic:
        record["academic"] = True
    pack.append({k: v for k, v in record.items() if v})
for row in read("expressions"):
    s = row["senses"][0]
    fa = s["translations"][0]["meaning"]
    if re.search("[آ-ی]", fa) and s["example_en"]:
        pack.append(
            dict(
                word=row["english"],
                level=row["level"],
                topics=["expressions"],
                senses=[
                    dict(
                        pos="expression",
                        definition=s["definition_en"],
                        example=s["example_en"],
                        fa=fa,
                    )
                ],
            )
        )
assert len(pack) > 4000
path = out / "english-lexicon.json"
path.write_text(json.dumps(pack, ensure_ascii=False, separators=(",", ":")), "utf8")
print(len(pack), collections.Counter(r["level"] for r in pack))
print(
    {
        k: sum(any(k in s for s in r["senses"]) for r in pack)
        for k in ("syn", "ant", "family")
    }
)
print(
    "Academic",
    sum("academic" in w for w in pack),
    "collocations",
    len(set(c[0] for w in pack for c in w.get("collocations", []))),
    "bytes",
    path.stat().st_size,
)
print(
    "Sources", [(p.name, hashlib.sha256(p.read_bytes()).hexdigest()) for p in (wn, cue)]
)
