"""On-demand pronunciation examples. Local synthesis never contacts a provider."""
from typing import Literal
from threading import Lock
import httpx, keyring
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
import tts_engine

router = APIRouter()
guard = Lock()
voices = tts_engine.PIPER_VOICES


class Speech(BaseModel):
    text: str = Field(min_length=1, max_length=1500)
    voice: str = "GB female"
    mode: Literal["local", "paid"] = "local"
    provider: Literal["openai", "gemini"] = "openai"
    consent: bool = False


@router.post("/api/pronounce")
def speak(body: Speech):
    if body.mode == "paid":
        if not body.consent:
            raise HTTPException(403, "Confirm this request first.")
        if body.provider == "gemini":
            if not tts_engine.gemini_api_key():
                raise HTTPException(400, "Save a personal Gemini key on the laptop first.")
            if body.voice not in voices:
                raise HTTPException(422, "Unknown online voice")
            try:
                wav = tts_engine.synthesize_wav(body.text, body.voice, engine="gemini")
                return Response(wav, media_type="audio/wav")
            except httpx.HTTPError:
                raise HTTPException(503, "Online Gemini voice unavailable. Check your connection and account.")
        key = keyring.get_password("IELTS Academy", "openai")
        if not key:
            raise HTTPException(400, "Save a personal key on the laptop in Settings.")
        if body.voice not in ("alloy", "nova", "coral", "sage"):
            raise HTTPException(422, "Unknown online voice")
        try:
            with httpx.Client(timeout=75, trust_env=False) as client:
                audio = (
                    client.post(
                        "https://api.openai.com/v1/audio/speech",
                        headers={"Authorization": "Bearer " + key},
                        json={
                            "model": "gpt-4o-mini-tts",
                            "voice": body.voice,
                            "input": body.text,
                            "response_format": "mp3",
                        },
                    )
                    .raise_for_status()
                    .content
                )
            return Response(audio, media_type="audio/mpeg")
        except httpx.HTTPError:
            raise HTTPException(503, "Online voice unavailable. Check your connection and account.")
    if body.voice not in voices:
        raise HTTPException(422, "Unknown local voice")
    try:
        with guard:
            wav = tts_engine.synthesize_wav(body.text, body.voice, engine="auto")
            return Response(wav, media_type="audio/wav")
    except Exception as e:
        raise HTTPException(503, "Local voice unavailable. Check the installed voice models.") from e
