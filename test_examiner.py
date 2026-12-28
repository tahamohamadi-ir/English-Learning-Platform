import json
import pytest,httpx
import numpy as np
from test_server import client
import examiner
from acoustics import alignment

body=dict(model="qwen3.5:4b",kind="essay",task="Should public transport be free?",answer="Free travel can reduce traffic around schools. In the long run the policy may also affect people who normally choose to travel by car. The largest benefit is that more families can reach work without spending a large fraction of their income.")
def result(bands=(6,7,8,7),sentence=1):
    out={"relevant":True,"exercise":"Develop a counterargument."}
    for key,band in zip(("first","second","third","fourth"),bands):
        out[key]=dict(band=band,sentence=sentence,reason="A developed point",improve="Add a specific example.")
    return out

def fake(monkeypatch,reply):
    calls=[]
    def post(self,url,**kw):
        calls.append((url,kw["json"]))
        msg=dict(content=json.dumps(reply))
        return httpx.Response(200,json=dict(message=msg,choices=[dict(message=msg)]),request=httpx.Request("POST",url))
    monkeypatch.setattr(httpx.Client,"post",post)
    monkeypatch.setattr(examiner.keyring,"get_password",lambda *a:"sample")
    return calls

def send(client,**kw):
    return client.request("POST","/api/assess",json={**body,**kw})

def test_rating(client,monkeypatch):
    calls=fake(monkeypatch,result())
    data=send(client).json()
    assert data["average"]==7 and data["limited"]
    assert data["marks"][0]["evidence"]=="Free travel can reduce traffic around schools."
    assert calls[0][0].startswith("http://127.0.0.1:")
    assert send(client,mode="paid").status_code==403
    assert send(client,audioConsent=True).status_code==400
    assert send(client,model="external").status_code==400
    assert send(client,answer="Test "*90).status_code==422
    assert send(client,kind="speech").status_code==422
    assert len(calls)==1
    assert send(client,mode="paid",consent=True,model="gpt-4.1-mini").status_code==200
    assert calls[-1][0].startswith("https://api.openai.com/")
    assert len(calls)==2

@pytest.mark.parametrize("reply,code",[(result(sentence=99),422),(result((7,6,9,10)),503),({},503),({**result(),"relevant":False},422)])
def test_bad_marks(client,monkeypatch,reply,code):
    calls=fake(monkeypatch,reply)
    assert send(client).status_code==code
    assert len(calls)==1

def test_acoustic_consent(client,monkeypatch):
    names=[client.post("/api/upload",files={"file":("a.webm",b"fixture")}).json() for _ in range(3)]
    def test_analysis(*args):
        return dict(transcript=body["answer"],seconds=80,replay=[{"word":"PRIVATE_REPLAY"}],ambiguous_phones=12,pause_windows=[{"before":"LOCAL_PLAYBACK_ONLY"}]),np.zeros(16000)
    monkeypatch.setattr(examiner,"analyse",test_analysis)
    calls=fake(monkeypatch,result())
    opts=dict(kind="speech",clips=names,mode="paid",consent=True,model="gpt-4.1-mini")
    a=send(client,**opts).json()
    assert not a["direct"] and not a["limited"]
    assert "did not hear" in a["marks"][3]["reason"] and "240s" in a["marks"][3]["reason"]
    assert "input_audio" not in json.dumps(calls[-1])
    assert "LOCAL_PLAYBACK_ONLY" not in json.dumps(calls[-1])
    assert a["stats"][0]["pause_windows"][0]["before"]=="LOCAL_PLAYBACK_ONLY"
    b=send(client,**opts,audioConsent=True).json()
    assert "PRIVATE_REPLAY" not in json.dumps(calls) and "ambiguous_phones" not in json.dumps(calls)
    assert b["stats"][0]["replay"][0]["word"]=="PRIVATE_REPLAY"
    assert b["direct"] and b["model"]=="gpt-audio-1.5"
    assert "LOCAL_PLAYBACK_ONLY" not in json.dumps(calls[-1])
    assert b["marks"][3]["reason"]=="A developed point"
    assert len(calls[-1][1]["messages"][1]["content"])==4
    assert send(client,kind="speech",clips=[names[0],names[0]]).status_code==422
    assert len(calls)==2

def test_repeat_phone_alignment():
    frames=alignment(np.array([[0,10],[10,0],[0,10]]),[1,1])
    assert frames==[[0],[2]]
    assert not alignment(np.array([[0,10],[0,10]]),[1,1])


