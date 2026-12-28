import io,json,zipfile
import pytest
import server
from test_server import client
from fastapi import HTTPException

clip="a"*32+".webm"
def archive(body,files=None):
    data=io.BytesIO()
    with zipfile.ZipFile(data,"w") as z:
        z.writestr("academy.json",json.dumps(body))
        for name,raw in (files or {}).items():
            z.writestr(name,raw)
    return data.getvalue()

def upload(client,path,raw):
    return client.post("/api/"+path,files={"file":("academy.zip",raw)})

def test_full_study_archive(client):
    body=dict(done={"a":1},clips={"speech":clip},cards={"study":{"schedule":{"due":"2027-01-01"}}},
        personalWords=[dict(word="study",fa="مطالعه")],correctionLog=[{"category":"agreement"}],
        assessed={"speech":[dict(teacherMarks=[5,6,7,8],source=clip)]},checked={"lex:study":{"production":{"stage":4}}})
    raw=archive(body,{clip:b"recording"})
    response=upload(client,"preview-backup",raw)
    assert response.json()==dict(cards=1,lessons=1,errors=1,assessments=1,recordings=1)
    assert not list(server.record.iterdir())
    assert client.get("/api/state").json()["rev"]==0
    assert upload(client,"restore/0",raw).json()==1
    backup=client.get("/api/backup")
    assert backup.headers["cache-control"]=="no-store"
    assert list(server.record.iterdir())==[server.record/clip]
    assert client.delete("/api/clip/"+clip).is_success
    assert upload(client,"restore/1",backup.content).json()==2
    assert client.get("/api/state").json()["body"]==body
    assert client.get("/api/clip/"+clip).content==b"recording"

@pytest.mark.parametrize("data",[b"broken",archive({}),archive([]),archive(dict(done={},clips={"s":clip})),
    archive(dict(done={},cards=[])),archive(dict(done={}),{"bad.webm":b"bad"})])
def test_bad_archive_no_changes(client,data):
    for path in ["preview-backup","restore/0"]:
        assert upload(client,path,data).status_code==422
    assert not list(server.record.iterdir())
    assert client.get("/api/state").json()=={"rev":0,"body":{}}

def test_rollback(client,monkeypatch):
    raw=archive({"done":{}},{clip:b"clip"})
    assert upload(client,"restore/7",raw).status_code==409
    assert not list(server.record.iterdir())
    def conflict(_):
        raise HTTPException(409)
    monkeypatch.setattr(server,"save",conflict)
    assert upload(client,"restore/0",raw).status_code==409
    assert not list(server.record.iterdir())
    (server.record/clip).write_bytes(b"existing")
    assert upload(client,"restore/0",raw).status_code==422
    assert (server.record/clip).read_bytes()==b"existing"
