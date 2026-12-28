from collections import Counter, defaultdict
from pathlib import Path
import bz2, re, json, math

root = Path("private/lex")
vocab = json.loads((root / "merged.json").read_text("utf8"))
pos = {x["word"].lower(): x.get("pos") for x in vocab}
valid = set(pos)
stop = set(
    "tom mary boston john alice you're could should please don't this that those these their they them where why when who something everything anything someone things people every nothing other another enough such each have many must very like want know make well much does didn't need some only still i've never really always can't without wouldn't little next last there after before while were even under isn't more than just into with from going think being back been best said here what told your didn't might good time right will both about again tell went able come don't".split()
)
banned = re.compile(
    r"\b(?:rape|murder|kill|suicide|sex|porn|drunk|fuck|shit|bitch|idiot|stupid|naked|asshole|slut|bomb|terrorist|hate|nigger|dumb|ass|piss|gun|dead|died|damn|dick|nazi|hitler|hell|cock|putin|trump|tatoeba|sexually|breasts|nude|allah|bastard|drug|cocaine)\w*\b",
    re.I,
)
freq = Counter()
pairs = Counter()
samples = defaultdict(list)
examples = defaultdict(list)
for row in bz2.open(root / "tatoeba.bz2", "rt", encoding="utf8"):
    num, lang, line, author, *_ = row.rstrip().split("\t")
    if (
        not author
        or author == "\\N"
        or not 30 <= len(line) <= 118
        or not re.fullmatch(r"[A-Z][A-Za-z ,’'\-]+[.?]", line)
        or banned.search(line)
    ):
        continue
    tokens = line[:-1].lower().split()
    if not 6 <= len(tokens) <= 18:
        continue
    meta = (num, author, line)
    freq.update(tokens)
    for k in set(tokens) & valid:
        if len(examples[k]) < 12:
            examples[k].append(meta)
    for a, b in zip(tokens, tokens[1:]):
        if min(len(a), len(b)) < 3 or a in stop or b in stop or a == b:
            continue
        if (pos.get(a), pos.get(b)) not in (
            ("adjective", "noun"),
            ("verb", "noun"),
            ("noun", "noun"),
            ("adverb", "adjective"),
            ("adverb", "verb"),
        ):
            continue
        key = (a, b)
        pairs[key] += 1
        if len(samples[key]) < 4:
            samples[key].append(meta)
output = defaultdict(dict)
for k, rows in examples.items():
    seen = set()
    for num, author, line in sorted(
        rows,
        key=lambda x: (bool(re.search(r"\b(Tom|Mary)\b", x[2])), abs(len(x[2]) - 60)),
    ):
        if line.lower() in seen:
            continue
        seen.add(line.lower())
        output[k].setdefault("usage", []).append([num, author, line])
        if len(seen) >= 2:
            break
for (a, b), c in sorted(
    pairs.items(), key=lambda x: -(x[1] ** 2) / (freq[x[0][0]] * freq[x[0][1]])
):
    if (
        c < 3
        or len(set(y[2] for y in samples[a, b])) < 3
        or c * 200000 < freq[a] * freq[b]
    ):
        continue
    for term in (a, b):
        combos = output[term].setdefault("chunks", [])
        if len(combos) < 3:
            combos.append([a + " " + b, *samples[a, b][0]])
(root / "contexts.json").write_text(json.dumps(output, ensure_ascii=False), "utf8")
print(len(output), sum("chunks" in x for x in output.values()))
