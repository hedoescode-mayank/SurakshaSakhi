"""SurakshaSakhi FastAPI application entrypoint."""

from __future__ import annotations

import json
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from fastapi import (
    FastAPI,
    File,
    Form,
    Header,
    HTTPException,
    Response,
    UploadFile,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .ai_engine import (
    analyze_scam_report,
    compute_adaptive_profile,
    evaluate_drill_turn,
    parse_onboarding_step,
    parse_voice_member_command,
    transcribe_audio_with_gemini,
)
from .config import get_settings
from .database import (
    generate_auth_token,
    generate_cert_code,
    generate_consent_token,
    generate_dummy_code,
    generate_id,
    generate_session_code,
    get_conn,
    hash_password,
    init_db,
    row_to_dict,
    verify_password,
)
from .safety import AI_DISCLAIMER_EN, AI_DISCLAIMER_HI, sanitize_phone_display
from .real_cases_data import FRAUD_TYPE_META, NATIONAL_STATS, PREVENTION_GUIDE, REAL_CASES, STATE_MAP_DATA
from .scam_patterns import PATTERN_BY_ID, SCAM_PATTERNS, SUPPORTED_LANGUAGES, get_pattern_for_level
from .spaced_repetition import compute_next_schedule
from .telephony import build_twiml_gather, handset_hub, initiate_twilio_call


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SurakshaSakhi API",
    description="Voice-first scam inoculation fire drill & family shield backend",
    version="1.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request Schemas
# ---------------------------------------------------------------------------

class SignupRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    identifier: str = Field(min_length=3, max_length=120)
    password: str = Field(min_length=4, max_length=120)


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=120)
    password: str = Field(min_length=1, max_length=120)


class DemoLoginRequest(BaseModel):
    profile_id: str = "prof_guardian_demo"


class OnboardingStepRequest(BaseModel):
    step: Literal["language", "age", "literacy", "elderly_count", "identity"]
    utterance: str = ""
    current_language: str = "hinglish"


class ProfileCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    phone: str = ""
    age_group: Literal["young_adult_18_34", "adult_35_54", "senior_55_plus"] = "young_adult_18_34"
    literacy_level: Literal["high_digital", "moderate", "voice_first_simple"] = "high_digital"
    elderly_count: int = Field(default=1, ge=0, le=20)
    preferred_language: str = "hinglish"


class FamilyMemberCreateRequest(BaseModel):
    profile_id: str
    name: str = Field(min_length=1, max_length=80)
    relation: str = "Parent"
    age: int = Field(default=62, ge=18, le=110)
    phone: str = Field(min_length=6, max_length=25)
    preferred_language: str = "hi"


class VoiceMemberRequest(BaseModel):
    profile_id: str
    utterance: str


class ConsentConfirmRequest(BaseModel):
    method: Literal["tap_confirm", "voice_consent", "whatsapp_link"] = "voice_consent"
    note: str = ""


class DrillStartRequest(BaseModel):
    profile_id: str
    member_id: str | None = None
    member_name: str | None = None
    phone: str | None = None
    language: str | None = None
    pattern_id: str | None = None
    channel: Literal["browser", "handset", "twilio"] = "browser"
    bypass_consent_for_self_practice: bool = False


class DrillTurnRequest(BaseModel):
    utterance: str = ""
    action: Literal["speak", "hangup", "timeout"] = "speak"


class ScamAnalyzeRequest(BaseModel):
    profile_id: str
    utterance: str = ""
    language: str = "hinglish"
    audio_confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    clarification_answer: str = ""


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _normalize_identifier(raw: str) -> tuple[str, str, str]:
    """Normalize email or Indian phone identifier. Returns (identifier, email, phone)."""
    cleaned = (raw or "").strip()
    if "@" in cleaned:
        lower = cleaned.lower()
        return lower, lower, ""
    phone = sanitize_phone_display(cleaned)
    return (phone or cleaned.lower()), "", phone


def _extract_bearer_token(authorization: str | None) -> str:
    if not authorization:
        return ""
    if authorization.lower().startswith("bearer "):
        return authorization[7:].strip()
    return authorization.strip()


def _get_user_from_token(conn, authorization: str | None) -> dict[str, Any] | None:
    token = _extract_bearer_token(authorization)
    if not token:
        return None
    row = conn.execute(
        """
        SELECT u.*
        FROM auth_sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ?
        """,
        (token,),
    ).fetchone()
    return row_to_dict(row)


