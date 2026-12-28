from pathlib import Path
import json, re, yaml

p = Path("private/course.json")
course = json.loads(p.read_text("utf8"))
for lesson in course:
    for lang in ["fa", "en"]:
        side = lesson[lang]
        side["cards"] = []

        def transform(m):
            tp = m[1]
            data = yaml.safe_load(m[2])
            if tp == "cards":
                side["cards"].extend(data)
                return ""
            if tp == "conceptmap":
                labels = {x["id"]: x["label"] for x in data["nodes"]}
                return "\n".join(
                    "- " + labels[a] + " → " + labels[b] for a, b, *_ in data["edges"]
                )
            return "> " + data.get("caption", "") + " " + data.get("alt", "")

        side["blocks"] = [
            re.sub(r"\x60{3}(\w+)\n(.*?)\x60{3}", transform, x, flags=re.S)
            if isinstance(x, str)
            else x
            for x in side["blocks"]
        ]
    translations = {a["id"]: a for a in lesson["fa"]["blocks"] if isinstance(a, dict)}
    for q in lesson["en"]["blocks"]:
        if isinstance(q, dict):
            assert q["id"] in translations
            assert translations[q["id"]]["type"]
print("cards:", sum(len(l["en"]["cards"]) for l in course))
p.write_text(json.dumps(course, ensure_ascii=False), "utf8")
