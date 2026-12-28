# Summit — IELTS Academic Learning Platform

**Offline-first, bilingual (English / Persian) IELTS Academic preparation academy** packaged as a native Windows desktop app (Rust / Tauri 2) with a React 19 + TypeScript UI and a local Python (FastAPI + SQLite + FSRS + Whisper + Kokoro-82M) backend.

> **آکادمی شخصی و آفلاین آمادگی آیلتس آکادمیک (دوزبانهٔ انگلیسی و فارسی)** — همراه با برنامهٔ ۹۰ روزهٔ تطبیقی، بانک ۹٬۱۶۸ واژه‌ای و FSRS، ۱۱۸ مبحث گرامر، ۴ آزمون جامع زمان‌دار، صدای عصبی آفلاین Kokoro-82M، کشف زندهٔ مدل‌های رایگان **OpenRouter** و **OpenCode Zen**، و پوستهٔ بومی دسکتاپ ویندوز با Rust / Tauri 2.
>
> **Persian Docs:** [راهنمای کامل فارسی (README_FA.md)](README_FA.md) · [گزارش کالیبراسیون نمره‌دهی (docs/CALIBRATION_FA.md)](docs/CALIBRATION_FA.md) · [منابع واژگان (docs/WORD_SOURCES.md)](docs/WORD_SOURCES.md)

---

## Screenshots

| Today — Midnight Fjord (Dark) | Today — Alpine Daylight (Light) |
| --- | --- |
| ![Today Dark](docs/screenshots/today-dark.png) | ![Today Light](docs/screenshots/today-light.png) |

| Guided 3-Step Lesson (EN/FA BiDi Fixed) | `Ctrl+K` Bilingual Command Palette |
| --- | --- |
| ![Lesson View](docs/screenshots/lesson-fixed-top-dark.png) | ![Command Palette](docs/screenshots/command-palette-dark.png) |

| OpenRouter & OpenCode Zen Free-Model Discovery | Academic Writing Charts (Light) |
| --- | --- |
| ![Settings Free Models](docs/screenshots/settings-openrouter-dark.png) | ![Writing Light](docs/screenshots/writing-light.png) |

| Multi-User Learner Profiles & Local-First Sync |
| --- |
| ![Learner Profiles](docs/screenshots/profiles-modal-dark.png) |

---

## Key Features

### Structured & Adaptive Study
- **90-day intensive IELTS Academic study plan** with manual day switching, progress tracking, XP, and daily target activities.
- **Starting placement assessment** across Grammar, Vocabulary, Reading, Listening, Writing, and Speaking with recommended next lessons.
- **Adaptive practice engine** prioritizing recent mistakes, overdue spaced-repetition items, low mock-exam scores, and weak Writing/Speaking criteria.
- **Mistake journal** categorized by error type (agreement, tense, auxiliary, articles, number, reading, listening, task, etc.) with retry flow and resolution history.

### Grammar & Vocabulary
- **75 bilingual lessons** restructured into a clear **3-step guided flow**:
  1. Lesson & practice (BiDi-safe English/Persian tables, multiple-choice quizzes, and interactive LTR word-order builder)
  2. Revision draft (*From draft to answer*)
  3. Extra tools (*Grammar Lab* & *Recall* flashcards)
- **Grammar Lab**: **118 topics**, **708 examples** with highlighted targets, **28 conjugation/transformation forms**, **23 Q&A templates**, and **106 Persian-speaker translation & repair exercises** (including common L1 transfer errors).
- **Vocabulary Bank**: **9,168 unique entries** (A1–C2) with Persian glosses, definitions, WordNet relations, collocations, Oxford 3000/5000 & CEFR-J overlays, **663 academic words**, **60 curated IELTS 7+ words**, and custom card creation/Anki CSV import.
- **FSRS Spaced Repetition** (`py-fsrs`), **160 commonly confused word drills** (40 pairs), and **1,542 phrase dictation exercises**.