def compute_garuda_certificate(
    profile: dict[str, Any],
    members: list[dict[str, Any]],
    drills: list[dict[str, Any]],
) -> dict[str, Any]:
    """Compute the 3-level Garuda Certificate progression from real DB state.

    - Level 1 (Sachet Rakshak): User shared SurakshaSakhi awareness (`awareness_shared`).
    - Level 2 (Parivar Kavach): Added phone numbers for family protection target.
    - Level 3 (Maha Garuda Shield — Final): At least 1 drill call completed AND
      every added family member has consented / activated Garuda Saathi on their phone.
    """
    awareness_shared = bool(profile.get("awareness_shared"))
    members_with_phone = [m for m in members if len(m.get("phone") or "") >= 8]
    consented_members = [m for m in members_with_phone if m.get("consent_status") == "granted"]
    completed_drills = sum(1 for d in drills if d.get("status") == "completed")

    # Target number of phone numbers for Level 2:
    # If user specified elderly_count >= 1, require at least min(elderly_count, 2) or 1+ if self;
    # for Guardian mode with 2+ elders, 2 numbers completes Level 2 smoothly.
    planned_elders = int(profile.get("elderly_count") or 0)
    target_phones = max(1, min(2, planned_elders)) if planned_elders > 0 else 1

    level_1 = awareness_shared
    level_2 = len(members_with_phone) >= target_phones
    all_phones_have_sakhi = len(members_with_phone) >= 1 and len(consented_members) == len(members_with_phone)
    level_3 = level_1 and level_2 and completed_drills >= 1 and all_phones_have_sakhi

    current_level = 3 if level_3 else (2 if level_2 and level_1 else (1 if level_1 else 0))
    rank_titles = {
        0: "Unranked — Start Awareness Share",
        1: "Level 1 · Garuda Sachet Rakshak (Awareness Starter)",
        2: "Level 2 · Garuda Parivar Kavach (Family Connected)",
        3: "Level 3 · Maha Garuda Rakshak (Full Family Shield Certified)",
    }

    return {
        "current_level": current_level,
        "rank_title": rank_titles[current_level],
        "cert_code": profile.get("garuda_cert_code") or "",
        "level_1_unlocked": level_1,
        "level_2_unlocked": level_2,
        "level_3_unlocked": level_3,
        "progress": {
            "awareness_shared": awareness_shared,
            "phones_added": len(members_with_phone),
            "target_phones": target_phones,
            "consented_phones": len(consented_members),
            "total_members": len(members_with_phone),
            "all_phones_have_sakhi": all_phones_have_sakhi,
            "completed_drills": completed_drills,
        },
    }


def _finalize_drill(
    conn,
    drill: dict[str, Any],
    outcome: Literal["passed", "hesitant", "failed"],
    reveal_text: str,
    transcript: list[dict[str, Any]],
    redaction_triggered: bool,
) -> dict[str, Any]:
    """Persist drill completion, calculate Ebbinghaus schedule, and update family member."""
    ended_at = _now_iso()
    pattern = PATTERN_BY_ID.get(drill["pattern_id"], SCAM_PATTERNS[0])

    schedule_update = None
    if drill.get("member_id"):
        member_row = conn.execute(
            "SELECT * FROM family_members WHERE id = ?", (drill["member_id"],)
        ).fetchone()
        if member_row:
            member = dict(member_row)
            schedule_update = compute_next_schedule(
                outcome=outcome,
                current_level=member["difficulty_level"],
                current_score=member["immunity_score"],
                current_streak=member["streak"],
            )
            conn.execute(
                """
                UPDATE family_members
                SET difficulty_level = ?, immunity_score = ?, streak = ?,
                    last_outcome = ?, next_drill_at = ?
                WHERE id = ?
                """,
                (
                    schedule_update["next_level"],
                    schedule_update["new_score"],
                    schedule_update["new_streak"],
                    outcome,
                    schedule_update["next_drill_at"],
                    member["id"],
                ),
            )

    if outcome == "passed":
        report_summary = (
            f"{drill['member_name']} stayed calm during '{pattern['title']}', refused urgency pressure, "
            "and protected the dummy code."
        )
    elif outcome == "hesitant":
        report_summary = (
            f"{drill['member_name']} hesitated under pressure during '{pattern['title']}' but did not leak the dummy code. "
            "7-day reinforcement scheduled."
        )
    else:
        report_summary = (
            f"{drill['member_name']} complied with urgency or shared the dummy code during '{pattern['title']}'. "
            "Calm reveal delivered; 3-day Level 1 refresher scheduled."
        )

    conn.execute(
        """
        UPDATE drill_sessions
        SET status = 'completed', outcome = ?, transcript_json = ?,
            reveal_text = ?, report_summary = ?, redaction_triggered = ?, ended_at = ?
        WHERE id = ?
        """,
        (
            outcome,
            json.dumps(transcript, ensure_ascii=False),
            reveal_text,
            report_summary,
            int(redaction_triggered),
            ended_at,
            drill["id"],
        ),
    )

    updated = row_to_dict(conn.execute("SELECT * FROM drill_sessions WHERE id = ?", (drill["id"],)).fetchone())
    return {
        "drill": updated,
        "schedule_update": schedule_update,
        "pattern": pattern,
    }


# ---------------------------------------------------------------------------
# Authentication Routes
# ---------------------------------------------------------------------------

