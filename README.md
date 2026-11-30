# SurakshaSakhi — Voice-First Scam Fire Drill & Family Shield

> **Hackathon Theme:** Everyday access for all  
> **One-Sentence Pitch:** A consented, bilingual (**Hindi / Hinglish / English**) voice fire-drill and family shield that trains parents, grandparents, and first-time smartphone users to recognize pressure tactics and hang up before real scammers strike.

[Quick Start with Docker](#-running-with-docker-compose-zero-keys-required) · [Why Fire Drills](#-the-problem-why-warnings-fail-in-panic) · [Core Features](#-core-features--user-journeys) · [Architecture](#%EF%B8%8F-system-architecture) · [API Reference](#-api-endpoints) · [Demo Accounts](#-built-in-demo-accounts) · [Local Dev & Tests](#-local-development--automated-tests)

---

## Judge Evaluation Quick-Check

| Evaluation Criterion | What Is Working in This Repository |
|---|---|
| **Zero-Key Startup** | Runs cleanly with `docker compose up --build` — **no `.env` file or API keys required**. Local Bilingual NLP Engine, Web Speech voice I/O, SQLite, and WebSocket Companion Handset work out of the box. |
| **Consent-First Family Safety** | Drills remain blocked until a family member grants explicit consent via `/consent/{token}` or voice confirmation. |
| **Evidence-Grounded Behavioral Science** | Combines **Inoculation Theory** (4 escalating synthetic scam scripts) with an **Ebbinghaus Spaced Repetition** scheduler (`3 -> 7 -> 14 -> 30 -> 45` days). |
| **3-Tier Live Voice Delivery** | (1) Interactive browser fire drill, (2) Real smartphone ringing over WebSocket via QR code (`/handset/{code}`), and (3) Optional Twilio PSTN telecom calls (`/api/telephony/*`). |
| **Adaptive Senior Accessibility** | 5-step voice onboarding morphs UI density into **Guardian Command Mode**, **Saral Voice Mode (Senior)** (large touch targets + Hindi narration), or **Guided Shield Mode (Balanced)**. |
| **Real Indian Case Grounding** | 40 documented news/cyber-police cases across **22 Indian states & UTs** mapped to **5 color-coded fraud categories** and official `NCRB 2024` / `MHA I4C 2024–2025` statistics. |
| **Strict Anti-Harm Guardrails** | Never requests or stores real OTPs, UPI PINs, Aadhaar, or card numbers; automatic regex redaction + AI guidance disclaimer + zero false "all-clear" reassurances. |

---

## Why SurakshaSakhi: The Problem & Behavioral Science

### The Problem (Published Official Figures)
Callers impersonating banks, FedEx/Customs courier desks, or CBI/Police officers (*"Digital Arrest"*) exploit panic, urgency, and secrecy (*"stay on video call, don't tell your family"*). Reading awareness pamphlets weeks earlier breaks down in the first 30 seconds of fear.

| Metric | Figure | Source |
|---|---|---|
| **National Cybercrime Complaints (2025)** | **28.15 Lakh** (~Rs. 22,495 crore reported loss) | MHA / I4C NCRP Advisories |
| **Registered Cybercrime FIRs (2024)** | **1,01,928** cases (72.6% financial fraud; Telangana 27,230, Karnataka 21,993, UP 11,073, Maharashtra 9,922) | NCRB Crime in India 2024 |
| **Digital Arrest Reports (2024–2025)** | **1.81 Lakh+** reports (1,23,672 in 2024; 58,239 in 2025) | MHA / I4C Disclosures |
| **Rapid Reporting Impact (`1930`)** | **Rs. 7,000+ Crore** frozen before withdrawal across 23+ lakh alerts | I4C 1930 Helpline Data |

### How Fire Drills + Spaced Repetition Work
Instead of passive tips, SurakshaSakhi applies **Psychological Inoculation Theory** and **Ebbinghaus Spaced Repetition** (`backend/app/spaced_repetition.py`):

1. **Practice with Synthetic Dummy Tokens Only:** During a voice drill, callers pressure the user to share a clearly fake session code (e.g., `4920`) across 4 structured scenarios (`OTP_KYC_BLOCK`, `UPI_COLLECT_TRAP`, `FAKE_COURIER_CUSTOMS`, `DIGITAL_ARREST`, levels 1–4).
2. **Immediate Calm Debrief ("Sakhi Reveal"):** Whether the family member refuses firmly, hesitates, or gives the dummy code, Sakhi steps in calmly in Hindi, Hinglish, or English to explain which exact manipulation trick was used.
3. **Adaptive Ebbinghaus Scheduling:**
   - **Passed** (refused / hung up): `+1` streak, `+14` immunity score, upgrades next scenario difficulty (`max Level 4`), schedules next drill in **`14 -> 30 -> 45` days** (capped at 60).
   - **Hesitant** (delayed refusal): keeps streak & level, `+2` score, schedules a **`7`-day** reinforcement drill.
   - **Failed** (shared synthetic code / stayed trapped): resets streak to `0`, `-15` score (floor `15`), drops difficulty toward Level 1, and schedules a gentle **`3`-day** refresher.

---

## Core Features & User Journeys

### 1. Duolingo-Style Onboarding & Adaptive Interfaces
- **Emotional Editorial Home & Mascot (`AuthHomePage.tsx`, `EmotionalBanner.tsx`):** Features the **Garuda** guardian mascot, rotating Hindi/English urgency messages, interactive **Catch the Scammer** corner mascot (`Scammer.tsx`), Signup/Login with PBKDF2-HMAC-SHA256 authentication, and one-click Demo logins.
- **Voice-First Persona Engine (`VoiceOnboarding.tsx`):** Asks 5 short bilingual questions (preferred language, age bracket, digital comfort, elderly family members, name) via Web Speech API or touch chips, then automatically selects one of three tailored interfaces:
  - **Guardian Command Mode (`GuardianDashboard.tsx`):** Family protection progress, consent workflow, pending actions, spaced-repetition drill launcher, Real Cases India map, Live Scam Check, Drill Reports, and Garuda Certificate.
  - **Saral Voice Mode — Senior (`SeniorDashboard.tsx`):** Oversized touch controls (`ui_scale: large`), built-in Hindi/English audio narration on cards, one-tap practice drill, and 1930 emergency card.
  - **Guided Shield Mode — Balanced (`BalancedDashboard.tsx`):** Personal drill practice cards, streak tracker, and direct voice scam triage.

### 2. Consented Family Setup (`/consent/{token}`)
- Guardians can add relatives by speaking naturally (*"Meri mummy Sunita ko add karo, umr 64, number 9820112233"*) via `/api/family/parse-voice` or using the structured form.
- Every new family member starts with `consent_status: "pending"`. Fire drills are **blocked at the API layer** (`HTTP 403`) until consent is recorded via the dedicated `/consent/{token}` confirmation page or in-person voice confirmation.

### 3. Three-Tier Live Scam Fire Drills
- **Live Browser Call (`DrillCallModal.tsx`):** Synthesizes an Indian phone ringtone (`AudioContext`), runs a multi-turn bilingual voice conversation using browser speech recognition/synthesis (or quick reply chips), evaluates the response, and records a full debrief.
- **Companion Smartphone Handset (`/handset/{code}`, `HandsetPage.tsx`):** Generates a live QR code (`qrcode`) for any family phone on the network. Opening `/handset/{session_code}` connects over WebSocket (`/ws/handset/{session_code}`) so a real second smartphone rings and speaks the drill live—zero telecom fees or keys needed.
- **Twilio PSTN Calling (`backend/app/telephony.py`):** When `TWILIO_*` and `PUBLIC_BASE_URL` are configured, `/api/drills/start` places real outbound PSTN calls handled via `/api/telephony/twiml/{drill_id}` and `/api/telephony/gather/{drill_id}`.

### 4. Real Indian Scam Cases & Interactive State Map (`RealCasesSection.tsx`)
- Powered by `backend/app/real_cases_data.py` (`GET /api/real-cases`).
- Displays national I4C/NCRB figures, an interactive **22-state & UT tile map of India** colored across **5 fraud categories** (`digital_arrest`, `investment_task`, `bank_kyc_otp`, `upi_collect`, `courier_customs`), **40 documented Indian scam cases**, a **5-point prevention guide**, and an interactive **"Suniye (Explain to Elders)"** audio narration mode.

### 5. Live Scam Triage & Graceful Error Recovery (`LiveScamChecker.tsx`)
- Speak or type what happened on a real suspicious call/message (`POST /api/scam-check/analyze`) or upload microphone audio (`POST /api/voice/transcribe` when Gemini is enabled).
- Handles real-world senior voice edge cases cleanly:
  - `speech_not_understood` — prompts calm retry when audio is blank or garbled
  - `quiet_noise` — flags low confidence (`audio_confidence < 0.45`) and guides clearer retry
  - `needs_clarification` — asks one targeted yes/no follow-up when clues are partial
  - `completed` — classifies `"high"`, `"medium"`, or `"low"` risk; importantly, **"low" never displays a false "safe" clearance**—it renders **"Uncertain — Do Not Assume Safe"** and points to card-back verification, **1930**, and **cybercrime.gov.in**.

### 6. Three-Level Garuda Family Shield Certificate (`GarudaCertificateSection.tsx`)
Computed strictly from live SQLite state (`compute_garuda_certificate`):
- **Level 1 (`Garuda Sachet Rakshak`):** Share SurakshaSakhi awareness (`POST /api/profiles/{profile_id}/share-awareness`).
- **Level 2 (`Garuda Parivar Kavach`):** Add target family phone numbers (`target_phones` based on household size).
- **Level 3 (`Maha Garuda Rakshak`):** Every added family phone has granted consent **and** at least 1 fire drill is completed; unlocks downloadable PNG certificate (`GARUDA-SS-*`) and printable view.

---

## 🐳 Running with Docker Compose (Zero Keys Required)

SurakshaSakhi is containerized with **two coordinated services** in [`docker-compose.yml`](docker-compose.yml) so judges and reviewers can launch the entire full-stack application in one command **with no `.env` file and no external API keys**.

### Prerequisites
- **Docker Engine / Docker Desktop** with **Docker Compose v2** (`docker compose version`)
- Ports **`3000`** (Frontend Nginx) and **`8000`** (FastAPI Backend) available on your machine
- Modern browser (**Chrome** or **Edge** recommended on `http://localhost:3000` for native Web Speech API microphone support)

### Step-by-Step Launch

1. **Clone the repository and enter the project directory:**
   ```bash
   git clone https://github.com/hedoescode-mayank/SurakshaSakhi.git
   cd SurakshaSakhi
   ```

2. **Start both services (no `.env` file needed):**
   ```bash
   docker compose up --build
   ```
   *(To run in the background instead, run `docker compose up -d --build`.)*

3. **Wait for the backend healthcheck:**
   - `surakshasakhi-backend` builds `python:3.12-slim`, initializes SQLite at `/app/data/surakshasakhi.db`, seeds the demo accounts (`aarav@surakshasakhi.in` and `kamla@surakshasakhi.in`), and passes `GET /api/health`.
   - `surakshasakhi-frontend` builds the React + TypeScript bundle on `node:22-alpine` and starts `nginx:1.27-alpine` only after `backend` reports `service_healthy`.

4. **Open the application:**
   - **Web App:** [http://localhost:3000](http://localhost:3000)
   - **Backend API & Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
   - **Health Endpoint:** [http://localhost:8000/api/health](http://localhost:8000/api/health)

### How the Containers Communicate
- [`frontend/nginx.conf`](frontend/nginx.conf) serves the compiled SPA on port `80` (mapped to host `3000`) and automatically proxies:
  - `/api/*` -> `http://backend:8000/api/`
  - `/ws/*` -> `http://backend:8000/ws/` (with WebSocket `Upgrade` headers for live Companion Handset ringing)
- Persistent SQLite state lives in the named Docker volume **`sakhi_data:/app/data`**, so your created families, drill logs, consent states, and Garuda certificates persist across restarts.

### Useful Docker Management Commands

| Action | Command |
|---|---|
| Build & run in foreground | `docker compose up --build` |
| Build & run detached | `docker compose up -d --build` |
| Check running services & health status | `docker compose ps` |
| Stream live backend + frontend logs | `docker compose logs -f` |
| Stop containers (keep SQLite data) | `docker compose down` |
| Stop containers & wipe SQLite volume to reset demo data | `docker compose down -v` |
| Run backend pytest suite inside container | `docker compose exec backend pytest -v` |

### Docker Troubleshooting
- **Docker daemon not running:** Start Docker Desktop / `dockerd` before running `docker compose up --build`.
- **Port `3000` or `8000` already in use:** Stop conflicting local dev servers or adjust `"3000:80"` / `"8000:8000"` in [`docker-compose.yml`](docker-compose.yml).
- **Microphone not prompting on Companion Phone over HTTP LAN:** Chrome blocks `getUserMedia` / Web Speech API on non-HTTPS LAN IPs (`http://192.168.x.x:3000`); on the companion handset, use `http://localhost:3000` on desktop or an HTTPS tunnel (`PUBLIC_BASE_URL` / ngrok / Cloudflare Tunnel), or use the built-in tap chips inside `/handset/{code}` (audio ringtone and playback still work over HTTP).

---

## Optional `.env` Configuration (Cloud LLM & Twilio PSTN)

Everything works without `.env` via the built-in bilingual NLP engine. To optionally enable **Google Gemini** (`google-genai`) or **real outbound Twilio PSTN calls**, copy [`.env.example`](.env.example) to `.env` before running `docker compose up --build`:

```bash
cp .env.example .env
```

| Variable | Purpose | Behavior When Unset / Placeholder |
|---|---|---|
| `GEMINI_API_KEY` | Optional Google Gemini API key for enhanced conversational turns & audio transcription (`/api/voice/transcribe`) | Uses deterministic Local Bilingual Hindi/Hinglish/English Engine |
| `GEMINI_MODEL` | Gemini model ID | Defaults to `gemini-2.5-flash` |
| `TWILIO_ACCOUNT_SID` | Twilio account SID for outbound telecom drills | Reports Twilio unconfigured; use Browser Call or Companion Handset QR |
| `TWILIO_AUTH_TOKEN` | Twilio auth token | Disabled |
| `TWILIO_PHONE_NUMBER` | Verified Twilio caller number | Disabled |
| `PUBLIC_BASE_URL` | Public HTTPS URL for Twilio TwiML webhooks (`/api/telephony/*`) | Disabled |
| `DATABASE_PATH` | SQLite file path inside backend (`docker-compose.yml` sets `/app/data/surakshasakhi.db`) | Defaults to `./data/surakshasakhi.db` locally (`/tmp/surakshasakhi.db` on Vercel) |

---

## Built-In Demo Accounts

The database initializer (`seed_demo_data` in [`backend/app/database.py`](backend/app/database.py)) seeds two ready-to-explore accounts automatically on first boot (no registration required—just click the Demo buttons on the home page or sign in manually):

| Persona | Email / Identifier | Password | Interface Mode | Pre-Loaded Scenario |
|---|---|---|---|---|
| **Guardian Command** (`Aarav Verma`) | `aarav@surakshasakhi.in` | `sakhi123` | `guardian` | Manages 3 elders: Sunita (`granted`, Lv 2), Harish (`granted`, missed last drill cue -> 2-day refresher due), and Shanta Dadi (`pending` consent -> blocks drills until approved; unlocks Level 3 Garuda Certificate once done). |
| **Senior Saral Voice** (`Kamla Devi`) | `kamla@surakshasakhi.in` | `sakhi123` | `senior` | `ui_scale: large`, auto Hindi narration, simplified high-contrast tactile controls, instant practice & 1930 SOS. |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client ["Browser & Companion Devices (:3000)"]
        UI["React 18 + TypeScript + Vite SPA<br/>(Guardian / Senior / Balanced UI)"]
        Speech["Web Speech API & AudioContext<br/>(Ringtone + Bilingual Voice)"]
        Phone["Companion Smartphone (/handset/code)<br/>(Paired via QR Code)"]
        Consent["Elder Consent Page (/consent/token)"]
    end

    subgraph Proxy ["Nginx Reverse Proxy (Docker)"]
        Nginx["/api/* & /ws/* Proxy"]
    end

    subgraph Backend ["FastAPI Backend (:8000)"]
        API["REST + WebSocket Server<br/>(backend/app/main.py)"]
        NLP["Bilingual Scam & Triage Engine<br/>(backend/app/ai_engine.py)"]
        SR["Ebbinghaus Scheduler<br/>(spaced_repetition.py)"]
        Safety["PII Redaction & Guardrails<br/>(safety.py)"]
        DB[("SQLite Volume<br/>sakhi_data:/app/data")]
    end

    subgraph Optional ["Optional Cloud Integrations"]
        Gemini["Google Gemini API<br/>(google-genai)"]
        Twilio["Twilio PSTN / TwiML<br/>(Real Phone Calls)"]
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
    NLP -.->|If GEMINI_API_KEY set| Gemini
    API -.->|If TWILIO_* set| Twilio
```

### Project Directory Layout

```text
.
├── docker-compose.yml               # Zero-key multi-container orchestration (backend + nginx frontend)
├── .env.example                     # Optional env template (Gemini & Twilio)
├── vercel.json                      # Vercel SPA + Python serverless deployment config
├── requirements.txt                 # Root serverless Python dependencies
├── api/
│   └── index.py                     # Vercel serverless FastAPI entrypoint
├── backend/
│   ├── Dockerfile                   # Python 3.12-slim backend container
│   ├── requirements.txt             # Backend Python dependencies (incl. pytest, uvicorn)
│   ├── app/
│   │   ├── main.py                  # FastAPI REST endpoints, auth, consent, WebSocket hub, certificate logic
│   │   ├── database.py              # SQLite schema, PBKDF2 hashing, safe migrations, demo seed data
│   │   ├── ai_engine.py             # Bilingual Hindi/Hinglish/English parser, drill AI & scam triage
│   │   ├── scam_patterns.py         # 4 structured Indian scam drill scripts & keyword patterns
│   │   ├── spaced_repetition.py     # Ebbinghaus interval & difficulty progression engine
│   │   ├── real_cases_data.py       # 40 documented cases, 22-state India map, I4C/NCRB stats, 5-point guide
│   │   ├── safety.py                # Regex redaction (Aadhaar/card/real OTP/PIN) + AI disclaimers
│   │   ├── telephony.py             # WebSocket HandsetHub & Twilio TwiML builders
│   │   └── config.py                # Placeholder-aware optional configuration loader
│   └── tests/
│       └── test_api.py              # End-to-end FastAPI TestClient suite (6 test suites)
├── frontend/
│   ├── Dockerfile                   # Node 22 build stage -> Nginx 1.27 Alpine runtime
│   ├── nginx.conf                   # SPA routing + /api and /ws WebSocket proxy
│   ├── index.html                   # Google Fonts (Playfair Display, DM Sans, Noto Sans Devanagari, Roboto Mono)
│   ├── public/assets/               # Garuda pixel-art mascot, Scammer interactive GIFs, hero visuals
│   └── src/
│       ├── App.tsx                  # Auth bootstrap, profile switcher, routes (/consent, /handset)
│       ├── api.ts                   # Typed REST client
│       ├── types.ts                 # Shared TypeScript interfaces
│       ├── utils/voice.ts           # Web Speech API STT/TTS + synthesized ringtone & tactile clicks
│       ├── styles/clay.css          # Warm parchment editorial styling, focus rings, reduced motion, Senior scaling
│       └── components/
│           ├── AuthHomePage.tsx             # Emotional story landing + Garuda mascot + Login/Signup + Demo buttons
│           ├── VoiceOnboarding.tsx          # 5-step Duolingo-style voice persona wizard
│           ├── GuardianDashboard.tsx        # Family protection dashboard, consent actions, drill launcher, tabs
│           ├── SeniorDashboard.tsx          # Saral Voice high-contrast large UI mode
│           ├── BalancedDashboard.tsx        # Guided Shield personal training mode
│           ├── DrillCallModal.tsx           # Live Browser Voice Call + QR Companion Handset + Sakhi Reveal
│           ├── HandsetPage.tsx              # Standalone companion smartphone WebSocket dialer (/handset/{code})
│           ├── ConsentPage.tsx              # Dedicated family consent confirmation page (/consent/{token})
│           ├── RealCasesSection.tsx         # 22-state India map, 5 color-coded fraud filters, 40 real cases
│           ├── LiveScamChecker.tsx          # Real-attack voice triage + error recovery flows
│           ├── GarudaCertificateSection.tsx # 3-level Garuda progress + downloadable HTML5 Canvas PNG badge
│           ├── EmotionalBanner.tsx          # Rotating anti-scam family reminder banner
│           ├── Scammer.tsx / Scammer.css    # Interactive corner Catch-the-Scammer mascot
│           └── BrandLogos.tsx               # Garuda brand mark & SVG identity
└── docs/
    ├── generate_pitch_deck.py       # Reproducible generator script for hackathon PDF deck
    ├── SurakshaSakhi_Pitch_Deck.pdf # 8-slide Round 2 presentation deck
    └── YOUTUBE_DEMO_SCRIPT.md       # Under-3-minute demo recording script
```

---

## API Endpoints

Interactive Swagger docs are served at **`http://localhost:8000/docs`** (local/Docker backend).

| Group | Method & Path | Purpose |
|---|---|---|
| **Auth** | `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/demo-login`, `GET /api/auth/me`, `POST /api/auth/logout` | PBKDF2-SHA256 user accounts, session tokens, instant Guardian/Senior demo sign-in |
| **System & Cases** | `GET /api/health`, `GET /api/real-cases` | Runtime capability status (`gemini_configured`, `twilio_configured`), 40 cases, 22-state map & NCRB/I4C stats |
| **Onboarding & Profiles** | `POST /api/onboarding/parse-step`, `GET /api/profiles`, `POST /api/profiles`, `POST /api/profiles/{id}/share-awareness`, `GET /api/profiles/{id}/dashboard` | Bilingual onboarding parser, adaptive UI persona creation, Level 1 awareness unlock, dashboard snapshot |
| **Family & Consent** | `POST /api/family/parse-voice`, `POST /api/family/members`, `GET /api/consent/{token}`, `POST /api/consent/{token}/confirm` | Voice/form member creation and consent gate enforcement |
| **Fire Drills** | `POST /api/drills/start`, `GET /api/drills/by-code/{code}`, `POST /api/drills/{id}/turn`, `POST /api/drills/{id}/answer` | Launches browser/QR handset/Twilio drill, evaluates multi-turn dialogue, computes Ebbinghaus schedule |
| **Telephony & WS** | `POST /api/telephony/twiml/{drill_id}`, `POST /api/telephony/gather/{drill_id}`, `WS /ws/handset/{session_code}` | Twilio TwiML webhooks and live Companion Smartphone WebSocket signaling |
| **Live Triage & STT** | `POST /api/scam-check/analyze`, `POST /api/voice/transcribe` | Real-attack risk triage with clarification/noise recovery + optional Gemini audio transcription |

---

## Local Development & Automated Tests

If you prefer running without Docker:

### 1. Backend + Automated Tests (`pytest`)
```bash
cd backend
pip install -r requirements.txt
python -m pytest -v
uvicorn app.main:app --reload --port 8000
```

**Automated Test Coverage (`backend/tests/test_api.py` — 6 end-to-end test suites):**
1. `test_health_starts_without_secret_keys` — verifies zero-key boot capability flags & default scenario load.
2. `test_voice_onboarding_adapts_guardian_vs_senior` — verifies Hindi/Hinglish/English NLP morphing into `guardian` vs `senior` UI modes.
3. `test_family_consent_and_spaced_repetition_drill_flow` — verifies drills return `403` before consent, pass once consented, redact accidental sensitive numbers, and adjust intervals (`14` days on pass, `3` days on fail).
4. `test_scam_checker_error_recovery_and_triage` — verifies `speech_not_understood`, `quiet_noise`, `needs_clarification`, `high` risk detection, Aadhaar redaction, and uncertain non-false-clearance guard.
5. `test_auth_and_three_level_garuda_certificate` — verifies signup/login tokens and progression through Level 1 -> Level 2 -> Level 3 Garuda Shield.
6. `test_real_cases_archive_and_state_map` — verifies 40 documented cases, 22-state India map entries, 5 fraud categories, and prevention tips.

### 2. Frontend (`Vite + React + TypeScript`)
```bash
cd frontend
npm install
npm run dev      # http://localhost:3000 (Vite proxies /api and /ws to localhost:8000)
npm run build    # Strict TypeScript check + production bundle
```

### 3. Serverless Deployment (Vercel)
[`vercel.json`](vercel.json) + [`api/index.py`](api/index.py) + [`requirements.txt`](requirements.txt) configure Vercel to serve the Vite bundle cleanly while routing `/api/*` requests to the FastAPI ASGI app (`DATABASE_PATH` defaults to `/tmp/surakshasakhi.db` on Vercel).

---

## Safety, Privacy & Non-Harm Rules

- **Zero Real Credential Harvesting:** Drills strictly use synthetic dummy codes (`1000`–`9999` generated per session).
- **Automatic PII Redaction (`backend/app/safety.py`):** 12–16 digit card/Aadhaar patterns and spoken OTP/PIN/CVV/MPIN digits are automatically scrubbed from saved transcripts as `[REDACTED-SENSITIVE-NUMBER]` / `[REDACTED-CODE]`.
- **Transparent AI Labeling:** Every risk assessment explicitly states *"AI-generated educational guidance — not an official bank, police, or telecom verification."*
- **No False All-Clear:** Ambiguous calls are never marked "100% safe"—users are guided to call the official number printed on the back of their bank card, dial **1930**, or report at **cybercrime.gov.in**.

---

## Hackathon Presentation Artifacts

- **Pitch Deck PDF (8 Slides):** [`docs/SurakshaSakhi_Pitch_Deck.pdf`](docs/SurakshaSakhi_Pitch_Deck.pdf) (regenerable via [`docs/generate_pitch_deck.py`](docs/generate_pitch_deck.py))
- **YouTube Demo Walkthrough Script:** [`docs/YOUTUBE_DEMO_SCRIPT.md`](docs/YOUTUBE_DEMO_SCRIPT.md)
