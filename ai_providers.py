"""Online AI provider registry, key management, model discovery, and JSON helpers. Never returns secrets."""
from __future__ import annotations

import os
import re
from typing import Literal
from urllib.parse import urlparse
import httpx
import keyring
from fastapi import HTTPException

SERVICE = "IELTS Academy"
ProviderName = Literal["openai", "gemini", "openrouter", "opencode", "custom"]
SUPPORTED_PROVIDERS = ("openai", "gemini", "openrouter", "opencode", "custom")

DEFAULT_URLS = {
    "openai": "https://api.openai.com/v1/chat/completions",
    "gemini": "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    "openrouter": "https://openrouter.ai/api/v1/chat/completions",
    "opencode": "https://opencode.ai/inference/openai/v1/chat/completions",
}

MODELS_URLS = {
    "openai": "https://api.openai.com/v1/models",
    "gemini": "https://generativelanguage.googleapis.com/v1beta/openai/models",
    "openrouter": "https://openrouter.ai/api/v1/models",
    "opencode": "https://opencode.ai/zen/v1/models",
}

ENV_KEYS = {
    "gemini": "GEMINI_API_KEY",
    "openrouter": "OPENROUTER_API_KEY",
    "opencode": "OPENCODE_API_KEY",
}

PROVIDER_LABELS = {
    "openai": "OpenAI",
    "gemini": "Gemini",
    "openrouter": "OpenRouter",
    "opencode": "OpenCode Zen",
    "custom": "custom API",
}


def strip_json_fences(raw: str) -> str:
    """Strip optional <think> blocks, Markdown code fences, and leading prose around JSON."""
    text = (raw or "").strip()
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.IGNORECASE | re.DOTALL).strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].lstrip().startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    if text and not text.startswith("{"):
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end > start:
            text = text[start : end + 1].strip()
    return text


def validate_custom_url(url: str) -> str:
    """Allow HTTPS anywhere or localhost/127.0.0.1 HTTP for local gateways."""
    clean = (url or "").strip().rstrip("/")
    if not clean:
        raise HTTPException(400, "Enter a custom API base URL.")
    parsed = urlparse(clean)
    if parsed.scheme == "https" and parsed.netloc:
        pass
    elif parsed.scheme == "http" and parsed.hostname in ("127.0.0.1", "localhost"):
        pass
    else:
        raise HTTPException(
            400,
            "Custom API URL must use https:// (or http://localhost / http://127.0.0.1).",
        )
    if not clean.endswith("/chat/completions"):
        clean = clean + "/chat/completions"
    return clean


def save_key(provider: str = "openai", key: str = "", base_url: str = "") -> None:
    if provider not in SUPPORTED_PROVIDERS:
        raise HTTPException(400, "Unknown AI provider.")
    if key:
        keyring.set_password(SERVICE, provider, key.strip())
    elif keyring.get_password(SERVICE, provider):
        keyring.delete_password(SERVICE, provider)
    if provider == "custom":
        if base_url.strip():
            keyring.set_password(SERVICE, "custom_url", validate_custom_url(base_url))
        elif not key and keyring.get_password(SERVICE, "custom_url"):
            keyring.delete_password(SERVICE, "custom_url")


def _get_key(provider: str) -> str | None:
    val = keyring.get_password(SERVICE, provider)
    if val:
        return val
    env_name = ENV_KEYS.get(provider)
    return os.environ.get(env_name) if env_name else None


def provider_status() -> dict:
    return {
        "openai": bool(_get_key("openai")),
        "gemini": bool(_get_key("gemini")),
        "openrouter": bool(_get_key("openrouter")),
        "opencode": bool(_get_key("opencode")),
        "custom": bool(_get_key("custom")),
        "customUrl": keyring.get_password(SERVICE, "custom_url") or "",
    }


def chat_endpoint(provider: str = "openai") -> tuple[str, str]:
    if provider not in SUPPORTED_PROVIDERS:
        raise HTTPException(400, "Unknown AI provider.")
    key = _get_key(provider)
    if not key:
        label = PROVIDER_LABELS[provider]
        raise HTTPException(400, f"Set your {label} key on the laptop first.")
    if provider == "custom":
        raw_url = keyring.get_password(SERVICE, "custom_url") or ""
        url = validate_custom_url(raw_url)
    else:
        url = DEFAULT_URLS[provider]
    return url, key


def post_chat(
    client: httpx.Client,
    provider: str,
    model: str,
    messages: list,
    *,
    json_mode: bool = True,
    extra: dict | None = None,
) -> str:
    """POST an OpenAI-compatible chat completion and return assistant message content."""
    url, key = chat_endpoint(provider)
    headers = {"Authorization": "Bearer " + key}
    if provider == "openrouter":
        headers["HTTP-Referer"] = "http://127.0.0.1"
        headers["X-Title"] = "Summit IELTS Academy"
    payload = {"model": model, "messages": messages, **(extra or {})}
    if json_mode:
        payload["response_format"] = {"type": "json_object"}
    resp = client.post(url, headers=headers, json=payload)
    if (
        json_mode
        and provider in ("openrouter", "opencode", "custom")
        and resp.status_code in (400, 422)
    ):
        body_lower = (resp.text or "").lower()
        if any(
            token in body_lower
            for token in ("response_format", "json_object", "structured")
        ):
            payload.pop("response_format", None)
            resp = client.post(url, headers=headers, json=payload)
    resp.raise_for_status()
    return resp.json()["choices"][0]["message"]["content"]


