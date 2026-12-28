"""Tests for multi-provider online AI routing (OpenAI, Gemini, Custom) and key safety."""
import json
import httpx
import pytest
from fastapi import HTTPException
import ai_providers
import examiner
import server
from test_server import client


ESSAY = (
    "Free public transport can reduce congestion around schools and workplaces. "
    "In the long run the policy may also help households save money every month. "
    "However, local councils still need reliable funding to keep services frequent."
)


def _mock_store(monkeypatch):
    store = {}
    monkeypatch.setattr(ai_providers.keyring, "get_password", lambda svc, k: store.get((svc, k)))
    monkeypatch.setattr(ai_providers.keyring, "set_password", lambda svc, k, v: store.__setitem__((svc, k), v))
    monkeypatch.setattr(ai_providers.keyring, "delete_password", lambda svc, k: store.pop((svc, k), None))
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    monkeypatch.delenv("OPENCODE_API_KEY", raising=False)
    return store


def _fake_reply():
    mark = dict(band=7, sentence=1, reason="Clear point.", improve="Add data.")
    return dict(relevant=True, exercise="Write another example.", first=mark, second=mark, third=mark, fourth=mark)


def test_providers_status_hides_secrets(client, monkeypatch):
    _mock_store(monkeypatch)
    r = client.get("/api/providers")
    assert r.status_code == 200
    assert r.json() == {
        "openai": False,
        "gemini": False,
        "openrouter": False,
        "opencode": False,
        "custom": False,
        "customUrl": "",
    }

    assert client.post("/api/key", json={"provider": "gemini", "key": "secret-gem"}).status_code == 200
    assert client.post("/api/key", json={"provider": "custom", "key": "secret-cus", "baseUrl": "https://gateway.example.com/v1"}).status_code == 200

    status = client.get("/api/providers").json()
    assert status["gemini"] is True
    assert status["custom"] is True
    assert status["openai"] is False
    assert status["customUrl"] == "https://gateway.example.com/v1/chat/completions"
    assert "secret-gem" not in json.dumps(status)
    assert "secret-cus" not in json.dumps(status)


def test_custom_url_validation_blocks_non_https_remote():
    with pytest.raises(HTTPException) as exc:
        ai_providers.validate_custom_url("http://evil.example.com/v1")
    assert exc.value.status_code == 400
    assert ai_providers.validate_custom_url("http://127.0.0.1:8080/v1") == "http://127.0.0.1:8080/v1/chat/completions"
    assert ai_providers.validate_custom_url("https://api.example.com/v1/chat/completions") == "https://api.example.com/v1/chat/completions"


def test_assess_and_tutor_route_gemini_and_custom(client, monkeypatch):
    _mock_store(monkeypatch)
    calls = []

    def fake_post(self, url, **kw):
        calls.append((url, kw["headers"], kw["json"]))
        if "/api/chat" in url or url.endswith("/chat/completions"):
            payload = _fake_reply() if "assess" in kw.get("json", {}).get("messages", [{}])[0].get("content", "").lower() else {
                "evidence": "Free", "feedback": "Good point.", "next_exercise": "Expand it."
            }
            msg = {"content": json.dumps(payload)}
            return httpx.Response(200, json={"message": msg, "choices": [{"message": msg}]}, request=httpx.Request("POST", url))
        raise AssertionError(url)

    monkeypatch.setattr(httpx.Client, "post", fake_post)

    # Missing Gemini key -> 400
    assert client.post("/api/assess", json=dict(mode="paid", provider="gemini", consent=True, model="gemini-2.5-flash", kind="essay", task="Discuss transport.", answer=ESSAY)).status_code == 400

    ai_providers.save_key("gemini", "gem-key")
    ai_providers.save_key("custom", "cus-key", "https://my-proxy.example.com/v1")

    # Paid Gemini without consent -> 403
    assert client.post("/api/assess", json=dict(mode="paid", provider="gemini", consent=False, model="gemini-2.5-flash", kind="essay", task="Discuss transport.", answer=ESSAY)).status_code == 403

    # Gemini assess routes to OpenAI-compatible Gemini endpoint
    r = client.post("/api/assess", json=dict(mode="paid", provider="gemini", consent=True, model="gemini-2.5-flash", kind="essay", task="Discuss transport.", answer=ESSAY))
    assert r.status_code == 200
    assert calls[-1][0] == ai_providers.DEFAULT_URLS["gemini"]
    assert calls[-1][1]["Authorization"] == "Bearer gem-key"

    # Custom tutor routes to saved custom URL
    t = client.post("/api/tutor", json=dict(mode="paid", provider="custom", model="my-model", task="Discuss transport.", answer=ESSAY))
    assert t.status_code == 200
    assert calls[-1][0] == "https://my-proxy.example.com/v1/chat/completions"
    assert calls[-1][1]["Authorization"] == "Bearer cus-key"

    # Direct audio consent restricted to OpenAI
    a = client.post("/api/assess", json=dict(mode="paid", provider="gemini", consent=True, audioConsent=True, model="gemini-2.5-flash", kind="speech", task="Talk about home.", clips=["c1"]))
    assert a.status_code == 400