### Skills, Mock Exams & Neural Audio
- **4 full-length timed IELTS Academic mock exams** (Listening 30m, Reading 60m, Writing 60m, Speaking 14m) covering official computer-delivered question types, passage highlighting, personal notes, archive & retake, and accuracy breakdown by question type.
- **Writing Studio**: **8 Task 1/Task 2 formats** plus full **Band 7+ model answers**, key phrases, and Persian analytical commentary (also unlocked post-submission for all 4 mocks).
- **Neural TTS Engine** (`tts_engine.py`):
  - **Kokoro-82M** (default offline 24 kHz neural TTS — used to synthesize all 16 listening mock tracks, 24 detail-listening clips, and 2 placement WAVs).
  - **Edge Neural TTS** (`--engine edge`, GB/AU/US voices), **Gemini 2.5 Flash TTS** (`--engine gemini`), and offline **Piper** fallback.
- **Speaking Studio & Pronunciation Evidence**: local recording/upload, `faster-whisper` transcription, `Praat` pitch span & pause detection, and `Wav2Vec2 ONNX` phoneme alignment with balanced replay selection (`worst_two < -4.0`, verified on SpeechOcean762: `69.2%` precision, `-85.8%` false flags).

### Windows Desktop Experience & Privacy
- **Native Windows shell (Rust / Tauri 2)** with zero console window, branded splash screen, port health verification (`summit-academy-v1`), **System Tray** (`Open Summit`, `Reload App`, `Quit Summit`), and clean child-process shutdown.
- **System Diagnostics (`GET /api/health`)** inside `Settings` showing live status of Local server, Ollama (`18337`), Kokoro-82M TTS, Wav2Vec2 ONNX acoustic model, and configured online provider keys (never exposing secrets).
- **Offline Persian font (`Vazirmatn`)**, **Alpine Daylight** (Light) & **Midnight Fjord** (Dark) themes, responsive mobile layout (`390×844` with zero horizontal overflow), and styled native controls.
- **LAN phone pairing** (`Pair phone.cmd`) using ephemeral per-session TLS certificates and a 10-minute one-time PIN.
- **ZIP Backup & Restore** containing progress, mistake logs, assessments, and local recordings.
- **Multi-User Profiles & Local-First Sync Protocol v1** (`backend/profiles.py`, `src/components/ProfileModal.tsx`): create, switch, rename, delete, and customize multiple learner profiles (each with its own name, avatar color, target band, and completely isolated SQLite study progress; legacy single-user `progress` migrates automatically with zero loss). Sync across devices offline via **Export/Import JSON snapshot merge** or connect an optional **Remote Sync Server URL** (HTTPS/localhost, bearer token stored in OS Keyring) with deterministic, non-destructive merging (`day`, `done`, `cards`, `correctionLog`, `draft`, `mocks`, etc.).
- **Fresh-clone safety:** `GET /api/course` returns `[]` cleanly when `private/course.json` is absent, so the app opens without crashing on fresh GitHub clones.

---

## Project Structure

```text
English-Learning-Platform/
├── src/
│   ├── main.tsx              # App shell, navigation, 3-step Lesson/Quiz UX, Settings
│   ├── components/           # React UI modules (Grammar, Vocabulary, Mock, WritingLab, CommandPalette...)
│   ├── lib/                  # Domain logic, FSRS queues, reading/listening banks, AI provider helpers
│   └── styles/               # Alpine Daylight (Light) & Midnight Fjord (Dark) design tokens & CSS
├── backend/
│   ├── server.py             # FastAPI local server, SQLite state, /api/health, /api/providers, /api/profiles, /api/sync/*
│   ├── profiles.py           # Multi-user learner profiles & non-destructive Sync Protocol v1 merge engine
│   ├── launch.py             # Local Windows launcher (browser & LAN pairing mode)
│   ├── ai_providers.py       # Multi-provider router (OpenRouter, OpenCode Zen, Gemini, OpenAI, Custom)
│   ├── examiner.py           # Writing & Speaking rubric evaluator + acoustic evidence
│   ├── acoustics.py          # Praat pitch/pause analysis & Wav2Vec2 ONNX phoneme alignment
│   ├── tts_engine.py         # Kokoro-82M (default offline), Edge Neural, Gemini TTS, Piper fallback
│   └── ...                   # correction, drill, word_coach, speech_api, deck_import, study_archive
├── data/                     # Static curriculum, grammar, lexicon overlays, timings & exam banks (.txt/.json)
├── scripts/
│   ├── audio/                # TTS rendering, audit, detail/placement audio, phoneme model installer
│   ├── benchmarks/           # Official/typed Writing, Speaking & SpeechOcean762 evaluation scripts
│   └── lexicon/              # Lexicon builder, OCR/corpus audits, pattern publisher, TLS phone check
├── tests/
│   ├── unit/                 # 28 Vitest test files (93 unit tests)
│   ├── backend/              # 21 Pytest files (109 backend/AI/TTS tests)
│   └── e2e/                  # 23 Playwright browser QA scripts
├── src-tauri/                # Rust / Tauri 2 native Windows desktop shell & System Tray
├── public/                   # Offline Vazirmatn fonts, rendered MP3/WAV audio, lexicon packs & notices
├── docs/                     # CALIBRATION_FA.md, WORD_SOURCES.md, and README screenshots
├── index.html
├── package.json
├── vite.config.ts
├── requirements.txt
├── pyproject.toml
├── Start Summit.cmd
├── Pair phone.cmd
└── Create Desktop Shortcut.cmd
```

