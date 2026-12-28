from fastapi.testclient import TestClient
import server, pytest
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool


@pytest.fixture
def client(monkeypatch, tmp_path):
    db = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    with db.begin() as c:
        c.exec_driver_sql(
            "create table progress(id INTEGER PRIMARY KEY, rev INTEGER, body TEXT)"
        )
        c.exec_driver_sql("insert into progress values (1,0,'{}')")
    monkeypatch.setattr(server, "db", db)
    monkeypatch.setattr(server, "record", tmp_path)
    return TestClient(server.app, base_url=server.origin)


def test_restore_and_conflict(client):
    body = {"done": {"a": 1}, "draft": {"writing": "Version 1"}}
    save = lambda v, b: client.put("/api/state", json={"rev": v, "body": b})
    assert save(0, body).status_code == 200
    assert save(0, {}).status_code == 409
    clip = client.post("/api/upload", files={"file": ("a.webm", b"example")}).json()
    backup = client.get("/api/backup").content
    assert client.delete("/api/clip/" + clip).is_success
    assert save(1, {}).is_success
    assert client.post(
        "/api/restore/2", files={"file": ("academy.zip", backup)}
    ).is_success
    assert client.get("/api/state").json()["body"] == body
    assert client.get("/api/clip/" + clip).content == b"example"


def test_no_fallback(client, monkeypatch):
    calls = []

    def fail(self, url, **kw):
        calls.append(url)
        raise TimeoutError

    monkeypatch.setattr(server.httpx.Client, "post", fail)
    assert (
        client.request(
            "POST",
            "/api/tutor",
            json=dict(mode="local", model="qwen3.5:4b", answer="hi", task="test"),
        ).status_code
        == 503
    )
    assert calls == ["http://127.0.0.1:18337/api/chat"]


def test_access_and_cards(client):
    assert (
        client.get("/api/state", headers={"Origin": "https://example.com"}).status_code
        == 403
    )
    card = client.post("/api/review/3", json={}).json()
    assert client.post("/api/review/4", json=card).json()["card_id"] == card["card_id"]
    assert (
        client.get("/api/audio/1", headers={"Range": "bytes=0-1000"}).status_code == 206
    )

@pytest.mark.parametrize('voice',['US female','GB female','GB male','US male'])
def test_local_voice_and_fluency(client,voice):
    r=client.post('/api/pronounce',json={'voice':voice,'text':'Last Saturday I visited the library and borrowed three English books about the history of the city.'})
    assert r.status_code==200 and r.content.startswith(b'RIFF') and len(r.content)>40000
    name=client.post('/api/upload',files={'file':('a.wav',r.content)}).json()
    stats=client.post('/api/fluency/'+name).json()
    assert stats['words']>=10 and stats['seconds']>1
    assert 'library' in stats['text'].lower()

def test_paid_consent(client,monkeypatch):
    import speech_api
    calls=[]
    def fake(self,url,**kw):
        calls.append(url)
        return httpx.Response(200,content=b'audio',request=httpx.Request('POST',url))
    import httpx
    monkeypatch.setattr(speech_api.keyring,'get_password',lambda *_:'mock')
    monkeypatch.setattr(httpx.Client,'post',fake)
    data=dict(voice='nova',text='practice',mode='paid')
    assert client.request('POST','/api/pronounce',json=data).status_code==403
    assert not calls
    assert client.request('POST','/api/pronounce',json=dict(**data,consent=True)).content==b'audio'
    assert calls==['https://api.openai.com/v1/audio/speech']


def test_health_endpoint(client, monkeypatch):
    monkeypatch.setattr(
        server.ai_providers,
        "provider_status",
        lambda: {
            "openai": False,
            "gemini": False,
            "openrouter": False,
            "opencode": False,
            "custom": False,
            "customUrl": "",
        },
    )
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    for key in ("server", "port", "ollama", "ollamaModels", "tts", "phones", "providers"):
        assert key in body
    assert body["server"] is True
    assert isinstance(body["ollama"], bool)
    assert isinstance(body["ollamaModels"], list)
    assert body["tts"] in ("kokoro", "piper")
    assert isinstance(body["phones"], bool)
    assert body["providers"]["openai"] is False

def test_phone(client,monkeypatch):
    import time
    monkeypatch.setattr(server,'lan',True)
    monkeypatch.setattr(server,'pin','demo')
    monkeypatch.setattr(server,'expires',time.time()+300)
    monkeypatch.setattr(server,'origin','https://testserver')
    phone=TestClient(server.app,base_url=server.origin)
    assert 'Pairing code' in phone.get('/').text
    assert phone.post('/pair',data={'code':'bad'}).status_code==403
    assert phone.post('/pair',data={'code':'demo'},follow_redirects=False).status_code==303
    assert phone.get('/api/state').json()['rev']==0
    assert phone.post('/api/key',json={'key':'test'}).status_code==403
    assert phone.post('/pair',data={'code':'demo'}).status_code==403

