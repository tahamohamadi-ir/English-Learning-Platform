"""Extract locally for offline comparisons. Do not serve sample responses."""
import json,re,pymupdf
from pathlib import Path
doc=pymupdf.open("private/reference-writing.pdf")
cases=[]
tasks=["Report school journeys by children aged 5–12 in 1990 and 2010. Compare key features. Approximate millions of trips per year, then vs now: car 4.5 to 11, walking 12.5 to 6, cycling 6 to 2, walking plus bus 6 to 3, bus 7 to 5.",
"The average standard of people's health is likely to decline in future. To what extent do you agree or disagree? Give reasons and examples."]
for i in range(1,5):
    raw=doc[i].get_text().strip()
    pre,comment=raw.split("Examiner comment",1)
    paragraphs=[]
    for block in doc[i].get_text("blocks"):
        b=" ".join(block[4].split())
        if b=="Examiner comment":break
        if not b or b.startswith(("Candidate Response","Sample Academic Writing")):continue
        paragraphs.append(b.removeprefix("WRITING TASK 2").strip())
    response="\n\n".join(paragraphs)
    assert response.split()==pre.split()[8+(3 if i==3 else 0):]
    assert "Band " not in response and "Candidate Response" not in response
    k=int(i>2)
    item=dict(kind=["report","essay"][k],task=tasks[k],answer=response)
    official=float(re.search(r"Band ([0-9.]+)",comment)[1])
    cases.append(dict(**item,score=official))
Path("private/marker-examples.json").write_text(json.dumps(cases),"utf8")
