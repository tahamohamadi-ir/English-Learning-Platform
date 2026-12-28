from pathlib import Path
import json, tempfile, secrets, time, threading, re, os, socket, argparse, sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from starlette.background import BackgroundTask
from study_archive import files_lock,write_archive,read_archive
from typing import Literal
import ai_providers
import profiles
import tts_engine
import httpx, keyring, uvicorn
from fastapi import FastAPI, UploadFile, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, text
from fsrs import Scheduler, Card, Rating
from functools import lru_cache

root = Path(__file__).resolve().parent.parent
os.chdir(root)
data = root / "private"
audio = data / "speak"
record = data / "recordings"
record.mkdir(exist_ok=True, parents=True)
db = create_engine("sqlite:///private/study.sqlite")
with db.begin() as c:
    c.exec_driver_sql(
        "CREATE TABLE IF NOT EXISTS progress(id INTEGER PRIMARY KEY, rev INTEGER, body TEXT)"
    )
    c.exec_driver_sql("INSERT OR IGNORE INTO progress VALUES(1,0,'{}')")
profiles.ensure_schema(db)
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
lock = threading.Lock()
lan = False
devices = {}
pin = ""
expires = 0
from local_port import choose, pairing_port
port = int(os.getenv("SUMMIT_PORT") or (choose() if __name__=="__main__" else 8390))
origin = f"http://127.0.0.1:{port}"


@app.get("/api/summit-ready")
def ready():
    return Response(content="summit-academy-v1",media_type="text/plain")


@app.get("/api/health")
def health():
    ollama_ok = False
    ollama_models = []
    try:
        with socket.create_connection(("127.0.0.1", 18337), timeout=0.15):
            ollama_ok = True
    except OSError:
        ollama_ok = False
    if ollama_ok:
        try:
            with httpx.Client(timeout=0.35, trust_env=False) as client:
                r = client.get("http://127.0.0.1:18337/api/tags")
                if r.status_code == 200:
                    ollama_models = [
                        m.get("name", "")
                        for m in r.json().get("models", [])
                        if isinstance(m, dict) and m.get("name")
                    ]
        except Exception:
            pass
    return {
        "server": True,
        "port": port,
        "ollama": ollama_ok,
        "ollamaModels": ollama_models,
        "tts": tts_engine.available_local_engine(),
        "phones": (data / "phones" / "model.int8.onnx").is_file(),
        "providers": ai_providers.provider_status(),
    }



@app.middleware("http")
async def guard(req: Request, call_next):
    if (
        req.headers.get("host") != origin.split("//")[1]
        or req.headers.get("origin", origin) != origin
    ):
        return Response(status_code=403)
    if lan and req.cookies.get("device") not in devices and req.url.path != "/pair":
        from fastapi.responses import HTMLResponse

        return HTMLResponse(
            '<form method=post action=/pair><h2>IELTS Academy</h2><input name=code placeholder="Pairing code"><button>Connect</button></form>'
        )
    return await call_next(req)


@app.post("/pair")
async def pair(req: Request):
    global pin
    if (
        not lan
        or not pin
        or time.time() > expires
        or (await req.form()).get("code") != pin
    ):
        raise HTTPException(403)
    pin = ""
    token = secrets.token_urlsafe()
    devices[token] = True
    r = Response(status_code=303, headers={"Location": "/"})
    r.set_cookie("device", token, httponly=True, secure=True, samesite="strict")
    return r


@app.get("/api/state")
def state():
    data_state = profiles.get_state(db)
    return dict(rev=data_state["rev"], body=data_state["body"])


class Save(BaseModel):
    rev: int
    body: dict


@app.put("/api/state")
def save(s: Save):
    return profiles.save_state(db, s.rev, s.body)


class ProfileCreate(BaseModel):
    name: str
    targetBand: float = 7.0
    avatarColor: str = "#ffd496"
    activate: bool = True


class ProfileUpdate(BaseModel):
    name: str | None = None
    targetBand: float | None = None
    avatarColor: str | None = None
    syncUrl: str | None = None


@app.get("/api/profiles")
def get_profiles():
    return profiles.list_profiles(db)


@app.post("/api/profiles")
def create_profile_route(p: ProfileCreate):
    return profiles.create_profile(
        db,
        name=p.name,
        target_band=p.targetBand,
        avatar_color=p.avatarColor,
        activate=p.activate,
    )


@app.patch("/api/profiles/{profile_id}")
def update_profile_route(profile_id: str, p: ProfileUpdate):
    return profiles.update_profile(
        db,
        profile_id,
        name=p.name,
        target_band=p.targetBand,
        avatar_color=p.avatarColor,
        sync_url=p.syncUrl,
    )


@app.delete("/api/profiles/{profile_id}")
def delete_profile_route(profile_id: str):
    return profiles.delete_profile(db, profile_id)