def test_correct_drill_word_card_route_and_strip_fences(client, monkeypatch):
    _mock_store(monkeypatch)
    ai_providers.save_key("gemini", "gem-key")
    ai_providers.save_key("custom", "cus-key", "https://my-proxy.example.com/v1")
    calls = []

    def fenced(obj):
        return "```json\n" + json.dumps(obj) + "\n```"

    def fake_post(self, url, **kw):
        calls.append((url, kw["headers"]))
        sys_prompt = kw["json"]["messages"][0]["content"]
        if "careful English teacher" in sys_prompt:
            raw = fenced(
                dict(
                    grammar="pass",
                    meaning="pass",
                    instruction="pass",
                    category="none",
                    fragment="",
                    correction="",
                    why="پاسخ صحیح است.",
                    tip="زمان فعل درست است.",
                )
            )
        elif "Create ONE original English" in sys_prompt:
            raw = fenced(
                dict(
                    context="",
                    question="My sister ___ to university every day.",
                    answer="commutes",
                    wrong1="commute",
                    wrong2="commuting",
                    why="فاعل مفرد است.",
                )
            )
        elif "Solve this" in sys_prompt or "explanation_fa" in sys_prompt:
            raw = fenced(
                dict(
                    answer="B",
                    relevant=True,
                    explanation_fa="فاعل مفرد است و فعل باید s بگیرد.",
                )
            )
        else:
            raw = fenced(
                dict(
                    fa="سفر روزانه",
                    pos="verb",
                    level="B2",
                    topic="travel",
                    phrase="commute to work",
                    family="commuter",
                    syn="travel",
                    ant="",
                    examples=[
                        "I commute by train every morning.",
                        "Many residents commute to the city centre.",
                    ],
                )
            )
        msg = {"content": raw}
        return httpx.Response(200, json={"message": msg, "choices": [{"message": msg}]}, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx.Client, "post", fake_post)
    monkeypatch.setattr("secrets.randbelow", lambda n: 1)

    c = client.post(
        "/api/correct",
        json=dict(
            mode="paid",
            provider="gemini",
            consent=True,
            model="gemini-2.5-flash",
            kind="exercise",
            task="Rewrite: It rose.",
            reference="It increased.",
            answer="It went up.",
        ),
    )
    assert c.status_code == 200 and c.json()["verdict"] == "correct"
    assert calls[-1][0] == ai_providers.DEFAULT_URLS["gemini"]
    assert calls[-1][1]["Authorization"] == "Bearer gem-key"

    d = client.post(
        "/api/drill",
        json=dict(
            mode="paid",
            provider="custom",
            consent=True,
            model="my-model",
            category="agreement",
            topic="Verbs",
            example="She run",
            correction="She runs",
            style="gap",
            theme="Travel",
            level=0,
            avoid=[],
        ),
    )
    assert d.status_code == 200 and d.json()["answer"] == "commutes"
    assert calls[-1][0] == "https://my-proxy.example.com/v1/chat/completions"

    w = client.post(
        "/api/word-card",
        json=dict(word="commute", mode="paid", provider="gemini", consent=True, model="gemini-2.5-flash"),
    )
    assert w.status_code == 200 and w.json()["fa"] == "سفر روزانه"
    assert calls[-1][0] == ai_providers.DEFAULT_URLS["gemini"]