def _is_zero_price(value) -> bool:
    if value is None or value == "":
        return False
    try:
        return float(value) == 0.0
    except (TypeError, ValueError):
        return False


def _normalize_openrouter(items: list) -> list[dict]:
    out = []
    for m in items:
        if not isinstance(m, dict):
            continue
        mid = str(m.get("id") or "").strip()
        if not mid or mid.startswith("~"):
            continue
        arch = m.get("architecture") or {}
        out_mods = arch.get("output_modalities")
        if isinstance(out_mods, list) and out_mods:
            mods_lower = {str(x).lower() for x in out_mods}
            if "text" not in mods_lower or "audio" in mods_lower or "image" in mods_lower:
                continue
        pricing = m.get("pricing") or {}
        free = mid.endswith(":free") or (
            _is_zero_price(pricing.get("prompt"))
            and _is_zero_price(pricing.get("completion"))
        )
        params = set(m.get("supported_parameters") or [])
        structured = "structured_outputs" in params or "response_format" in params
        try:
            context = int(m.get("context_length") or 0)
        except (TypeError, ValueError):
            context = 0
        out.append(
            {
                "id": mid,
                "name": str(m.get("name") or mid),
                "free": bool(free),
                "structured": bool(structured),
                "context": context,
                "recommended": False,
            }
        )
    return out


def _normalize_opencode(items: list) -> list[dict]:
    out = []
    for m in items:
        if not isinstance(m, dict):
            continue
        mid = str(m.get("id") or "").strip()
        if not mid:
            continue
        if m.get("type") != "chat":
            continue
        apis = m.get("api") or {}
        if "chat-completions" not in apis:
            continue
        modalities = (m.get("modalities") or {}).get("output") or ["text"]
        if "text" not in [str(x).lower() for x in modalities]:
            continue
        cost_text = (m.get("cost") or {}).get("text") or {}
        in_price = (cost_text.get("input") or {}).get("price")
        out_price = (cost_text.get("output") or {}).get("price")
        free = mid.endswith("-free") or (
            _is_zero_price(in_price) and _is_zero_price(out_price)
        )
        structured = bool((m.get("capabilities") or {}).get("structured_output"))
        try:
            context = int((m.get("limit") or {}).get("context") or 0)
        except (TypeError, ValueError):
            context = 0
        out.append(
            {
                "id": mid,
                "name": str(m.get("name") or mid),
                "free": bool(free),
                "structured": bool(structured),
                "context": context,
                "recommended": False,
            }
        )
    return out


def _normalize_generic(items: list) -> list[dict]:
    out = []
    for m in items:
        if not isinstance(m, dict):
            continue
        mid = str(m.get("id") or "").strip()
        if not mid:
            continue
        free = mid.endswith(":free") or mid.endswith("-free")
        out.append(
            {
                "id": mid,
                "name": str(m.get("name") or mid),
                "free": free,
                "structured": True,
                "context": 0,
                "recommended": False,
            }
        )
    return out


def list_models(provider: str, free_only: bool = True) -> list[dict]:
    """Fetch and rank available chat models for a provider (never exposes API keys)."""
    if provider not in SUPPORTED_PROVIDERS:
        raise HTTPException(400, "Unknown AI provider.")
    if provider == "custom":
        raw_url = keyring.get_password(SERVICE, "custom_url") or ""
        chat_url = validate_custom_url(raw_url)
        url = re.sub(r"/chat/completions$", "/models", chat_url)
    else:
        url = MODELS_URLS[provider]
    headers = {}
    key = _get_key(provider)
    if key:
        headers["Authorization"] = "Bearer " + key
    if provider == "openrouter":
        headers["HTTP-Referer"] = "http://127.0.0.1"
        headers["X-Title"] = "Summit IELTS Academy"
    with httpx.Client(timeout=20, trust_env=False, follow_redirects=True) as client:
        resp = client.get(url, headers=headers)
        resp.raise_for_status()
        data = resp.json()
    items = data.get("data", data) if isinstance(data, dict) else data
    if not isinstance(items, list):
        return []
    if provider == "openrouter":
        models = _normalize_openrouter(items)
    elif provider == "opencode":
        models = _normalize_opencode(items)
    else:
        models = _normalize_generic(items)
    if free_only and provider in ("openrouter", "opencode"):
        models = [m for m in models if m["free"]]
    models.sort(
        key=lambda m: (
            not m["free"],
            not m["structured"],
            -min(int(m["context"] or 0), 1_000_000),
            m["id"],
        )
    )
    top_count = 0
    for m in models:
        if top_count >= 3:
            break
        if m["free"] and (m["structured"] or provider in ("openrouter", "opencode")):
            m["recommended"] = True
            top_count += 1
    return models
