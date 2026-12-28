"""Unified TTS engine with local Kokoro-82M default, Edge Neural, Gemini TTS, and Piper fallback."""
from __future__ import annotations

import asyncio
import base64
import io
import os
import re
import subprocess
import wave
from functools import lru_cache
from pathlib import Path
from typing import Literal

import httpx
import keyring
import numpy as np

VOICES_DIR = Path(__file__).resolve().parent.parent / "private" / "voices"
KOKORO_MODEL = VOICES_DIR / "kokoro-v1.0.onnx"
KOKORO_VOICES_FILE = VOICES_DIR / "voices-v1.0.bin"

VOICE_NAMES = ("US female", "GB male", "GB female", "US male")

KOKORO_VOICES: dict[str, tuple[str, str]] = {
    "US female": ("af_heart", "en-us"),
    "GB male": ("bm_george", "en-gb"),
    "GB female": ("bf_emma", "en-gb"),
    "US male": ("am_michael", "en-us"),
}

EDGE_VOICES: dict[str, str] = {
    "US female": "en-US-JennyNeural",
    "GB male": "en-GB-RyanNeural",
    "GB female": "en-GB-SoniaNeural",
    "US male": "en-AU-WilliamNeural",
}

GEMINI_VOICES: dict[str, str] = {
    "US female": "Kore",
    "GB male": "Fenrir",
    "GB female": "Aoede",
    "US male": "Puck",
}

PIPER_VOICES: dict[str, str] = {
    "US female": "en_US-lessac-medium",
    "GB male": "en_GB-alan-medium",
    "GB female": "en_GB-alba-medium",
    "US male": "en_US-ryan-medium",
}

EngineName = Literal["auto", "kokoro", "edge", "gemini", "piper"]


def available_local_engine() -> str:
    """Return 'kokoro' when package and v1.0 ONNX files are available, else 'piper'."""
    if KOKORO_MODEL.exists() and KOKORO_VOICES_FILE.exists():
        if KOKORO_MODEL.stat().st_size > 1_000_000 and KOKORO_VOICES_FILE.stat().st_size > 1_000_000:
            try:
                import kokoro_onnx  # noqa: F401
                return "kokoro"
            except Exception:
                return "piper"
    return "piper"


def resolve_engine(engine: str = "auto") -> str:
    if engine == "auto":
        return available_local_engine()
    if engine not in ("kokoro", "edge", "gemini", "piper"):
        raise ValueError(f"Unknown TTS engine: {engine}")
    return engine


def gemini_api_key() -> str | None:
    return os.environ.get("GEMINI_API_KEY") or keyring.get_password("IELTS Academy", "gemini")


def _split_chunks(text: str, max_chars: int = 340) -> list[str]:
    clean = re.sub(r"\s+", " ", text).strip()
    if not clean:
        return []
    if len(clean) <= max_chars:
        return [clean]
    parts = re.split(r"(?<=[.!?])\s+", clean)
    chunks: list[str] = []
    current = ""
    for part in parts:
        part = part.strip()
        if not part:
            continue
        if len(part) > max_chars:
            if current:
                chunks.append(current)
                current = ""
            # Fallback split on clause boundaries / words for very long unpunctuated spans.
            subparts = re.split(r"(?<=[,;:])\s+", part)
            buf = ""
            for sp in subparts:
                if buf and len(buf) + 1 + len(sp) > max_chars:
                    chunks.append(buf)
                    buf = sp
                else:
                    buf = (buf + " " + sp).strip()
            if buf:
                if len(buf) <= max_chars:
                    chunks.append(buf)
                else:
                    words = buf.split()
                    wbuf = ""
                    for w in words:
                        if wbuf and len(wbuf) + 1 + len(w) > max_chars:
                            chunks.append(wbuf)
                            wbuf = w
                        else:
                            wbuf = (wbuf + " " + w).strip()
                    if wbuf:
                        chunks.append(wbuf)
            continue
        if current and len(current) + 1 + len(part) > max_chars:
            chunks.append(current)
            current = part
        else:
            current = (current + " " + part).strip()
    if current:
        chunks.append(current)
    return chunks


@lru_cache(maxsize=1)
def _load_kokoro():
    from kokoro_onnx import Kokoro
    return Kokoro(str(KOKORO_MODEL), str(KOKORO_VOICES_FILE))


@lru_cache(maxsize=4)
def _load_piper(model_name: str):
    from piper_tts import PiperVoice
    return PiperVoice.load(str(VOICES_DIR / f"{model_name}.onnx"))