@app.post("/api/profiles/{profile_id}/select")
def select_profile_route(profile_id: str):
    return profiles.select_profile(db, profile_id)


@app.post("/api/profiles/{profile_id}/sync-token")
def set_profile_sync_token(profile_id: str, body: dict):
    if lan:
        raise HTTPException(403)
    profiles.get_profile(db, profile_id)
    profiles.save_sync_token(profile_id, str(body.get("token") or ""))
    return profiles.list_profiles(db)


@app.get("/api/sync/snapshot")
def sync_snapshot_route():
    return profiles.export_snapshot(db)


@app.post("/api/sync/merge")
def sync_merge_route(snapshot: dict):
    merged = profiles.merge_snapshot(db, snapshot)
    return {"snapshot": merged, "profiles": profiles.list_profiles(db), "state": profiles.get_state(db)}


@app.post("/api/sync/remote")
def sync_remote_route():
    return profiles.sync_with_remote(db)


@app.get("/api/course")
def course():
    course_file = data / "course.json"
    if not course_file.is_file():
        return JSONResponse([])
    return FileResponse(course_file)


@app.get("/api/tracks")
def tracks():
    return {
        int(f.stem.split()[-1]): json.loads(f.read_text()) if f.exists() else []
        for f in [p.with_suffix(".json") for p in audio.glob("Track *.mp3")]
    }


@app.get("/api/audio/{i}")
def listen(i: int):
    return FileResponse(audio / f"Track {i:03}.mp3")


books = sorted((root.parent / "Books").rglob("*.pdf"))


@app.get("/api/books")
def titles():
    return [p.stem.split("_(www")[0].replace("-compressed", "") for p in books]


@app.get("/api/vocab-book/{title}")
def word_book(title: str):
    patterns = {"Cambridge":"Vocabulary for Ielts","Reading":"Collins-Reading","Speaking":"Collins-Speaking","Writing":"Collins-Writing"}
    path = next((p for p in books if title in patterns and p.name.lower().startswith(patterns[title].lower())), None)
    if path is None:
        raise HTTPException(404,"Book unavailable")
    return FileResponse(path,media_type="application/pdf")


@app.get("/api/book/{i}")
def book(i: int):
    if not 0 <= i < len(books):
        raise HTTPException(404)
    return FileResponse(books[i], media_type="application/pdf")


@app.post("/api/review/{score}")
def review(score: int, body: dict):
    card = Card.from_dict(body) if body else Card()
    return Scheduler().review_card(card, Rating(score))[0].to_dict()


@app.post("/api/upload")
def upload(file: UploadFile):
    raw = file.file.read(32000001)
    if len(raw) > 32000000:
        raise HTTPException(413)
    key = secrets.token_hex(16) + ".webm"
    with files_lock:
        (record / key).write_bytes(raw)
    return key


def rec(name):
    if not re.fullmatch(r"[0-9a-f]{32}\.webm", name) or not (record / name).exists():
        raise HTTPException(404)
    return record / name


@app.get("/api/clip/{name}")
def clip(name: str):
    return FileResponse(
        rec(name),
        media_type="audio/webm",
        headers={"X-Content-Type-Options": "nosniff"},
    )


@app.delete("/api/clip/{name}")
def delete(name: str):
    with files_lock:
        rec(name).unlink()


@lru_cache
def whisper():
    from faster_whisper import WhisperModel

    return WhisperModel(
        "base.en", local_files_only=True, device="cpu", compute_type="int8"
    )


@app.post("/api/transcribe/{name}")
def transcribe(name: str):
    with lock:
        segments, _ = whisper().transcribe(str(rec(name)), language="en", beam_size=2)
        return " ".join(x.text.strip() for x in segments)


@app.get("/api/backup")
def backup():
    with tempfile.NamedTemporaryFile(dir=record,suffix=".zip",delete=False) as temp:
        path=Path(temp.name)
    try:
        with files_lock:
            write_archive(path,state()["body"],record)
        return FileResponse(path,media_type="application/zip",filename="academy.zip",
            headers={"Cache-Control":"no-store"},background=BackgroundTask(path.unlink,missing_ok=True))
    except Exception:
        path.unlink(missing_ok=True)
        raise


@app.post("/api/preview-backup")
def preview_backup(file: UploadFile):
    with files_lock:
        return read_archive(file.file,record)


@app.post("/api/restore/{rev}")
def restore(rev: int, file: UploadFile):
    with files_lock:
        if state()["rev"]!=rev:
            raise HTTPException(409,"Progress has changed")
        return read_archive(file.file,record,lambda body:save(Save(rev=rev,body=body)))


class Tutor(BaseModel):
    mode: str
    provider: ai_providers.ProviderName = "openai"
    model: str = Field(max_length=100)
    task: str = Field(max_length=3000)
    answer: str = Field(max_length=16000)
    fa: bool = False


