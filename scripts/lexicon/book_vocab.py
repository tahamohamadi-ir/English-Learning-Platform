import os

os.environ["OMP_THREAD_LIMIT"] = "1"
from pathlib import Path
import pymupdf as pdf
from PIL import Image
from tesserocr import PyTessBaseAPI
from concurrent.futures import ProcessPoolExecutor

root = Path("private/lex")


def pages(job):
    path, name, ids = job
    with (
        pdf.open(path) as book,
        PyTessBaseAPI(path=str(root.resolve()), lang="eng") as api,
    ):
        for i in ids:
            dst = root / f"{name}-{i + 1}.txt"
            if dst.exists():
                continue
            page = book[i]
            z = 1240 / page.rect.width
            p = page.get_pixmap(matrix=pdf.Matrix(z, z), colorspace=pdf.csGRAY)
            api.SetImage(Image.frombytes("L", (p.width, p.height), p.samples))
            dst.write_text(api.GetUTF8Text(), encoding="utf8")


if __name__ == "__main__":
    jobs = []
    for pat, name in [
        ("Vocabulary*", "Cambridge"),
        ("Collins-Reading*", "Reading"),
        ("Collins-Writing*", "Writing"),
        ("Collins-Speaking*", "Speaking"),
    ]:
        path = next(Path("../Books").rglob(pat + ".pdf"))
        n = len(pdf.open(path))
        rng = (
            list(range(n - 1, 2, -1)) if name == "Cambridge" else list(range(5, 95, 5))
        )
        for i in range(3):
            jobs.append((path, name, rng[i::3]))
    with ProcessPoolExecutor(4) as pool:
        list(pool.map(pages, jobs))
