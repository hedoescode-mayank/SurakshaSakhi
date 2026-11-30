# SurakshaSakhi 🦅

**A voice-first scam fire drill that teaches families to hang up before the real scammer calls.**

**Theme:** Everyday access for all  
**Languages:** Hindi · Hinglish · English  
**Runs with:** `docker compose up --build` — no API keys, no `.env`

[Run it in 2 minutes](#-run-it-in-2-minutes) · [Try the demo](#try-the-demo-in-60-seconds) · [What's different](#-whats-different) · [Architecture](#-architecture) · [API](#-api-reference) · [Tests](#-tests)

---

## The problem

Scammers posing as bank staff, courier/customs desks, or CBI/police (*"Digital Arrest"*) win by creating panic, urgency, and secrecy: *"Stay on the video call. Don't tell your family."*

Awareness pamphlets fail because they are read weeks earlier, calmly. The scam happens in a 30-second window of fear, usually to a parent or grandparent who is least familiar with smartphones.

| Metric | Figure | Source |
|---|---|---|
| **Cybercrime complaints (2025)** | **28.15 lakh** (~₹22,495 crore reported loss) | MHA / I4C NCRP |
| **Cybercrime FIRs (2024)** | **1,01,928** (72.6% financial fraud) | NCRB, Crime in India 2024 |
| **"Digital Arrest" reports (2024–25)** | **1.81 lakh+** (1,23,672 in 2024; 58,239 in 2025) | MHA / I4C |
| **Frozen via the 1930 helpline** | **₹7,000+ crore** across 23+ lakh alerts | I4C 1930 data |

---

## Our idea

**Practise the panic, safely.** A family member (with consent) receives a realistic but fake scam call. They are pressured to read out a clearly synthetic code. Whatever they do, Sakhi steps in calmly, in their own language, and explains exactly which manipulation trick was used. A spaced-repetition scheduler then brings the drill back at the right time.

This is **psychological inoculation** (a weakened dose of the manipulation, in a safe setting) combined with **Ebbinghaus spaced repetition** ([`backend/app/spaced_repetition.py`](backend/app/spaced_repetition.py)).

| Drill result | Streak | Score | Next difficulty | Next drill |
|---|---|---|---|---|
| ✅ **Passed** (refused / hung up) | `+1` | `+14` | Up (max Level 4) | `14 -> 30 -> 45` days (cap 60) |
| 🟡 **Hesitant** (delayed refusal) | kept | `+2` | Same | `7` days |
| ❌ **Failed** (shared the fake code) | reset to `0` | `−15` (floor 15) | Down toward Level 1 | `3` days |

**Four escalating scripts:** `OTP_KYC_BLOCK` → `UPI_COLLECT_TRAP` → `FAKE_COURIER_CUSTOMS` → `DIGITAL_ARREST`

---

## ⚡ Judge quick-check

| Criterion | What works in this repo |
|---|---|
| **Zero-key startup** | One command (`docker compose up --build`). Local bilingual NLP engine, Web Speech voice I/O, SQLite, and WebSocket handset all work offline from any cloud key. |
| **Consent-first safety** | Drills return `HTTP 403` until the family member consents via `/consent/{token}` or in-person voice confirmation. Enforced at the API layer, not just the UI. |
| **Three ways to deliver a call** | Browser call → real second phone ringing over WebSocket (QR pairing at `/handset/{code}`) → optional Twilio PSTN. |
| **Built for seniors** | 5-question voice onboarding picks one of three UIs: **Guardian Command**, **Saral Voice** (large targets, Hindi narration), or **Guided Shield**. |
| **Grounded in real cases** | 40 documented Indian cases, 22 states/UTs, 5 fraud categories, `NCRB 2024` and `MHA/I4C` figures. |
| **Anti-harm guardrails** | Never asks for or stores real OTP, UPI PIN, Aadhaar, or card numbers. Regex redaction, AI disclaimer, and no false "all-clear". |
| **Tested** | 6 end-to-end `pytest` suites covering consent, scheduling, redaction, triage, and certificates. |

---

## Try the demo in 60 seconds

1. Open [http://localhost:3000](http://localhost:3000) and click **Aarav Verma (Guardian)** (`aarav@surakshasakhi.in` / `sakhi123`).
2. Note **Shanta Dadi** is pending. Try starting her drill and watch it get blocked (`HTTP 403`) until consent is given.
3. Start a drill for **Sunita Verma** (consent granted). Use the mic (Chrome/Edge) or the quick-reply chips. Share the fake code on purpose and read the **Sakhi Reveal** debrief.
4. Open the QR code in the drill modal on a second phone (`/handset/{code}`) and watch it ring and speak the drill live over WebSocket.
5. Go to **Live Scam Check**, test `"someone says I'm under digital arrest"` (high risk) and an ambiguous prompt to verify the **`Uncertain — Do Not Assume Safe`** guard on low-risk results.
6. Log out (profile menu) and click **Kamla Devi (Senior Mode)** (`kamla@surakshasakhi.in` / `sakhi123`) to see the **Saral Voice** UI.

---

## 🔥 What's different

- **Practice, not pamphlets.** Fire drills build a reflex (*"hang up, call 1930"*) rather than just passive knowledge.
- **Consent is a hard gate.** Family safety tools can themselves feel invasive, so no drill runs without recorded consent.
- **Works on a ₹0 budget.** No telecom fees or API keys required. A second phone on the same network becomes the "scammer's phone".
- **Designed for the person most at risk.** Hindi narration, oversized controls, voice input, and graceful recovery from blank, noisy, or garbled speech.
- **Honest about uncertainty.** A `"low"` risk result never says `"safe"`. It states **`Uncertain — Do Not Assume Safe`** and points to the number on the back of the bank card, **1930**, and **cybercrime.gov.in**.

---

## Core features

### 1. Adaptive, voice-first onboarding
Five short bilingual questions (language, age bracket, digital comfort, elderly family, name), answered by voice or touch chips, select the interface:

| Mode | For | Highlights |
|---|---|---|
| **Guardian Command** | Adult children | Family progress, consent workflow, drill launcher, real-cases map, live scam check, reports, Garuda certificate |
| **Saral Voice (Senior)** | Parents and grandparents | `ui_scale: large`, Hindi/English audio on every card, one-tap practice, `1930` emergency card |
| **Guided Shield (Balanced)** | Confident users | Personal drills, streak tracker, direct voice triage |

### 2. Consented family setup
Add relatives naturally (*"Meri mummy Sunita ko add karo, umr 64, number 9820112233"*) via `POST /api/family/parse-voice`, or via the form. Every member starts as `consent_status: "pending"`.

### 3. Live scam triage with error recovery
Speak, type, or upload audio to `POST /api/scam-check/analyze`. Handled states: `speech_not_understood`, `quiet_noise` (`audio_confidence < 0.45`), `needs_clarification` (one targeted yes/no question), and `completed` (`high` / `medium` / `low`).

### 4. Real Indian cases and state map
`GET /api/real-cases` powers an interactive **22-state/UT tile map** across five categories (`digital_arrest`, `investment_task`, `bank_kyc_otp`, `upi_collect`, `courier_customs`), **40 documented cases**, a **5-point prevention guide**, and a **"Suniye"** audio mode for elders.

### 5. Garuda Family Shield certificate
Computed from live database state, not self-reported:

| Level | Title | Requirement |
|---|---|---|
| **1** | **Garuda Sachet Rakshak** | Share SurakshaSakhi awareness |
| **2** | **Garuda Parivar Kavach** | Add the target family phone numbers |
| **3** | **Maha Garuda Rakshak** | Every added family phone has consented and `>= 1` drill completed. Unlocks a downloadable PNG certificate |

---

## 🛡 Safety, privacy and non-harm

- **Synthetic codes only.** Drills use a fake 4-digit code (`1000`–`9999`) generated per session.
- **Automatic redaction** ([`backend/app/safety.py`](backend/app/safety.py)): 12–16 digit card/Aadhaar patterns and spoken OTP/PIN/CVV/MPIN digits are stored as `[REDACTED-SENSITIVE-NUMBER]` / `[REDACTED-CODE]`.
- **Transparent AI labelling:** Every assessment states *"AI-generated educational guidance — not an official bank, police, or telecom verification."*
- **No false all-clear** under any input.
- **Consent enforced server-side** (`HTTP 403` when pending).

<a id="known-limitations"></a>

## ⚠️ Known limitations

- **Browser speech recognition** works best in Chrome/Edge. On a LAN IP over plain HTTP, Chrome blocks the mic, so use `localhost`, an HTTPS tunnel, or the tap chips (ringtone and audio playback still work).
- **The default engine** is a deterministic rule-based bilingual NLP. Google Gemini is optional and only enhances conversation and audio transcription.
- **Triage is educational guidance**, not official bank, police, or telecom verification.
- **SQLite** is used for zero-setup portability. A multi-tenant production rollout would need a managed database and stronger session/rate-limiting controls.

---

## 🐳 Run it in 2 minutes

**Prerequisites:** Docker with Compose v2, free ports `3000` and `8000`, Chrome or Edge.

```bash
git clone https://github.com/hedoescode-mayank/SurakshaSakhi.git
cd SurakshaSakhi
docker compose up --build
```

| What | URL |
|---|---|
| **Web app** | [http://localhost:3000](http://localhost:3000) |
| **Swagger docs** | [http://localhost:8000/docs](http://localhost:8000/docs) |
| **Health check** | [http://localhost:8000/api/health](http://localhost:8000/api/health) |

On first boot the backend initializes SQLite inside the `sakhi_data:/app/data` volume, seeds two demo accounts, and passes its health check. The frontend (Nginx) starts only after the backend is healthy and proxies `/api/*` and `/ws/*` to `http://backend:8000`.

### Demo accounts

| Persona | Login | Password | Mode | Pre-loaded scenario |
|---|---|---|---|---|
| **Aarav Verma** | `aarav@surakshasakhi.in` | `sakhi123` | `guardian` | 3 elders: Sunita (`granted`, Lv 2), Harish (`granted`, 2-day refresher due), Shanta Dadi (`pending`, drills blocked) |
| **Kamla Devi** | `kamla@surakshasakhi.in` | `sakhi123` | `senior` | Large UI, Hindi narration, instant practice, and `1930` SOS |

<details>
<summary><b>Docker commands and troubleshooting</b></summary>

| Action | Command |
|---|---|
| Run detached | `docker compose up -d --build` |
| Service health | `docker compose ps` |
| Live logs | `docker compose logs -f` |
| Stop (keep data) | `docker compose down` |
| Stop and reset demo data | `docker compose down -v` |
| Run tests in container | `docker compose exec backend pytest -v` |

- **Docker not running:** Start Docker Desktop / `dockerd`.
- **Port in use:** Change `"3000:80"` / `"8000:8000"` in [`docker-compose.yml`](docker-compose.yml).
- **Mic blocked on companion phone:** See [Known limitations](#known-limitations).
- **Persistence:** Data persists in the named Docker volume `sakhi_data:/app/data`.

</details>

<details>
<summary><b>Optional: enable Gemini and real Twilio calls</b></summary>

Everything works without these. To enable them, run `cp .env.example .env` before `docker compose up --build`.

| Variable | Purpose | If unset |
|---|---|---|
| `GEMINI_API_KEY` | Richer conversation and audio transcription (`POST /api/voice/transcribe`) | Local bilingual engine |
| `GEMINI_MODEL` | Model ID | `gemini-2.5-flash` |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_PHONE_NUMBER` | Real outbound PSTN drills | Use Browser Call or QR Handset |
| `PUBLIC_BASE_URL` | Public HTTPS URL for Twilio webhooks | Twilio disabled |
| `DATABASE_PATH` | SQLite path | `./data/surakshasakhi.db` (`/tmp/...` on Vercel) |

</details>

---

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph Client ["Browser & Companion Devices (:3000)"]
        UI["React 18 + TypeScript + Vite SPA<br/>(Guardian / Senior / Balanced UI)"]
        Speech["Web Speech API & AudioContext"]
        Phone["Companion Phone (/handset/code)<br/>(QR paired)"]
        Consent["Consent Page (/consent/token)"]
    end

    subgraph Proxy ["Nginx (Docker)"]
        Nginx["/api/* & /ws/* proxy"]
    end

    subgraph Backend ["FastAPI Backend (:8000)"]
        API["REST + WebSocket<br/>(main.py)"]
        NLP["Bilingual Scam & Triage Engine<br/>(ai_engine.py)"]
        SR["Ebbinghaus Scheduler<br/>(spaced_repetition.py)"]
        Safety["PII Redaction & Guardrails<br/>(safety.py)"]
        DB[("SQLite volume")]
    end

    subgraph Optional ["Optional Integrations"]
        Gemini["Google Gemini"]
        Twilio["Twilio PSTN"]
    end

    UI <--> Speech
    UI --> Nginx
    Phone <-->|WebSocket| Nginx
    Consent --> Nginx
    Nginx <--> API
    API <--> NLP
    API <--> SR
    API <--> Safety
    API <--> DB
    NLP -.->|if GEMINI_API_KEY| Gemini
    API -.->|if TWILIO_*| Twilio
```

**Stack:** React 18 · TypeScript · Vite · FastAPI · SQLite · WebSocket · Web Speech API · Nginx · Docker Compose (optional: Google Gemini, Twilio)

<details>
<summary><b>Project layout</b></summary>

```text
.
├── docker-compose.yml               # backend + nginx frontend
├── .env.example                     # optional Gemini & Twilio
├── vercel.json, api/index.py        # optional serverless deploy
├── requirements.txt                 # serverless Python dependencies
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                  # REST, auth, consent, WebSocket hub, certificate logic
│   │   ├── database.py              # schema, PBKDF2 hashing, migrations, demo seed
│   │   ├── ai_engine.py             # Hindi/Hinglish/English parser, drill AI, triage
│   │   ├── scam_patterns.py         # 4 drill scripts & keyword patterns
│   │   ├── spaced_repetition.py     # Ebbinghaus scheduler
│   │   ├── real_cases_data.py       # 40 cases, 22-state map, I4C/NCRB stats
│   │   ├── safety.py                # redaction + disclaimers
│   │   ├── telephony.py             # HandsetHub & Twilio TwiML
│   │   └── config.py                # optional configuration detection
│   └── tests/test_api.py            # 6 pytest suites
├── frontend/
│   ├── Dockerfile, nginx.conf
│   └── src/ (App.tsx, api.ts, types.ts, utils/voice.ts, styles/clay.css, components/*)
└── docs/ (SurakshaSakhi_Pitch_Deck.pdf, generate_pitch_deck.py, YOUTUBE_DEMO_SCRIPT.md)
```

</details>

---

## 🔌 API reference

Interactive docs at [http://localhost:8000/docs](http://localhost:8000/docs).

| Group | Endpoints | Purpose |
|---|---|---|
| **Auth** | `POST /api/auth/signup` · `login` · `demo-login` · `logout` · `GET /api/auth/me` | PBKDF2-SHA256 accounts, session tokens, demo sign-in |
| **System** | `GET /api/health` · `GET /api/real-cases` | Capability flags; 40 cases, state map, stats |
| **Onboarding** | `POST /api/onboarding/parse-step` · `GET/POST /api/profiles` · `POST /api/profiles/{id}/share-awareness` · `GET /api/profiles/{id}/dashboard` | Bilingual parser, persona creation, Level 1 unlock, dashboard |
| **Family & consent** | `POST /api/family/parse-voice` · `POST /api/family/members` · `GET /api/consent/{token}` · `POST /api/consent/{token}/confirm` | Member creation and consent gate |
| **Drills** | `POST /api/drills/start` · `GET /api/drills/by-code/{code}` · `POST /api/drills/{id}/turn` · `POST /api/drills/{id}/answer` | Launch drill, multi-turn dialogue, schedule update |
| **Telephony** | `POST /api/telephony/twiml/{id}` · `POST /api/telephony/gather/{id}` · `WS /ws/handset/{code}` | Twilio webhooks, live handset signalling |
| **Triage** | `POST /api/scam-check/analyze` · `POST /api/voice/transcribe` | Risk triage with recovery; optional Gemini STT |

---

## ✅ Tests

```bash
cd backend && pip install -r requirements.txt && python -m pytest -v
```

| # | Test | Verifies |
|---|---|---|
| 1 | `test_health_starts_without_secret_keys` | Boots with zero keys |
| 2 | `test_voice_onboarding_adapts_guardian_vs_senior` | Hindi/Hinglish/English → correct UI mode |
| 3 | `test_family_consent_and_spaced_repetition_drill_flow` | `403` before consent, redaction, 14-day pass / 3-day fail intervals |
| 4 | `test_scam_checker_error_recovery_and_triage` | Noise/clarification states, high-risk detection, Aadhaar redaction, no false all-clear |
| 5 | `test_auth_and_three_level_garuda_certificate` | Signup/login and Level 1 → 3 progression |
| 6 | `test_real_cases_archive_and_state_map` | 40 cases, 22 states, 5 categories, prevention tips |

**Frontend dev (no Docker):** `cd frontend && npm install && npm run dev` (port `3000`, proxies `/api` and `/ws` to `:8000`) · `npm run build` for strict TypeScript check + production bundle.

---

## 📎 Presentation materials

- **8-Slide Hackathon Pitch Deck:** [`docs/SurakshaSakhi_Pitch_Deck.pdf`](docs/SurakshaSakhi_Pitch_Deck.pdf) (generated from [`docs/generate_pitch_deck.py`](docs/generate_pitch_deck.py))
- **YouTube Demo Script (< 3 min):** [`docs/YOUTUBE_DEMO_SCRIPT.md`](docs/YOUTUBE_DEMO_SCRIPT.md)

---

> **Educational Tool Notice:** SurakshaSakhi is an AI-assisted scam awareness and fire-drill training tool, not an official bank, police, or telecom verification service. **In a real cyber fraud emergency, dial `1930` or report at [`cybercrime.gov.in`](https://cybercrime.gov.in).**
