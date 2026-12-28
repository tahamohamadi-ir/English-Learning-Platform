"""Local-only OCR of the handwritten areas of IELTS Academic sample tasks 2023."""
import base64,json,urllib.request
from pathlib import Path
import pymupdf as pdf

def extract(page):
    boxes=[pdf.Rect(x["bbox"]) for x in page.get_image_info() if x["bbox"][0]>35]
    rect=boxes[0]
    for b in boxes[1:]:
        rect |= b
    assert rect.y0>50 and rect.width>300
    pix=page.get_pixmap(clip=rect,matrix=pdf.Matrix(1.65,1.65))
    body=dict(model="glm-ocr:latest",stream=False,prompt="Text Recognition:",images=[base64.b64encode(pix.tobytes("png")).decode()],options=dict(temperature=0,num_predict=1000,num_gpu=0,num_thread=5))
    req=urllib.request.Request("http://127.0.0.1:18337/api/generate",json.dumps(body).encode(),headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=600) as r:
        out=json.load(r)
    assert out["done_reason"]=="stop"
    return out["response"].strip()

if __name__=="__main__":
    d=pdf.open("private/holdout.pdf")
    for n in [9,10,11,12,13,14,16,18,19,20,21,22,23,25,26]:
        path=Path(f"private/ocr-{n}.txt")
        if path.exists():continue
        txt=extract(d[n-1])
        print(n,len(txt.split()),flush=True)
        path.write_text(txt,"utf8")