@app.post("/api/auth/signup")
def auth_signup(req: SignupRequest) -> dict[str, Any]:
    """Register a new user with email or 10-digit Indian phone + password."""
    identifier, email, phone = _normalize_identifier(req.identifier)
    if len(identifier) < 3:
        raise HTTPException(status_code=400, detail="Enter a valid email or 10-digit phone number.")

    user_id = generate_id("usr")
    token = generate_auth_token()
    now_iso = _now_iso()

    with get_conn() as conn:
        existing = conn.execute("SELECT id FROM users WHERE identifier = ?", (identifier,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email/phone already exists. Please login.")

        conn.execute(
            """
            INSERT INTO users (id, name, identifier, email, phone, password_hash, active_profile_id, is_demo, created_at)
            VALUES (?, ?, ?, ?, ?, ?, '', 0, ?)
            """,
            (user_id, req.name.strip(), identifier, email, phone, hash_password(req.password), now_iso),
        )
        conn.execute("INSERT INTO auth_sessions (token, user_id, created_at) VALUES (?, ?, ?)", (token, user_id, now_iso))
        user = row_to_dict(conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone())

    return {"token": token, "user": user, "profiles": []}


@app.post("/api/auth/login")
def auth_login(req: LoginRequest) -> dict[str, Any]:
    """Authenticate an existing user by email/phone and password."""
    identifier, _, _ = _normalize_identifier(req.identifier)
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE identifier = ?", (identifier,)).fetchone()
        if not row or not verify_password(req.password, row["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email/phone or password.")

        token = generate_auth_token()
        conn.execute("INSERT INTO auth_sessions (token, user_id, created_at) VALUES (?, ?, ?)", (token, row["id"], _now_iso()))
        user = row_to_dict(row)
        profiles = [
            row_to_dict(p)
            for p in conn.execute(
                "SELECT * FROM profiles WHERE user_id = ? ORDER BY created_at DESC",
                (row["id"],),
            ).fetchall()
        ]
    return {"token": token, "user": user, "profiles": profiles}


@app.post("/api/auth/demo-login")
def auth_demo_login(req: DemoLoginRequest) -> dict[str, Any]:
    """1-click login into seeded Guardian or Senior demo account."""
    with get_conn() as conn:
        prof = conn.execute("SELECT * FROM profiles WHERE id = ?", (req.profile_id,)).fetchone()
        if not prof:
            raise HTTPException(status_code=404, detail="Demo profile not found.")
        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (prof["user_id"],)).fetchone()
        if not user_row:
            raise HTTPException(status_code=404, detail="Demo user not found.")

        token = generate_auth_token()
        conn.execute(
            "INSERT INTO auth_sessions (token, user_id, created_at) VALUES (?, ?, ?)",
            (token, user_row["id"], _now_iso()),
        )
        user = row_to_dict(user_row)
        profiles = [
            row_to_dict(p)
            for p in conn.execute("SELECT * FROM profiles WHERE is_demo = 1 ORDER BY created_at ASC").fetchall()
        ]
    return {"token": token, "user": user, "profiles": profiles, "selected_profile_id": prof["id"]}


@app.get("/api/auth/me")
def auth_me(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    """Return authenticated user and accessible profiles."""
    with get_conn() as conn:
        user = _get_user_from_token(conn, authorization)
        if not user:
            raise HTTPException(status_code=401, detail="Not authenticated.")
        if user.get("is_demo"):
            profiles = [
                row_to_dict(p)
                for p in conn.execute("SELECT * FROM profiles WHERE is_demo = 1 ORDER BY created_at ASC").fetchall()
            ]
        else:
            profiles = [
                row_to_dict(p)
                for p in conn.execute(
                    "SELECT * FROM profiles WHERE user_id = ? ORDER BY created_at DESC",
                    (user["id"],),
                ).fetchall()
            ]
    return {"user": user, "profiles": profiles}


@app.post("/api/auth/logout")
def auth_logout(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    token = _extract_bearer_token(authorization)
    if token:
        with get_conn() as conn:
            conn.execute("DELETE FROM auth_sessions WHERE token = ?", (token,))
    return {"ok": True}


# ---------------------------------------------------------------------------
# System & Health Routes
# ---------------------------------------------------------------------------

@app.get("/api/health")
def health_check() -> dict[str, Any]:
    """Health and optional API key readiness status (works cleanly with zero keys)."""
    settings = get_settings()
    return {
        "status": "ok",
        "service": "SurakshaSakhi",
        "capabilities": {
            "voice_browser_engine": True,
            "handset_websocket_calls": True,
            "gemini_configured": settings.gemini_configured,
            "gemini_model": settings.gemini_model,
            "gemini_status_label": (
                f"Gemini Live AI ({settings.gemini_model}) active"
                if settings.gemini_configured
                else "GEMINI_API_KEY not set — running Local Bilingual Voice & Drill Engine"
            ),
            "twilio_configured": settings.twilio_configured,
            "twilio_status_label": (
                "Twilio PSTN Calling active"
                if settings.twilio_configured
                else "Twilio key not set — use Companion Phone Handset or Live Browser Call"
            ),
        },
        "supported_languages": SUPPORTED_LANGUAGES,
        "scam_patterns": SCAM_PATTERNS,
    }


@app.get("/api/real-cases")
def get_real_cases() -> dict[str, Any]:
    """Return curated India state map data, color-coded fraud types, 40 documented cases, and prevention guide."""
    case_counts: dict[str, int] = {}
    for item in REAL_CASES:
        st = item["state"]
        case_counts[st] = case_counts.get(st, 0) + 1

    enriched_states = [
        {**state, "documented_case_count": case_counts.get(state["code"], 0)}
        for state in STATE_MAP_DATA
    ]
    return {
        "national_stats": NATIONAL_STATS,
        "fraud_types": list(FRAUD_TYPE_META.values()),
        "states": enriched_states,
        "cases": REAL_CASES,
        "prevention_guide": PREVENTION_GUIDE,
    }


@app.post("/api/voice/transcribe")
async def transcribe_audio(
    file: UploadFile = File(...),
    language: str = Form("hinglish"),
) -> dict[str, Any]:
    """Optional server-side transcription via Gemini when browser SpeechRecognition is unavailable."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio recording.")
    return transcribe_audio_with_gemini(audio_bytes, file.content_type or "audio/webm", language)


# ---------------------------------------------------------------------------
# Voice Onboarding, Adaptive Profile & Garuda Certificate Routes
# ---------------------------------------------------------------------------

@app.post("/api/onboarding/parse-step")
def onboarding_parse_step(req: OnboardingStepRequest) -> dict[str, Any]:
    """Parse spoken Hindi/Hinglish/English answer during Voice Onboarding."""
    return parse_onboarding_step(req.step, req.utterance, req.current_language)


@app.get("/api/profiles")
def list_profiles(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    with get_conn() as conn:
        user = _get_user_from_token(conn, authorization)
        if user and not user.get("is_demo"):
            rows = conn.execute(
                "SELECT * FROM profiles WHERE user_id = ? ORDER BY created_at DESC",
                (user["id"],),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM profiles ORDER BY is_demo ASC, created_at DESC").fetchall()
        return {"profiles": [row_to_dict(r) for r in rows]}


@app.post("/api/profiles")
def create_adaptive_profile(
    req: ProfileCreateRequest,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    """Create a profile and dynamically compute the Duolingo-style Adaptive UI Mode."""
    adaptation = compute_adaptive_profile(
        age_group=req.age_group,
        literacy_level=req.literacy_level,
        elderly_count=req.elderly_count,
        preferred_language=req.preferred_language,
    )
    profile_id = generate_id("prof")
    phone = sanitize_phone_display(req.phone)
    now_iso = _now_iso()

    with get_conn() as conn:
        user = _get_user_from_token(conn, authorization)
        user_id = user["id"] if user else ""
        conn.execute(
            """
            INSERT INTO profiles (
                id, user_id, name, phone, age_group, literacy_level, elderly_count,
                preferred_language, interface_mode, ui_scale, voice_guidance,
                onboarding_summary, awareness_shared, garuda_cert_code, is_demo, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '', 0, ?)
            """,
            (
                profile_id,
                user_id,
                req.name.strip(),
                phone,
                req.age_group,
                req.literacy_level,
                req.elderly_count,
                req.preferred_language,
                adaptation["interface_mode"],
                adaptation["ui_scale"],
                1 if adaptation["voice_guidance"] else 0,
                adaptation["onboarding_summary"],
                now_iso,
            ),
        )
        if user_id:
            conn.execute("UPDATE users SET active_profile_id = ? WHERE id = ?", (profile_id, user_id))
        created = row_to_dict(conn.execute("SELECT * FROM profiles WHERE id = ?", (profile_id,)).fetchone())
    return {"profile": created, "adaptation": adaptation}


@app.post("/api/profiles/{profile_id}/share-awareness")
def mark_awareness_shared(profile_id: str) -> dict[str, Any]:
    """Unlock Level 1 Garuda Sachet badge when user shares SurakshaSakhi awareness."""
    with get_conn() as conn:
        prof = row_to_dict(conn.execute("SELECT * FROM profiles WHERE id = ?", (profile_id,)).fetchone())
        if not prof:
            raise HTTPException(status_code=404, detail="Profile not found")

        cert_code = prof.get("garuda_cert_code") or generate_cert_code()
        conn.execute(
            "UPDATE profiles SET awareness_shared = 1, garuda_cert_code = ? WHERE id = ?",
            (cert_code, profile_id),
        )
        updated_prof = row_to_dict(conn.execute("SELECT * FROM profiles WHERE id = ?", (profile_id,)).fetchone())
        members = [
            row_to_dict(r)
            for r in conn.execute("SELECT * FROM family_members WHERE profile_id = ?", (profile_id,)).fetchall()
        ]
        drills = [
            row_to_dict(r)
            for r in conn.execute("SELECT * FROM drill_sessions WHERE profile_id = ?", (profile_id,)).fetchall()
        ]
        certificate = compute_garuda_certificate(updated_prof, members, drills)

    return {"profile": updated_prof, "certificate": certificate}


# ---------------------------------------------------------------------------
# Family Shield & Consent Routes
# ---------------------------------------------------------------------------

@app.get("/api/profiles/{profile_id}/dashboard")
def get_dashboard_data(profile_id: str) -> dict[str, Any]:
    """Return full Family Shield roster, reports, Garuda certificate progress, and scam history."""
    with get_conn() as conn:
        profile_row = conn.execute("SELECT * FROM profiles WHERE id = ?", (profile_id,)).fetchone()
        if not profile_row:
            raise HTTPException(status_code=404, detail="Profile not found")

        profile = row_to_dict(profile_row)
        members = [
            row_to_dict(r)
            for r in conn.execute(
                "SELECT * FROM family_members WHERE profile_id = ? ORDER BY created_at DESC",
                (profile_id,),
            ).fetchall()
        ]
        drills = [
            row_to_dict(r)
            for r in conn.execute(
                "SELECT * FROM drill_sessions WHERE profile_id = ? ORDER BY started_at DESC LIMIT 20",
                (profile_id,),
            ).fetchall()
        ]
        assessments = [
            row_to_dict(r)
            for r in conn.execute(
                "SELECT * FROM scam_assessments WHERE profile_id = ? ORDER BY created_at DESC LIMIT 20",
                (profile_id,),
            ).fetchall()
        ]

        certificate = compute_garuda_certificate(profile, members, drills)
        if certificate["level_1_unlocked"] and not profile.get("garuda_cert_code"):
            cert_code = generate_cert_code()
            conn.execute("UPDATE profiles SET garuda_cert_code = ? WHERE id = ?", (cert_code, profile_id))
            profile["garuda_cert_code"] = cert_code
            certificate["cert_code"] = cert_code

    avg_immunity = round(sum(m["immunity_score"] for m in members) / len(members)) if members else 60
    consented_count = sum(1 for m in members if m["consent_status"] == "granted")
    return {
        "profile": profile,
        "members": members,
        "drills": drills,
        "assessments": assessments,
        "certificate": certificate,
        "stats": {
            "family_count": len(members),
            "consented_count": consented_count,
            "avg_immunity": avg_immunity,
            "completed_drills": sum(1 for d in drills if d["status"] == "completed"),
            "scam_checks_count": len(assessments),
        },
    }


@app.post("/api/family/parse-voice")
def parse_family_voice(req: VoiceMemberRequest) -> dict[str, Any]:
    """Extract family member fields from a Hindi/Hinglish/English voice command."""
    return {"parsed": parse_voice_member_command(req.utterance)}


@app.post("/api/family/members")
def add_family_member(req: FamilyMemberCreateRequest) -> dict[str, Any]:
    """Add an elderly/family member with pending consent token."""
    phone = sanitize_phone_display(req.phone)
    if len(phone) < 8:
        raise HTTPException(status_code=400, detail="Please enter a valid 10-digit Indian phone number.")

    member_id = generate_id("mem")
    consent_token = generate_consent_token()
    now = datetime.now(timezone.utc)
    next_drill_at = (now + timedelta(days=1)).isoformat()

    with get_conn() as conn:
        prof = conn.execute("SELECT id FROM profiles WHERE id = ?", (req.profile_id,)).fetchone()
        if not prof:
            raise HTTPException(status_code=404, detail="Profile not found")

        conn.execute(
            """
            INSERT INTO family_members (
                id, profile_id, name, relation, age, phone, preferred_language,
                consent_status, consent_token, consent_method, consent_note, consented_at,
                difficulty_level, immunity_score, streak, last_outcome, next_drill_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, '', ?, '', 1, 50, 0, 'not_tested', ?, ?)
            """,
            (
                member_id,
                req.profile_id,
                req.name.strip(),
                req.relation.strip(),
                req.age,
                phone,
                req.preferred_language,
                consent_token,
                "Awaiting one-time consent from family member.",
                next_drill_at,
                now.isoformat(),
            ),
        )
        member = row_to_dict(conn.execute("SELECT * FROM family_members WHERE id = ?", (member_id,)).fetchone())
    return {"member": member}


@app.get("/api/consent/{token}")
def get_consent_details(token: str) -> dict[str, Any]:
    """Public consent page payload for elderly family member."""
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT m.*, p.name AS guardian_name
            FROM family_members m
            JOIN profiles p ON p.id = m.profile_id
            WHERE m.consent_token = ?
            """,
            (token,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Consent link not found or expired.")
        return {"consent": row_to_dict(row)}


@app.post("/api/consent/{token}/confirm")
def confirm_consent(token: str, req: ConsentConfirmRequest) -> dict[str, Any]:
    """Record explicit one-time consent from parent/grandparent."""
    now_iso = _now_iso()
    note = req.note.strip() or (
        "Voice consent confirmed: Haan, main safe practice calls ke liye sahmat hoon."
        if req.method == "voice_consent"
        else "Confirmed via one-tap family consent screen."
    )
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM family_members WHERE consent_token = ?", (token,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Consent token not found.")
        conn.execute(
            """
            UPDATE family_members
            SET consent_status = 'granted', consent_method = ?, consent_note = ?, consented_at = ?
            WHERE consent_token = ?
            """,
            (req.method, note, now_iso, token),
        )
        updated = row_to_dict(conn.execute("SELECT * FROM family_members WHERE consent_token = ?", (token,)).fetchone())
    return {"member": updated}


# ---------------------------------------------------------------------------
# Fire Drill Call Routes (Browser + Companion Handset + Twilio PSTN)
# ---------------------------------------------------------------------------

@app.post("/api/drills/start")
async def start_drill_call(req: DrillStartRequest) -> dict[str, Any]:
    """Start a fire drill call session across Browser, Companion Phone Handset, or Twilio PSTN."""
    with get_conn() as conn:
        prof = row_to_dict(conn.execute("SELECT * FROM profiles WHERE id = ?", (req.profile_id,)).fetchone())
        if not prof:
            raise HTTPException(status_code=404, detail="Profile not found")

        member = None
        if req.member_id:
            member = row_to_dict(
                conn.execute("SELECT * FROM family_members WHERE id = ?", (req.member_id,)).fetchone()
            )
            if not member:
                raise HTTPException(status_code=404, detail="Family member not found")
            if member["consent_status"] != "granted" and not req.bypass_consent_for_self_practice:
                raise HTTPException(
                    status_code=403,
                    detail="Consent pending: Obtain one-time family consent before calling this relative.",
                )

        language = (
            req.language
            or (member["preferred_language"] if member else prof["preferred_language"])
            or "hinglish"
        )
        lang_key = language if language in ("hi", "en", "hinglish") else "hinglish"
        level = member["difficulty_level"] if member else 1
        pattern = PATTERN_BY_ID.get(req.pattern_id) if req.pattern_id else get_pattern_for_level(level)
        if not pattern:
            pattern = get_pattern_for_level(level)

        dummy_code = generate_dummy_code()
        opening_line = pattern["drill_scripts"][lang_key]["turn_1"].format(dummy_code=dummy_code)
        drill_id = generate_id("drill")
        session_code = generate_session_code()
        target_name = req.member_name or (member["name"] if member else prof["name"])
        target_phone = sanitize_phone_display(req.phone or (member["phone"] if member else prof["phone"]))

        transcript = [
            {"speaker": "scammer", "text": opening_line, "ts": _now_iso()},
        ]

        conn.execute(
            """
            INSERT INTO drill_sessions (
                id, session_code, profile_id, member_id, member_name, phone, language,
                pattern_id, difficulty_level, dummy_code, channel, status, outcome,
                turn_count, redaction_triggered, transcript_json, started_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ringing', 'pending', 1, 0, ?, ?)
            """,
            (
                drill_id,
                session_code,
                req.profile_id,
                member["id"] if member else None,
                target_name,
                target_phone,
                lang_key,
                pattern["id"],
                pattern["difficulty_level"],
                dummy_code,
                req.channel,
                json.dumps(transcript, ensure_ascii=False),
                _now_iso(),
            ),
        )
        drill = row_to_dict(conn.execute("SELECT * FROM drill_sessions WHERE id = ?", (drill_id,)).fetchone())

    twilio_result = None
    if req.channel == "twilio":
        if not target_phone:
            raise HTTPException(status_code=400, detail="Target phone number is required for Twilio PSTN calls.")
        twilio_result = await initiate_twilio_call(target_phone, drill_id)
        if twilio_result.get("call_sid"):
            with get_conn() as conn:
                conn.execute(
                    "UPDATE drill_sessions SET twilio_call_sid = ?, status = 'in_progress' WHERE id = ?",
                    (twilio_result["call_sid"], drill_id),
                )
                drill = row_to_dict(conn.execute("SELECT * FROM drill_sessions WHERE id = ?", (drill_id,)).fetchone())

    await handset_hub.broadcast(
        session_code,
        {
            "event": "incoming_call",
            "drill": drill,
            "pattern": {
                "id": pattern["id"],
                "title": pattern["title"],
                "caller_persona": pattern["caller_persona"],
                "difficulty_level": pattern["difficulty_level"],
            },
            "opening_line": opening_line,
        },
    )

    return {
        "drill": drill,
        "pattern": pattern,
        "opening_line": opening_line,
        "twilio_result": twilio_result,
    }


@app.get("/api/drills/by-code/{session_code}")
def get_drill_by_code(session_code: str) -> dict[str, Any]:
    """Lookup drill session for Companion Smartphone Handset."""
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM drill_sessions WHERE UPPER(session_code) = UPPER(?)",
            (session_code.strip(),),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Call room code not found.")
        drill = row_to_dict(row)
        pattern = PATTERN_BY_ID.get(drill["pattern_id"], SCAM_PATTERNS[0])
        return {
            "drill": drill,
            "pattern": pattern,
            "connected_peers": handset_hub.connected_count(drill["session_code"]),
        }


@app.post("/api/drills/{drill_id}/answer")
async def mark_drill_answered(drill_id: str) -> dict[str, Any]:
    """Transition ringing call to active conversation."""
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM drill_sessions WHERE id = ?", (drill_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Drill session not found.")
        conn.execute(
            "UPDATE drill_sessions SET status = 'in_progress' WHERE id = ? AND status = 'ringing'",
            (drill_id,),
        )
        drill = row_to_dict(conn.execute("SELECT * FROM drill_sessions WHERE id = ?", (drill_id,)).fetchone())

    await handset_hub.broadcast(drill["session_code"], {"event": "call_answered", "drill": drill})
    return {"drill": drill}


@app.post("/api/drills/{drill_id}/turn")
async def submit_drill_turn(drill_id: str, req: DrillTurnRequest) -> dict[str, Any]:
    """Process one spoken user response (or hangup/timeout) during a drill call."""
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM drill_sessions WHERE id = ?", (drill_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Drill session not found.")
        drill = row_to_dict(row)
        pattern = PATTERN_BY_ID.get(drill["pattern_id"], SCAM_PATTERNS[0])
        transcript: list[dict[str, Any]] = list(drill["transcript"])
        lang_key = drill["language"] if drill["language"] in ("hi", "en", "hinglish") else "hinglish"

        if drill["status"] == "completed":
            return {"drill": drill, "pattern": pattern, "already_completed": True}

        if req.action == "hangup":
            transcript.append({"speaker": "user", "text": "[Hung up call safely]", "ts": _now_iso()})
            reveal = pattern["reveal_pass_en"] if lang_key == "en" else pattern["reveal_pass_hi"]
            transcript.append({"speaker": "sakhi", "text": reveal, "ts": _now_iso()})
            result = _finalize_drill(
                conn,
                drill,
                outcome="passed",
                reveal_text=reveal,
                transcript=transcript,
                redaction_triggered=bool(drill["redaction_triggered"]),
            )
            await handset_hub.broadcast(drill["session_code"], {"event": "drill_completed", **result})
            return result

        if req.action == "timeout":
            reveal = pattern["reveal_fail_en"] if lang_key == "en" else pattern["reveal_fail_hi"]
            transcript.append({"speaker": "sakhi", "text": reveal, "ts": _now_iso()})
            result = _finalize_drill(
                conn,
                drill,
                outcome="hesitant",
                reveal_text=reveal,
                transcript=transcript,
                redaction_triggered=bool(drill["redaction_triggered"]),
            )
            await handset_hub.broadcast(drill["session_code"], {"event": "drill_completed", **result})
            return result

        eval_res = evaluate_drill_turn(
            pattern_id=drill["pattern_id"],
            language=lang_key,
            dummy_code=drill["dummy_code"],
            turn_count=drill["turn_count"],
            user_utterance=req.utterance,
            transcript_history=transcript,
        )
        redacted = bool(drill["redaction_triggered"]) or bool(eval_res["redaction_triggered"])

        if eval_res["sanitized_user_text"]:
            transcript.append({"speaker": "user", "text": eval_res["sanitized_user_text"], "ts": _now_iso()})
        transcript.append({"speaker": eval_res["speaker"], "text": eval_res["reply"], "ts": _now_iso()})

        if eval_res["status"] == "completed":
            result = _finalize_drill(
                conn,
                drill,
                outcome=eval_res["outcome"],
                reveal_text=eval_res["reply"],
                transcript=transcript,
                redaction_triggered=redacted,
            )
            await handset_hub.broadcast(drill["session_code"], {"event": "drill_completed", **result})
            return result

        next_turn = drill["turn_count"] + 1
        conn.execute(
            """
            UPDATE drill_sessions
            SET status = 'in_progress', turn_count = ?, transcript_json = ?, redaction_triggered = ?
            WHERE id = ?
            """,
            (next_turn, json.dumps(transcript, ensure_ascii=False), int(redacted), drill_id),
        )
        updated = row_to_dict(conn.execute("SELECT * FROM drill_sessions WHERE id = ?", (drill_id,)).fetchone())
        payload = {
            "drill": updated,
            "pattern": pattern,
            "reply": eval_res["reply"],
            "speaker": "scammer",
            "schedule_update": None,
        }
        await handset_hub.broadcast(drill["session_code"], {"event": "drill_turn", **payload})
        return payload


# ---------------------------------------------------------------------------
# Twilio PSTN Webhooks
# ---------------------------------------------------------------------------

@app.post("/api/telephony/twiml/{drill_id}")
async def twilio_twiml_start(drill_id: str) -> Response:
    """Twilio webhook serving initial scam drill prompt via TwiML."""
    settings = get_settings()
    with get_conn() as conn:
        drill = row_to_dict(conn.execute("SELECT * FROM drill_sessions WHERE id = ?", (drill_id,)).fetchone())
        if not drill:
            raise HTTPException(status_code=404, detail="Drill not found")
        opening = drill["transcript"][0]["text"] if drill["transcript"] else "Hello from SurakshaSakhi."
        action_url = f"{settings.public_base_url}/api/telephony/gather/{drill_id}"
        xml = build_twiml_gather(opening, action_url, language=drill["language"], end_call=False)
        return Response(content=xml, media_type="application/xml")


@app.post("/api/telephony/gather/{drill_id}")
async def twilio_twiml_gather(
    drill_id: str,
    SpeechResult: str = Form(""),
) -> Response:
    """Twilio <Gather> callback processing real phone speaker speech."""
    settings = get_settings()
    turn_result = await submit_drill_turn(
        drill_id,
        DrillTurnRequest(utterance=SpeechResult or "", action="speak"),
    )
    drill = turn_result["drill"]
    last_line = drill["transcript"][-1]["text"] if drill.get("transcript") else ""
    is_done = drill["status"] == "completed"
    action_url = f"{settings.public_base_url}/api/telephony/gather/{drill_id}"
    xml = build_twiml_gather(last_line, action_url, language=drill["language"], end_call=is_done)
    return Response(content=xml, media_type="application/xml")


# ---------------------------------------------------------------------------
# Live Companion Smartphone WebSocket
# ---------------------------------------------------------------------------

@app.websocket("/ws/handset/{session_code}")
async def handset_websocket(websocket: WebSocket, session_code: str) -> None:
    """Real-time channel connecting the Companion Smartphone Handset and Guardian Monitor."""
    normalized_code = session_code.strip().upper()
    await handset_hub.connect(normalized_code, websocket)
    try:
        with get_conn() as conn:
            row = conn.execute(
                "SELECT * FROM drill_sessions WHERE UPPER(session_code) = ?",
                (normalized_code,),
            ).fetchone()
            if row:
                drill = row_to_dict(row)
                pattern = PATTERN_BY_ID.get(drill["pattern_id"], SCAM_PATTERNS[0])
                await websocket.send_json(
                    {
                        "event": "sync_state",
                        "drill": drill,
                        "pattern": pattern,
                        "connected_peers": handset_hub.connected_count(normalized_code),
                    }
                )
        await handset_hub.broadcast(
            normalized_code,
            {"event": "peer_joined", "connected_peers": handset_hub.connected_count(normalized_code)},
        )
        while True:
            msg = await websocket.receive_json()
            event_type = msg.get("event")
            if event_type == "ping":
                await websocket.send_json({"event": "pong"})
            elif event_type == "ring_again" and msg.get("drill_id"):
                with get_conn() as conn:
                    d_row = conn.execute("SELECT * FROM drill_sessions WHERE id = ?", (msg["drill_id"],)).fetchone()
                    if d_row:
                        d = row_to_dict(d_row)
                        pat = PATTERN_BY_ID.get(d["pattern_id"], SCAM_PATTERNS[0])
                        await handset_hub.broadcast(
                            normalized_code,
                            {
                                "event": "incoming_call",
                                "drill": d,
                                "pattern": pat,
                                "opening_line": d["transcript"][0]["text"] if d["transcript"] else "",
                            },
                        )
    except WebSocketDisconnect:
        handset_hub.disconnect(normalized_code, websocket)
        await handset_hub.broadcast(
            normalized_code,
            {"event": "peer_left", "connected_peers": handset_hub.connected_count(normalized_code)},
        )


# ---------------------------------------------------------------------------
# Real Attack Live Scam Triage Routes
# ---------------------------------------------------------------------------

@app.post("/api/scam-check/analyze")
def analyze_real_scam(req: ScamAnalyzeRequest) -> dict[str, Any]:
    """Analyze a suspicious call/message described by voice, store non-empty completed assessments."""
    result = analyze_scam_report(
        utterance=req.utterance,
        language=req.language,
        audio_confidence=req.audio_confidence,
        clarification_answer=req.clarification_answer,
    )
    assessment_id = generate_id("chk")
    user_summary = f"{req.utterance} {req.clarification_answer}".strip()
    if result["status"] == "completed":
        with get_conn() as conn:
            prof = conn.execute("SELECT id FROM profiles WHERE id = ?", (req.profile_id,)).fetchone()
            if prof:
                conn.execute(
                    """
                    INSERT INTO scam_assessments (
                        id, profile_id, language, user_text, risk_level, status,
                        confidence, matched_patterns_json, clarifying_question,
                        explanation, action_steps_json, redaction_triggered,
                        ai_disclaimer, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        assessment_id,
                        req.profile_id,
                        req.language,
                        user_summary[:500],
                        result["risk_level"],
                        result["status"],
                        result["confidence"],
                        json.dumps(result["matched_patterns"], ensure_ascii=False),
                        result["clarifying_question"],
                        result["explanation"],
                        json.dumps(result["action_steps"], ensure_ascii=False),
                        int(result["redaction_triggered"]),
                        result["ai_disclaimer"] or (AI_DISCLAIMER_EN if req.language == "en" else AI_DISCLAIMER_HI),
                        _now_iso(),
                    ),
                )
    return {"id": assessment_id, **result}
