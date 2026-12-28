"""Validate and stage a study snapshot before replacing any progress."""
import json
from pathlib import Path
import re
import shutil
import tempfile
import threading
import zipfile
import zlib
from fastapi import HTTPException

files_lock=threading.Lock()
clip_pattern=re.compile(r"[0-9a-f]{32}\.webm")
MAX_BODY=100_000_000
MAX_TOTAL=2_000_000_000

def validate(body, names):
    if not isinstance(body,dict) or not isinstance(body.get("done"),dict):
        raise HTTPException(422,"Invalid study data")
    for field in ("cards","checked","assessed","draft","clips","wordStats","grammar"):
        if not isinstance(body.get(field,{}),dict):
            raise HTTPException(422,"Invalid "+field)
    for field in ("personalWords","correctionLog","placementHistory"):
        if not isinstance(body.get(field,[]),list):
            raise HTTPException(422,"Invalid "+field)
    if any(not isinstance(n,str) or not clip_pattern.fullmatch(n) or n not in names
           for n in body.get("clips",{}).values()):
        raise HTTPException(422,"Backup is missing a linked recording")
    if any(not isinstance(items,list) for items in body.get("assessed",{}).values()):
        raise HTTPException(422,"Invalid assessment history")
    return dict(cards=len(body.get("cards",{})),recordings=len(names),
                assessments=sum(map(len,body.get("assessed",{}).values())),
                errors=len(body.get("correctionLog",[])),lessons=len(body.get("done",{})))

def write_archive(dest,body,folder):
    if body=={}:
        body={"done":{}}
    raw=json.dumps(body,ensure_ascii=False,allow_nan=False).encode()
    clips={f.name:f for f in folder.glob("*.webm") if clip_pattern.fullmatch(f.name)}
    validate(body,clips)
    if len(raw)>MAX_BODY or len(raw)+sum(f.stat().st_size for f in clips.values())>MAX_TOTAL:
        raise HTTPException(413,"Study data exceeds restore limit")
    with zipfile.ZipFile(dest,"w") as archive:
        archive.writestr("academy.json",raw,compress_type=zipfile.ZIP_DEFLATED)
        for name,path in clips.items():
            archive.write(path,name)

def read_archive(src,folder,apply=None):
    try:
        with zipfile.ZipFile(src) as archive, tempfile.TemporaryDirectory(dir=folder) as temp:
            names=set(archive.namelist())
            if len(names)!=len(archive.infolist()) or "academy.json" not in names:
                raise HTTPException(422,"Missing or duplicate backup entries")
            names.remove("academy.json")
            if any(not clip_pattern.fullmatch(name) for name in names):
                raise HTTPException(422,"Unexpected backup entry")
            if (archive.getinfo("academy.json").file_size>MAX_BODY or
                sum(f.file_size for f in archive.infolist())>MAX_TOTAL or
                any(archive.getinfo(n).file_size>32_000_000 for n in names)):
                raise HTTPException(413,"Backup exceeds restore limit")
            body=json.loads(archive.read("academy.json"))
            json.dumps(body,allow_nan=False)
            counts=validate(body,names)
            staged=[]
            for name in sorted(names):
                target=folder/name
                if target.exists():
                    if target.read_bytes()!=archive.read(name):
                        raise HTTPException(422,"Recording conflicts with existing file")
                elif apply:
                    stage=Path(temp)/name
                    with archive.open(name) as incoming, stage.open("xb") as out:
                        shutil.copyfileobj(incoming,out)
                    staged.append((stage,target))
                else:
                    archive.read(name)
            if not apply:
                return counts
            created=[]
            try:
                for stage,target in staged:
                    stage.rename(target)
                    created.append(target)
                return apply(body)
            except Exception:
                for f in created:
                    f.unlink(missing_ok=True)
                raise
    except (zipfile.BadZipFile,ValueError,RuntimeError,EOFError,zlib.error,NotImplementedError) as exc:
        raise HTTPException(422,"Invalid or damaged Academy ZIP") from exc
    except OSError as exc:
        raise HTTPException(507,"Unable to stage backup files") from exc