class Advice(BaseModel):
    evidence: str
    feedback: str
    next_exercise: str


@app.get("/api/providers")
def providers_status():
    return ai_providers.provider_status()


@app.get("/api/providers/{provider}/models")
def provider_models(provider: str, free_only: bool = True):
    try:
        return {
            "provider": provider,
            "models": ai_providers.list_models(provider, free_only=free_only),
        }
    except HTTPException:
        raise
    except httpx.HTTPError:
        raise HTTPException(
            503,
            "Could not fetch model list. Check internet connection and provider key.",
        )


@app.post("/api/key")
def setkey(body: dict):
    if lan:
        raise HTTPException(403)
    ai_providers.save_key(
        provider=body.get("provider", "openai"),
        key=body.get("key", ""),
        base_url=body.get("baseUrl", ""),
    )


@app.post("/api/tutor")
def tutor(t: Tutor):
    system = (
        "You are a supportive IELTS Academic tutor. Return JSON with keys evidence (exact short quote from learner), feedback (specific correction or answer with examples, cover relevant IELTS criteria, no band score or pronunciation inference), next_exercise (one follow-up question). Write feedback in "
        + ("Persian" if t.fa else "English")
    )
    messages = [
        dict(role="system", content=system),
        dict(role="user", content=t.task + "\nLearner: " + t.answer),
    ]
    try:
        with lock, httpx.Client(timeout=200, trust_env=False) as client:
            if t.mode == "local" and t.model in ["qwen3.5:4b", "qwen3.5:9b"]:
                r = client.post(
                    "http://127.0.0.1:18337/api/chat",
                    json=dict(
                        model=t.model,
                        think=False,
                        stream=False,
                        messages=messages,
                        format=Advice.model_json_schema(),
                        options=dict(num_ctx=4096, num_predict=650),
                    ),
                )
                content = r.raise_for_status().json()["message"]["content"]
            elif t.mode == "paid":
                content = ai_providers.post_chat(
                    client, t.provider, t.model, messages, json_mode=True
                )
            else:
                raise HTTPException(400, "Select a model first.")
            a = Advice.model_validate_json(ai_providers.strip_json_fences(content))
            if a.evidence not in t.answer:
                a.evidence = ""
            return a
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            503,
            "Feedback unavailable. Your draft is still saved. Check model and connection.",
        )


from speech_api import router as speech_router
from deck_import import router as deck_router
app.include_router(deck_router)
app.include_router(speech_router)

@app.post("/api/fluency/{name}")
def fluency(name:str):
    with lock:
        results,_=whisper().transcribe(str(rec(name)),language="en",word_timestamps=True,beam_size=2)
        words=[w for seg in results for w in seg.words]
        if not words:raise HTTPException(422,"No clear speech detected.")
        duration=words[-1].end-words[0].start
        return dict(text="".join(w.word for w in words).strip(),words=len(words),seconds=round(duration,1),wpm=round(60*len(words)/duration) if duration>=10 else None,pauses=[round(a.end,1) for a,b in zip(words,words[1:]) if b.start-a.end>=1.5])
from examiner import Submission, assess

@app.post("/api/assess")
def practice_score(t: Submission):
    try:
        return assess(t, rec, whisper, lock)
    except HTTPException:
        raise
    except Exception as exc:
        print("Practice assessment failed:",type(exc).__name__,flush=True)
        raise HTTPException(503,"No reliable rating returned. Check model, recording and credentials. No automatic fallback.")

from correction import Attempt, correct
from drill import Request as DrillRequest, generate

@app.post("/api/drill")
def new_drill(a: DrillRequest):
    with lock:
        return generate(a)


@app.post("/api/correct")
def check_practice(a: Attempt):
    with lock:
        return correct(a)

from word_coach import Prompt as WordPrompt, complete as complete_word


@app.post("/api/word-card")
def suggest_card(prompt: WordPrompt):
    return complete_word(prompt, lock)


app.mount("/", StaticFiles(directory="dist", html=True))
if __name__ == "__main__":
    lan = "--lan" in os.sys.argv
    if lan:
        import trustme

        host = socket.gethostbyname(socket.gethostname())
        ca = trustme.CA()
        ca.cert_pem.write_to_path(data / "phone-ca.pem")
        cert = ca.issue_cert(host)
        cert.cert_chain_pems[0].write_to_path(data / "server.pem")
        cert.private_key_pem.write_to_path(data / "key.pem")
        pin = secrets.token_hex(5)
        expires = time.time() + 600
        mobile_port=pairing_port(host)
        origin = f"https://{host}:{mobile_port}"
        print(origin, "Pair within 10 minutes:", pin)
        uvicorn.run(
            app,
            host=host,
            port=mobile_port,
            ssl_certfile="private/server.pem",
            ssl_keyfile="private/key.pem",
        )
    else:
        uvicorn.run(app, host="127.0.0.1", port=port)
