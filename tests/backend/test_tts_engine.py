"""Tests for the unified local neural TTS engine (Kokoro-82M / Piper fallback)."""
import io
import wave
import numpy as np
import pytest
import tts_engine


def _decode_wav(data: bytes) -> tuple[np.ndarray, int]:
    assert data.startswith(b"RIFF")
    with wave.open(io.BytesIO(data), "rb") as f:
        assert f.getnchannels() == 1
        assert f.getsampwidth() == 2
        rate = f.getframerate()
        frames = f.readframes(f.getnframes())
    return np.frombuffer(frames, dtype="<i2"), rate


def test_available_local_engine():
    assert tts_engine.available_local_engine() in ("kokoro", "piper")


@pytest.mark.parametrize("voice", tts_engine.VOICE_NAMES)
def test_synthesize_wav_all_voices(voice):
    wav = tts_engine.synthesize_wav("The library opens at nine every morning.", voice=voice, engine="auto")
    samples, rate = _decode_wav(wav)
    assert rate in (22050, 24000)
    assert len(samples) > rate * 0.4
    assert np.max(np.abs(samples)) > 500


def test_long_multiline_synthesis():
    long_text = (
        "Urban planners are reconsidering how commuter rail connects suburban towns with city centres. "
        "Over the past two decades, rising housing costs pushed families further from workplaces, increasing average travel times. "
        "By investing in frequent electric services and safer cycle paths, councils hope to reduce congestion. "
        "However, early surveys suggest that reliability matters even more than ticket price for regular passengers. "
        "If delays occur during peak morning hours, commuters quickly return to private cars despite higher fuel expenses. "
        "Consequently, long-term funding must prioritise signalling upgrades alongside station expansion."
    )
    wav = tts_engine.synthesize_wav(long_text, voice="GB female", engine="auto")
    samples, rate = _decode_wav(wav)
    assert len(samples) > rate * 10
    assert np.max(np.abs(samples)) > 500
