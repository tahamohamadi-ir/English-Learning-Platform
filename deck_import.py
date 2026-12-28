"""Read local note fields only. Never unpack media or execute card templates."""
import csv
import html
import io
import re
import sqlite3
import zipfile
from contextlib import closing
from pathlib import Path
from fastapi import APIRouter, UploadFile, HTTPException

router = APIRouter()
MAX = 32 * 1024**2
LIMIT = 5000


def notes(data):
    import zstandard
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        name = next((x for x in ("collection.anki21b", "collection.anki21", "collection.anki2")
                     if x in archive.namelist()), None)
        if not name or archive.getinfo(name).file_size > MAX:
            raise ValueError
        with archive.open(name) as stream:
            if name.endswith("b"):
                with zstandard.ZstdDecompressor(max_window_size=32768).stream_reader(stream) as reader:
                    raw = reader.read(MAX + 1)
            else:
                raw = stream.read(MAX + 1)
    if len(raw) > MAX or not raw.startswith(b"SQLite format 3\0"):
        raise ValueError
    with closing(sqlite3.connect(":memory:")) as db:
        db.deserialize(raw)
        db.execute("PRAGMA trusted_schema=OFF")
        db.execute("PRAGMA query_only=ON")
        db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 1024*1024)
        ticks = iter(range(5000))
        db.set_progress_handler(lambda: next(ticks, None) is None, 1000)
        if not db.execute("SELECT 1 FROM sqlite_schema WHERE name='notes' AND type='table' AND sql LIKE 'CREATE TABLE %'").fetchone():
            raise ValueError
        for (fields,) in db.execute("SELECT flds FROM notes LIMIT 5001"):
            yield fields.split("\x1f")


def text_rows(data, ext):
    stream = io.StringIO(data.decode("utf-8-sig"), newline="")
    sep = "\t" if ext == ".tsv" else None
    while True:
        pos = stream.tell()
        line = stream.readline()
        if not line.startswith("#"):
            stream.seek(pos)
            break
        if line.lower().startswith("#separator:"):
            sep = {"tab":"\t","comma":",","semicolon":";","pipe":"|"}.get(line.split(":",1)[1].strip().lower())
    if not sep:
        try:
            sep = csv.Sniffer().sniff(line, delimiters="\t,;|").delimiter
        except csv.Error:
            sep = ","
    yield from csv.reader(stream, delimiter=sep, strict=True)


def clean(field):
    value = re.sub(r"(?is)<(script|style)\b[^>]*>.*?</\1>"," ",field)
    value = re.sub(r"(?i)<[^>]+>|\[sound:[^\]]*\]", " ", value)
    return " ".join(html.unescape(value).split())


def preview(data, ext):
    source = notes(data) if ext == ".apkg" else text_rows(data, ext)
    rows = []
    size = 0
    for row in source:
        if not row:
            continue
        size += sum(map(len,row))
        if len(rows) >= LIMIT or len(row)>64 or size>3000000:
            raise ValueError
        rows.append([clean(x) for x in row])
    if not rows or max(map(len,rows))<2:
        raise ValueError
    return rows


@router.post("/api/deck-preview")
def deck_preview(file: UploadFile):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in (".apkg",".csv",".txt",".tsv"):
        raise HTTPException(422,"Choose an Anki package or UTF-8 CSV/TSV file.")
    data = file.file.read(MAX+1)
    if len(data)>MAX:
        raise HTTPException(413,"File exceeds 32 MiB.")
    try:
        return preview(data,ext)
    except Exception as exc:
        raise HTTPException(422,"Cannot read notes. Use up to 5,000 rows with at least two fields, or export as UTF-8 TSV.") from exc
