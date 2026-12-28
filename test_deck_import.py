import io
import sqlite3
import zipfile
import pytest
import zstandard
from test_server import client
from deck_import import preview


def package(name):
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE notes (id INTEGER PRIMARY KEY, flds TEXT)")
    db.execute("INSERT INTO notes VALUES(1,?)", ("<b>test</b>\x1fآزمون[sound:test.wav]\x1fA &amp; B",))
    raw = db.serialize()
    db.close()
    out = io.BytesIO()
    with zipfile.ZipFile(out,"w") as archive:
        if name.endswith("b"):
            archive.writestr("collection.anki2",b"old")
            raw = zstandard.ZstdCompressor().compress(raw)
        archive.writestr(name,raw)
    return out.getvalue()


@pytest.mark.parametrize("name",["collection.anki2","collection.anki21","collection.anki21b"])
def test_packages(client,name):
    r=client.post("/api/deck-preview",files={"file":("a.apkg",package(name))})
    assert r.json()==[["test","آزمون","A & B"]]


def test_fields():
    assert preview('#separator:tab\n#html:true\nhello\tسلام\n'.encode(),".txt")==[["hello","سلام"]]
    assert preview('\ufeff"a,b","c\nd"\r\n'.encode(),".csv")==[["a,b","c d"]]


@pytest.mark.parametrize("filename,raw",[("data.apkg",b"bad"),("file.exe",b"a,b"),("cards.csv",b"bad"),("cards.tsv",b"a\tb\n"*5001)])
def test_bad_files(client,filename,raw):
    assert client.post("/api/deck-preview",files={"file":(filename,raw)}).status_code==422