---

## Hybrid Architecture

| Layer | Stack | Responsibility |
| --- | --- | --- |
| **Desktop Shell** | Rust / Tauri 2 (`src-tauri/`) | Native window, splash screen, System Tray, hidden spawning & cleanup of `Ollama` and `server.py`, logging to `private/desktop-server.log`, exact `Host: 127.0.0.1:<port>` readiness probe |
| **Frontend UI** | React 19 + TypeScript + Vite 8 | Bilingual UI/UX, Light/Dark CSS tokens, `Ctrl+K` Command Palette, 3-step Lesson flow, charts, mock exam runner, FSRS deck UI |
| **Backend & AI/Audio** | Python 3.13 + FastAPI + SQLite + SQLAlchemy | Progress state API, `py-fsrs` scheduler, `faster-whisper`, `kokoro-onnx`, `parselmouth` (Praat), `onnxruntime` (Wav2Vec2), multi-provider LLM router, ZIP archive backup |

---

## AI Providers & Free Cloud Models

All online calls require **explicit per-request user confirmation** — no silent fallback from local AI to paid/online APIs ever happens.

- **Local (Free & Private):** Ollama on `127.0.0.1:18337` (`OLLAMA_NO_CLOUD=1`) supporting `qwen3.5:4b` and `qwen3.5:9b`.
- **OpenRouter (Free & Paid):** One-click live discovery (`Find free models · یافتن مدل‌های رایگان`) filters out routers/aliases/audio-only models and ranks `$0` text chat models with `structured_output / response_format` first. Supports `OPENROUTER_API_KEY` env var or Windows Keyring.
- **OpenCode Zen (Free & Paid):** One-click live discovery from `opencode.ai/zen/v1/models` filters `$0` `chat-completions` models and routes through `opencode.ai/inference/openai/v1/chat/completions`. Supports `OPENCODE_API_KEY` env var or Windows Keyring.
- **Google Gemini**, **OpenAI** (including optional opt-in direct audio assessment with `gpt-audio-1.5`), and **Custom OpenAI-compatible** endpoints (HTTPS remote or `localhost` / `127.0.0.1`).
- Automatic JSON compatibility layer: strips `<think>...</think>` blocks, Markdown code fences, and prose wrappers, and retries once without `response_format` when a free model rejects strict JSON mode.