def test_strip_json_fences_helper():
    assert ai_providers.strip_json_fences('```json\n{"ok": true}\n```') == '{"ok": true}'
    assert ai_providers.strip_json_fences('```\n{"ok": true}\n```') == '{"ok": true}'
    assert ai_providers.strip_json_fences('  {"ok": true}  ') == '{"ok": true}'
    assert ai_providers.strip_json_fences('<think>reasoning here</think>\n```json\n{"ok": true}\n```') == '{"ok": true}'
    assert ai_providers.strip_json_fences('Sure, here is the JSON:\n{"ok": true}\nDone.') == '{"ok": true}'


def test_list_openrouter_free_models(client, monkeypatch):
    _mock_store(monkeypatch)
    catalog = {
        "data": [
            {
                "id": "openrouter/auto",
                "name": "Auto Router",
                "architecture": {"output_modalities": ["text"]},
                "pricing": {"prompt": "-1", "completion": "-1"},
                "supported_parameters": ["response_format"],
                "context_length": 1000000,
            },
            {
                "id": "~z-ai/glm-latest:free",
                "name": "Alias",
                "architecture": {"output_modalities": ["text"]},
                "pricing": {"prompt": "0", "completion": "0"},
                "supported_parameters": ["response_format"],
                "context_length": 1000000,
            },
            {
                "id": "google/lyria-4",
                "name": "Audio Only",
                "architecture": {"output_modalities": ["text", "audio"]},
                "pricing": {"prompt": "0", "completion": "0"},
                "supported_parameters": ["response_format"],
                "context_length": 1000000,
            },
            {
                "id": "nvidia/nemotron-free-unstructured:free",
                "name": "Nemotron No JSON",
                "architecture": {"output_modalities": ["text"]},
                "pricing": {"prompt": "0", "completion": "0"},
                "supported_parameters": [],
                "context_length": 1000000,
            },
            {
                "id": "google/gemma-4-31b-it:free",
                "name": "Gemma 4 31B",
                "architecture": {"output_modalities": ["text"]},
                "pricing": {"prompt": "0", "completion": "0"},
                "supported_parameters": ["response_format"],
                "context_length": 262144,
            },
            {
                "id": "z-ai/glm-5.3:free",
                "name": "GLM 5.3 Free",
                "architecture": {"output_modalities": ["text"]},
                "pricing": {"prompt": "0", "completion": "0"},
                "supported_parameters": ["structured_outputs", "response_format"],
                "context_length": 1048576,
            },
            {
                "id": "anthropic/claude-sonnet-4",
                "name": "Claude Paid",
                "architecture": {"output_modalities": ["text"]},
                "pricing": {"prompt": "0.000003", "completion": "0.000015"},
                "supported_parameters": ["response_format"],
                "context_length": 200000,
            },
        ]
    }

    def fake_get(self, url, **kw):
        assert url == ai_providers.MODELS_URLS["openrouter"]
        return httpx.Response(200, json=catalog, request=httpx.Request("GET", url))

    monkeypatch.setattr(httpx.Client, "get", fake_get)
    r = client.get("/api/providers/openrouter/models?free_only=1")
    assert r.status_code == 200
    ids = [m["id"] for m in r.json()["models"]]
    assert ids == [
        "z-ai/glm-5.3:free",
        "google/gemma-4-31b-it:free",
        "nvidia/nemotron-free-unstructured:free",
    ]
    assert r.json()["models"][0]["recommended"] is True


