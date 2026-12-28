from local_port import service_url
"""Run with system Python + PyMuPDF and the official public sample PDF, against local Summit."""
import argparse,json,re,urllib.request
import pymupdf
parser=argparse.ArgumentParser()
parser.add_argument("pdf")
parser.add_argument("model",nargs="?",default="qwen3.5:4b")
parser.add_argument("--paid",action="store_true")
parser.add_argument("--dry-run",action="store_true")
args=parser.parse_args()
doc=pymupdf.open(args.pdf)
errors=[]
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
    item=dict(kind=["report","essay"][k],model=args.model,mode="paid" if args.paid else "local",task=tasks[k],answer=response)
    official=float(re.search(r"Band ([0-9.]+)",comment)[1])
    if args.dry_run:
        print(i, item["kind"], len(response.split()), official)
        continue
    if args.paid:
        if input(f"Send official sample {i} to {args.model} for paid scoring? Type YES: ")!="YES":
            continue
        item["consent"]=True
    req=urllib.request.Request(service_url()+"/api/assess",data=json.dumps(item).encode(),headers={"Content-Type":"application/json"})
    try:
        with urllib.request.urlopen(req,timeout=400) as r:
            result=json.load(r)
        score=int(result["average"]*2+.5)/2
        errors.append(score-official)
        print(i,result["model"],result["calibration"]["version"],"official",official,"estimate",score,[m["band"] for m in result["marks"]],flush=True)
    except urllib.error.HTTPError as e:print(i,e.code,e.read()[:180],flush=True)
if not args.dry_run:
    if len(errors)!=4:raise SystemExit("Incomplete benchmark. No aggregate calculated.")
    print("In-sample only. MAE",sum(map(abs,errors))/4,"bias",sum(errors)/4,"max",max(map(abs,errors)))