> **Honest Calibration Note:** On local benchmarks ([docs/CALIBRATION_FA.md](docs/CALIBRATION_FA.md)), both `qwen3.5:4b` and `qwen3.5:9b` compressed Band 7+ essays toward 5.0–6.0 (`MAE ≈ 1.44` on 16 typed essays, `0/8` Band 7+ detected). Use AI bands as practice feedback rather than official score predictions, and benchmark stronger online models before relying on band estimates.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` / `Cmd+K` | Open bilingual Quick Jump Command Palette (all pages, 75 lessons, 118 grammar topics) |
| `Alt+T` | Toggle Light / Dark theme (*Alpine Daylight* / *Midnight Fjord*) |
| `Alt+F` | Toggle fullscreen Focus mode |
| `Esc` | Close Command Palette or mobile navigation drawer |

---

## Getting Started

### Prerequisites
- **Node.js** 20+ and npm
- **Python** 3.13 (recommended via `uv`)
- **ffmpeg** & **ffprobe** (for audio rendering/verification)
- **Rust / Cargo** + MSVC Build Tools (only if rebuilding the Tauri 2 Windows executable)
- **Ollama** (optional, for local offline AI models `qwen3.5:4b` / `qwen3.5:9b`)

### 1. Install Dependencies & Build Frontend
```powershell
npm ci
npm run build
```

### 2. Set Up Python Environment
```powershell
uv venv --python 3.13
uv pip install -r requirements.txt
```

### 3. Run in Browser (Web Mode)
```powershell
.\Start Summit.cmd
```
Or run directly:
```powershell
.venv\Scripts\python.exe backend\server.py
```

### 4. Build Native Windows Desktop App (Optional)
```powershell
cargo test --manifest-path src-tauri/Cargo.toml
cargo build --release --manifest-path src-tauri/Cargo.toml
Copy-Item -Force "src-tauri\target\release\summit-academy.exe" "Summit Desktop.exe"
```
Run `Create Desktop Shortcut.cmd` to create a Windows desktop shortcut with the Summit icon.

### Local Assets Note (Not Included in Git)
For privacy, size, and copyright reasons, personal data and large model weights stay outside this repository (see `.gitignore`):
- `private/` — SQLite study database, user recordings, `course.json`, personal `speak/Track *.mp3` audio, and downloaded model weights (Kokoro-82M ONNX, Piper voices, Wav2Vec2 phoneme ONNX).
- `../Books/` — Personal PDF reference books.
- `Summit Desktop.exe` and `src-tauri/target/` — Compiled binaries (build locally from source).
- Run `.venv\Scripts\python.exe scripts\audio\install_phones.py` to download the pinned Wav2Vec2 ONNX phoneme model with SHA-256 verification.

### Regenerating Neural Audio
```powershell
.venv\Scripts\python.exe scripts\audio\make_detail_audio.py --engine kokoro
.venv\Scripts\python.exe scripts\audio\make_placement_audio.py --engine kokoro
.venv\Scripts\python.exe scripts\audio\render.py --engine kokoro --force
.venv\Scripts\python.exe scripts\audio\audit.py
```
Pass `--engine edge` or `--engine gemini` to synthesize with Microsoft Edge Neural or Gemini 2.5 Flash TTS instead.

---

## Verification & Testing

```powershell
# TypeScript check, Vitest unit tests, and Vite 8 production build
npm run check
npm test
npm run build

# Python backend & AI/TTS/benchmark tests
.venv\Scripts\python.exe -m pytest -q

# Rust / Tauri launcher unit tests
cargo test --manifest-path src-tauri/Cargo.toml

# End-to-end Playwright QA (while backend/server.py is running)
npm run smoke
node tests/e2e/grammar-browser.mjs
node tests/e2e/validate.mjs
```

---

## Security & Privacy
- API keys are stored only in the OS Keyring (or local environment variables) and **never** returned to the browser or written into backups.
- Strict `Host` / `Origin` middleware (`127.0.0.1:<port>`) blocks cross-origin requests.
- `validate_custom_url` enforces `https://` for remote custom gateways (allowing `http://` only for `localhost` / `127.0.0.1`).
- Zero automatic fallback from local AI to online/paid providers.
- LAN phone pairing uses fresh per-session TLS certificates and a 10-minute one-time PIN.

---

## Roadmap
- Run writing/speaking calibration benchmarks against strong free/low-cost cloud models (OpenRouter / OpenCode Zen / Gemini) and publish results in `CALIBRATION_FA.md`.
- Expose `Gemini TTS` directly inside the UI voice selector alongside `Kokoro · local` and `OpenAI · paid`.
- Expand pronunciation validation to spontaneous free speech and improve recall alongside precision.
- Continue enriching remaining vocabulary collocations/estimated CEFR labels and adding more full mock exams.
- Optional standalone Windows MSI/NSIS installer bundling Python runtime and offline voice models.