def test_list_opencode_free_models(client, monkeypatch):
    _mock_store(monkeypatch)
    catalog = {
        "data": [
            {
                "id": "paid-chat",
                "name": "Paid Model",
                "type": "chat",
                "api": {"chat-completions": {}},
                "modalities": {"output": ["text"]},
                "cost": {"text": {"input": {"price": 1.0}, "output": {"price": 2.0}}},
                "capabilities": {"structured_output": True},
                "limit": {"context": 200000},
            },
            {
                "id": "not-chat",
                "name": "Embed",
                "type": "embedding",
                "api": {"chat-completions": {}},
                "modalities": {"output": ["text"]},
                "cost": {"text": {"input": {"price": 0}, "output": {"price": 0}}},
            },
            {
                "id": "mimo-v2.6-flash-free",
                "name": "MiMo Free",
                "type": "chat",
                "api": {"chat-completions": {}},
                "modalities": {"output": ["text"]},
                "cost": {"text": {"input": {"price": 0}, "output": {"price": 0}}},
                "capabilities": {"structured_output": False},
                "limit": {"context": 200000},
            },
            {
                "id": "deepseek-v4.1-flash-free",
                "name": "DeepSeek Free",
                "type": "chat",
                "api": {"chat-completions": {}},
                "modalities": {"output": ["text"]},
                "cost": {"text": {"input": {"price": 0}, "output": {"price": 0}}},
                "capabilities": {"structured_output": True},
                "limit": {"context": 200000},
            },
            {
                "id": "big-pickle",
                "name": "Big Pickle",
                "type": "chat",
                "api": {"chat-completions": {}},
                "modalities": {"output": ["text"]},
                "cost": {"text": {"input": {"price": 0}, "output": {"price": 0}}},
                "capabilities": {"structured_output": True},
                "limit": {"context": 200000},
            },
        ]
    }

    def fake_get(self, url, **kw):
        assert url == ai_providers.MODELS_URLS["opencode"]
        return httpx.Response(200, json=catalog, request=httpx.Request("GET", url))

    monkeypatch.setattr(httpx.Client, "get", fake_get)
    r = client.get("/api/providers/opencode/models?free_only=1")
    assert r.status_code == 200
    ids = [m["id"] for m in r.json()["models"]]
    assert ids == ["big-pickle", "deepseek-v4.1-flash-free", "mimo-v2.6-flash-free"]


def test_post_chat_retries_without_response_format_and_routes_new_providers(client, monkeypatch):
    _mock_store(monkeypatch)
    ai_providers.save_key("openrouter", "or-key")
    ai_providers.save_key("opencode", "oc-key")
    seen = []

    def fake_post(self, url, **kw):
        seen.append((url, kw["headers"], dict(kw["json"])))
        if url == ai_providers.DEFAULT_URLS["openrouter"] and "response_format" in kw["json"]:
            return httpx.Response(
                400,
                json={"error": {"message": "response_format json_object is not supported by this model"}},
                request=httpx.Request("POST", url),
            )
        msg_sys = kw["json"]["messages"][0]["content"]
        if "careful English teacher" in msg_sys:
            content = json.dumps(
                dict(
                    grammar="pass",
                    meaning="pass",
                    instruction="pass",
                    category="none",
                    fragment="",
                    correction="",
                    why="پاسخ صحیح است.",
                    tip="عالی است.",
                )
            )
        else:
            content = json.dumps(_fake_reply())
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": content}}]},
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(httpx.Client, "post", fake_post)

    # OpenRouter retries once without response_format and sends attribution headers
    c = client.post(
        "/api/correct",
        json=dict(
            mode="paid",
            provider="openrouter",
            consent=True,
            model="nvidia/nemotron-free-unstructured:free",
            kind="exercise",
            task="Rewrite: It rose.",
            reference="It increased.",
            answer="It went up.",
        ),
    )
    assert c.status_code == 200 and c.json()["verdict"] == "correct"
    assert len(seen) == 2
    assert seen[0][0] == ai_providers.DEFAULT_URLS["openrouter"]
    assert seen[0][1]["HTTP-Referer"] == "http://127.0.0.1"
    assert seen[0][1]["X-Title"] == "Summit IELTS Academy"
    assert "response_format" in seen[0][2]
    assert "response_format" not in seen[1][2]

    # OpenCode Zen routes to inference/openai/v1/chat/completions
    a = client.post(
        "/api/assess",
        json=dict(
            mode="paid",
            provider="opencode",
            consent=True,
            model="deepseek-v4.1-flash-free",
            kind="essay",
            task="Discuss transport.",
            answer=ESSAY,
        ),
    )
    assert a.status_code == 200
    assert seen[-1][0] == ai_providers.DEFAULT_URLS["opencode"]
    assert seen[-1][1]["Authorization"] == "Bearer oc-key"
