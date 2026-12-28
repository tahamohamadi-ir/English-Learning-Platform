from pathlib import Path
import re, json, yaml

src = Path("D:/Project/tahamohamadi-website-courses/courses/english-language/chapters")
lessons = []
for path in sorted(src.glob("*.lmd")):
    for chunk in path.read_text("utf8").split("@@@ lesson\n")[1:]:
        meta = chunk.split("\n@@@")[0]
        d = yaml.safe_load(meta)
        for lang, t in zip(("fa", "en"), re.split(r"@@@ (?:fa|en)\n", chunk)[1:]):
            head, content = t.split("\n@@@\n", 1)
            parts = re.split(
                r"\x60\x60\x60quiz\s*\n(.*?)\x60\x60\x60", content, flags=re.S
            )
            blocks = []
            for i, p in enumerate(parts):
                if i % 2:
                    blocks.append(yaml.safe_load(p))
                else:
                    p = re.sub(
                        r"^:{3,}(\w+)?(?:\[(.*?)\])?.*$", r"\n**\2**", p, flags=re.M
                    ).replace("****", "")
                    p = re.sub(r":(?:fa|en)\[([^\]]+)\]", r"\1", p)
                    if p.strip():
                        blocks.append(p.strip())
            d[lang] = {**yaml.safe_load(head), "blocks": blocks}
        lessons.append(d)
print(
    len(lessons),
    [
        (
            l["slug"],
            [
                len([x for x in l[k]["blocks"] if isinstance(x, dict)])
                for k in ("en", "fa")
            ],
        )
        for l in lessons[:2]
    ],
)
print(lessons[-1].keys())
Path("private/course.json").write_text(json.dumps(lessons, ensure_ascii=False), "utf8")