def test_invalid_essay_does_not_wait_for_busy_model(client, monkeypatch):
    import server
    class Busy:
        def __enter__(self):
            pytest.fail("validation must precede inference")
        def __exit__(self, *args):
            pass
    monkeypatch.setattr(server, "lock", Busy())
    assert send(client, answer="Too short.").status_code == 422
    assert send(client, mode="paid", consent=False).status_code == 403


@pytest.mark.parametrize("kind,bands", [("report",[4,6]), ("essay",[5.5,7.5]), ("speech",[5,6,7,8])])
@pytest.mark.parametrize("mode",["local","paid"])
def test_profile_comparison(client,monkeypatch,kind,bands,mode):
    calls=fake(monkeypatch,result((7,8,7,8)))
    clips=[]
    if kind=="speech":
        clips=[client.post("/api/upload",files={"file":("a.webm",b"fixture")}).json()]
        monkeypatch.setattr(examiner,"analyse",lambda *_:(dict(transcript=body["answer"],seconds=60,replay=[{"word":"LOCAL_REPLAY"}],phones_sampled=80),np.zeros(16000)))
    data=send(client,kind=kind,clips=clips,mode=mode,consent=mode=="paid").json()
    assert "LOCAL_REPLAY" not in json.dumps(calls) and "phones_sampled" not in json.dumps(calls)
    examples=data["calibration"]["examples"]
    assert sorted(x["band"] for x in examples)==bands
    assert examples[0]["band"]==min(bands,key=lambda x:abs(x-7.5))
    assert data["average"]==7.5
    prompt=calls[0][1]["messages"][0]["content"]
    assert all(x["note"] in prompt and x["url"].startswith("https://") for x in examples)


@pytest.mark.parametrize("paid,opt_in,expected",[(False,False,2),(True,False,1),(True,True,2)])
def test_review_consent(client,monkeypatch,paid,opt_in,expected):
    calls=fake(monkeypatch,result((4,7,6,6)))
    data=send(client,mode="paid" if paid else "local",consent=paid,reviewConsent=opt_in).json()
    assert len(calls)==expected
    assert "spread" in data["review"]["flags"]
    assert data["review"]["status"]==("close" if expected==2 else "manual")
    if expected==2:
        assert calls[0][1]["messages"][1]==calls[1][1]["messages"][1]
        assert "second marker" in calls[1][1]["messages"][0]["content"]


@pytest.mark.parametrize("failure",[False,True])
def test_review_keeps_primary(client,monkeypatch,failure):
    first=result((5,8,7,6))
    first["second"]["reason"]='You wrote “roads are always empty” here.'
    first["third"]["reason"]='Clear statement “free travel can reduce traffic”'
    def infer(*args,recheck=False):
        if recheck and failure:
            raise httpx.ReadTimeout("timeout")
        return examiner.Evaluation.model_validate(result((8,8,8,8)) if recheck else first),"test"
    monkeypatch.setattr(examiner,"infer",infer)
    data=send(client).json()
    assert data["review"]["status"]==("unavailable" if failure else "disagree")
    assert data["review"]["confidence"]=="low"
    assert data["review"]["hidden"]==[1]
    assert "roads" not in data["marks"][1]["reason"]
    assert data["average"]==6.5


def test_narrow_evidence(client,monkeypatch):
    calls=fake(monkeypatch,result())
    data=send(client,answer=body["answer"]+" A family can save money. Parents could commute easily. A bus can carry many passengers.").json()
    assert "narrow" in data["review"]["flags"] and len(calls)==2

def test_long_run_preserves_text_and_paragraphs(client, monkeypatch):
    text = "  ".join("example"+str(i) for i in range(101))+"\nFinal paragraph."
    parts, continuation = examiner.evidence_spans(text)
    assert continuation == [2,3]
    assert all(part in text and len(part.split())<=48 for part in parts)
    assert " ".join(text.split())==" ".join(" ".join(parts).split())
    calls=fake(monkeypatch,result(sentence=2))
    report=send(client,answer=text).json()
    payload=json.loads(calls[0][1]["messages"][1]["content"])
    assert report["marks"][0]["evidence"]==parts[1]
    assert payload["paragraph_starts"]==[1,4]
    assert payload["continuation_ids"]==[2,3]