def _kokoro_pcm(text: str, voice: str, speed: float) -> tuple[bytes, int]:
    kokoro = _load_kokoro()
    voice_id, lang = KOKORO_VOICES[voice]
    chunks = _split_chunks(text)
    if not chunks:
        return b"", 24000
    rate = 24000
    out_parts: list[bytes] = []
    pause = bytes(round(rate * 0.22) * 2)
    for i, chunk in enumerate(chunks):
        samples, sr = kokoro.create(chunk, voice=voice_id, speed=float(speed), lang=lang)
        rate = int(sr)
        pcm = (np.clip(np.asarray(samples, dtype=np.float32), -1.0, 1.0) * 32767.0).astype("<i2").tobytes()
        if i > 0:
            out_parts.append(pause)
        out_parts.append(pcm)
    return b"".join(out_parts), rate


def _piper_pcm(text: str, voice: str, speed: float) -> tuple[bytes, int]:
    from piper_tts import SynthesisConfig
    pv = _load_piper(PIPER_VOICES[voice])
    length_scale = 1.0 / max(0.5, min(2.0, float(speed)))
    hz = int(pv.config.sample_rate)
    sil = bytes(round(hz * 0.23) * 2)
    chunks = list(pv.synthesize(text, syn_config=SynthesisConfig(length_scale=length_scale, noise_scale=0.48)))
    return b"".join(c.audio_int16_bytes + sil for c in chunks), hz


async def _edge_mp3(text: str, voice_id: str, rate_pct: int) -> bytes:
    import edge_tts
    rate_str = f"{rate_pct:+d}%"
    comm = edge_tts.Communicate(text, voice_id, rate=rate_str)
    buf = bytearray()
    async for chunk in comm.stream():
        if chunk.get("type") == "audio" and chunk.get("data"):
            buf.extend(chunk["data"])
    return bytes(buf)


def _edge_pcm(text: str, voice: str, speed: float) -> tuple[bytes, int]:
    voice_id = EDGE_VOICES[voice]
    rate_pct = max(-40, min(40, round((float(speed) - 1.0) * 100)))
    try:
        mp3 = asyncio.run(_edge_mp3(text, voice_id, rate_pct))
    except RuntimeError:
        import concurrent.futures
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
            mp3 = pool.submit(asyncio.run, _edge_mp3(text, voice_id, rate_pct)).result()
    if not mp3:
        raise RuntimeError("Edge TTS returned empty audio.")
    pcm = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", "24000", "pipe:1"],
        input=mp3,
        capture_output=True,
        check=True,
    ).stdout
    return pcm, 24000


def _gemini_pcm(text: str, voice: str, speed: float) -> tuple[bytes, int]:
    key = gemini_api_key()
    if not key:
        raise RuntimeError("Set GEMINI_API_KEY or save a Gemini key in keyring ('IELTS Academy', 'gemini').")
    voice_name = GEMINI_VOICES[voice]
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent"
    payload = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice_name}}},
        },
    }
    with httpx.Client(timeout=90, trust_env=False) as client:
        resp = client.post(url, headers={"x-goog-api-key": key}, json=payload)
        resp.raise_for_status()
        data = resp.json()
    b64 = data["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]
    pcm = base64.b64decode(b64)
    if abs(speed - 1.0) > 0.03:
        atempo = max(0.5, min(2.0, float(speed)))
        pcm = subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "pipe:0", "-af", f"atempo={atempo}", "-f", "s16le", "pipe:1"],
            input=pcm,
            capture_output=True,
            check=True,
        ).stdout
    return pcm, 24000


def synthesize_pcm(
    text: str,
    voice: str = "GB female",
    engine: str = "auto",
    speed: float = 1.0,
) -> tuple[bytes, int]:
    """Return (mono s16le PCM bytes, sample_rate)."""
    if voice not in KOKORO_VOICES:
        raise ValueError(f"Unknown voice: {voice}")
    resolved = resolve_engine(engine)
    if resolved == "kokoro":
        return _kokoro_pcm(text, voice, speed)
    if resolved == "edge":
        return _edge_pcm(text, voice, speed)
    if resolved == "gemini":
        return _gemini_pcm(text, voice, speed)
    return _piper_pcm(text, voice, speed)


def synthesize_wav(
    text: str,
    voice: str = "GB female",
    engine: str = "auto",
    speed: float = 1.0,
) -> bytes:
    """Wrap synthesized PCM into a valid mono 16-bit RIFF WAV byte string."""
    pcm, hz = synthesize_pcm(text, voice=voice, engine=engine, speed=speed)
    buff = io.BytesIO()
    with wave.open(buff, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(hz)
        f.writeframes(pcm)
    return buff.getvalue()
