"""SQLite persistence layer for SurakshaSakhi.

Stores authenticated user accounts, adaptive user profiles, family shield members
with consent records, live scam drill sessions, Garuda Certificate progress,
and real-attack triage logs.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from typing import Any, Iterator

from .config import get_settings


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _ensure_parent_dir(db_path: str) -> None:
    parent = os.path.dirname(os.path.abspath(db_path))
    if parent:
        os.makedirs(parent, exist_ok=True)


def hash_password(password: str) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256 with random 16-byte salt."""
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Constant-time verification against PBKDF2-HMAC-SHA256 hash."""
    if "$" not in (stored_hash or ""):
        return False
    salt, expected_hex = stored_hash.split("$", 1)
    candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()
    return hmac.compare_digest(candidate, expected_hex)


@contextmanager
def get_conn(db_path: str | None = None) -> Iterator[sqlite3.Connection]:
    """Yield a configured SQLite connection with row dictionary access."""
    path = db_path or get_settings().database_path
    _ensure_parent_dir(path)
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def _ensure_column(conn: sqlite3.Connection, table: str, column: str, ddl: str) -> None:
    cols = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if column not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}")


def init_db(db_path: str | None = None) -> None:
    """Create tables if missing, run safe migrations, and seed demo accounts once."""
    with get_conn(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                identifier TEXT NOT NULL UNIQUE,
                email TEXT DEFAULT '',
                phone TEXT DEFAULT '',
                password_hash TEXT NOT NULL,
                active_profile_id TEXT DEFAULT '',
                is_demo INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS auth_sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS profiles (
                id TEXT PRIMARY KEY,
                user_id TEXT DEFAULT '',
                name TEXT NOT NULL,
                phone TEXT DEFAULT '',
                age_group TEXT NOT NULL,
                literacy_level TEXT NOT NULL,
                elderly_count INTEGER NOT NULL DEFAULT 0,
                preferred_language TEXT NOT NULL DEFAULT 'hinglish',
                interface_mode TEXT NOT NULL DEFAULT 'balanced',
                ui_scale TEXT NOT NULL DEFAULT 'standard',
                voice_guidance INTEGER NOT NULL DEFAULT 1,
                onboarding_summary TEXT DEFAULT '',
                awareness_shared INTEGER NOT NULL DEFAULT 0,
                garuda_cert_code TEXT DEFAULT '',
                is_demo INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS family_members (
                id TEXT PRIMARY KEY,
                profile_id TEXT NOT NULL,
                name TEXT NOT NULL,
                relation TEXT NOT NULL,
                age INTEGER NOT NULL DEFAULT 60,
                phone TEXT NOT NULL,
                preferred_language TEXT NOT NULL DEFAULT 'hi',
                consent_status TEXT NOT NULL DEFAULT 'pending',
                consent_token TEXT NOT NULL UNIQUE,
                consent_method TEXT DEFAULT '',
                consent_note TEXT DEFAULT '',
                consented_at TEXT DEFAULT '',
                difficulty_level INTEGER NOT NULL DEFAULT 1,
                immunity_score INTEGER NOT NULL DEFAULT 55,
                streak INTEGER NOT NULL DEFAULT 0,
                last_outcome TEXT DEFAULT 'not_tested',
                next_drill_at TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(profile_id) REFERENCES profiles(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS drill_sessions (
                id TEXT PRIMARY KEY,
                session_code TEXT NOT NULL UNIQUE,
                profile_id TEXT NOT NULL,
                member_id TEXT,
                member_name TEXT NOT NULL,
                phone TEXT DEFAULT '',
                language TEXT NOT NULL DEFAULT 'hinglish',
                pattern_id TEXT NOT NULL,
                difficulty_level INTEGER NOT NULL DEFAULT 1,
                dummy_code TEXT NOT NULL,
                channel TEXT NOT NULL DEFAULT 'browser',
                status TEXT NOT NULL DEFAULT 'ringing',
                outcome TEXT DEFAULT 'pending',
                turn_count INTEGER NOT NULL DEFAULT 0,
                redaction_triggered INTEGER NOT NULL DEFAULT 0,
                transcript_json TEXT NOT NULL DEFAULT '[]',
                reveal_text TEXT DEFAULT '',
                report_summary TEXT DEFAULT '',
                twilio_call_sid TEXT DEFAULT '',
                started_at TEXT NOT NULL,
                ended_at TEXT DEFAULT '',
                FOREIGN KEY(profile_id) REFERENCES profiles(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS scam_assessments (
                id TEXT PRIMARY KEY,
                profile_id TEXT NOT NULL,
                language TEXT NOT NULL DEFAULT 'hinglish',
                user_text TEXT NOT NULL,
                risk_level TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'completed',
                confidence REAL NOT NULL DEFAULT 0.0,
                matched_patterns_json TEXT NOT NULL DEFAULT '[]',
                clarifying_question TEXT DEFAULT '',
                explanation TEXT NOT NULL,
                action_steps_json TEXT NOT NULL DEFAULT '[]',
                redaction_triggered INTEGER NOT NULL DEFAULT 0,
                ai_disclaimer TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(profile_id) REFERENCES profiles(id) ON DELETE CASCADE
            );
            """
        )

        # Safe additive migrations for existing DB files
        _ensure_column(conn, "profiles", "user_id", "TEXT DEFAULT ''")
        _ensure_column(conn, "profiles", "awareness_shared", "INTEGER NOT NULL DEFAULT 0")
        _ensure_column(conn, "profiles", "garuda_cert_code", "TEXT DEFAULT ''")

        existing = conn.execute("SELECT COUNT(*) AS cnt FROM profiles").fetchone()
        if existing and existing["cnt"] == 0:
            _seed_initial_data(conn)


def _seed_initial_data(conn: sqlite3.Connection) -> None:
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()

    guardian_user_id = "usr_guardian_demo"
    senior_user_id = "usr_senior_demo"
    guardian_id = "prof_guardian_demo"
    senior_id = "prof_senior_demo"

    demo_pw = hash_password("sakhi123")
    conn.executemany(
        """
        INSERT INTO users (id, name, identifier, email, phone, password_hash, active_profile_id, is_demo, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
        """,
        [
            (
                guardian_user_id,
                "Aarav Verma",
                "aarav@surakshasakhi.in",
                "aarav@surakshasakhi.in",
                "+919876543210",
                demo_pw,
                guardian_id,
                now_iso,
            ),
            (
                senior_user_id,
                "Kamla Devi",
                "kamla@surakshasakhi.in",
                "kamla@surakshasakhi.in",
                "+919811223344",
                demo_pw,
                senior_id,
                now_iso,
            ),
        ],
    )

    # 1. Educated Young Adult Guardian Profile (Level 1 + Level 2 achieved; awaiting Shanta Dadi consent for Level 3!)
    conn.execute(
        """
        INSERT INTO profiles (
            id, user_id, name, phone, age_group, literacy_level, elderly_count,
            preferred_language, interface_mode, ui_scale, voice_guidance,
            onboarding_summary, awareness_shared, garuda_cert_code, is_demo, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'GARUDA-SS-4021', 1, ?)
        """,
        (
            guardian_id,
            guardian_user_id,
            "Aarav Verma",
            "+919876543210",
            "young_adult_18_34",
            "high_digital",
            2,
            "hinglish",
            "guardian",
            "standard",
            1,
            "Guardian Mode activated: Educated family protector managing elderly family members with consented voice fire drills.",
            now_iso,
        ),
    )

    # 2. Senior Citizen Profile (for instant persona demonstration)
    conn.execute(
        """
        INSERT INTO profiles (
            id, user_id, name, phone, age_group, literacy_level, elderly_count,
            preferred_language, interface_mode, ui_scale, voice_guidance,
            onboarding_summary, awareness_shared, garuda_cert_code, is_demo, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '', 1, ?)
        """,
        (
            senior_id,
            senior_user_id,
            "Kamla Devi",
            "+919811223344",
            "senior_55_plus",
            "voice_first_simple",
            1,
            "hi",
            "senior",
            "large",
            1,
            "Saral Voice Mode activated: Extra-large buttons, automatic Hindi audio narration, zero technical clutter.",
            now_iso,
        ),
    )

    members = [
        (
            "mem_sunita",
            guardian_id,
            "Sunita Verma",
            "Mother",
            63,
            "+919820112233",
            "hi",
            "granted",
            "consent-sunita-01",
            "voice_consent",
            "Voice consent recorded: 'Haan main practice calls ke liye sahmat hoon.'",
            (now - timedelta(days=12)).isoformat(),
            2,
            78,
            2,
            "passed",
            (now + timedelta(days=18)).isoformat(),
            (now - timedelta(days=15)).isoformat(),
        ),
        (
            "mem_harish",
            guardian_id,
            "Harish Verma",
            "Father",
            68,
            "+919820445566",
            "hinglish",
            "granted",
            "consent-harish-02",
            "whatsapp_link",
            "Confirmed via family consent link.",
            (now - timedelta(days=5)).isoformat(),
            1,
            45,
            0,
            "failed",
            (now + timedelta(days=2)).isoformat(),
            (now - timedelta(days=10)).isoformat(),
        ),
        (
            "mem_dadi",
            guardian_id,
            "Shanta Dadi",
            "Grandmother",
            79,
            "+919820778899",
            "hi",
            "pending",
            "consent-shanta-03",
            "",
            "Awaiting consent confirmation from Shanta Dadi.",
            "",
            1,
            50,
            0,
            "not_tested",
            (now + timedelta(days=1)).isoformat(),
            (now - timedelta(days=2)).isoformat(),
        ),
    ]
    conn.executemany(
        """
        INSERT INTO family_members (
            id, profile_id, name, relation, age, phone, preferred_language,
            consent_status, consent_token, consent_method, consent_note, consented_at,
            difficulty_level, immunity_score, streak, last_outcome, next_drill_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        members,
    )

    sample_drills = [
        (
            "drill_seed_01",
            "SS-4102",
            guardian_id,
            "mem_sunita",
            "Sunita Verma",
            "+919820112233",
            "hi",
            "OTP_KYC_BLOCK",
            1,
            "4821",
            "browser",
            "completed",
            "passed",
            2,
            0,
            json.dumps(
                [
                    {
                        "speaker": "scammer",
                        "text": "Namaste ji, main State Bank KYC desk se bol raha hoon. Aapka khata block ho jayega, abhi code 4821 bataiye.",
                        "ts": (now - timedelta(days=12)).isoformat(),
                    },
                    {
                        "speaker": "user",
                        "text": "Nahi main phone pe koi code nahi bataungi, main khud branch jaungi.",
                        "ts": (now - timedelta(days=12, minutes=-1)).isoformat(),
                    },
                    {
                        "speaker": "sakhi",
                        "text": "Shabaash! Yeh SurakshaSakhi ki practice call thi — aap bilkul surakshit rahe!",
                        "ts": (now - timedelta(days=12, minutes=-1)).isoformat(),
                    },
                ]
            ),
            "Shabaash! Yeh SurakshaSakhi ki practice call thi — aap bilkul surakshit rahe!",
            "Sunita Verma refused to share the dummy code and chose to verify directly at the bank branch. Advanced to Level 2 (UPI Collect Trap).",
            "",
            (now - timedelta(days=12)).isoformat(),
            (now - timedelta(days=12, minutes=-2)).isoformat(),
        ),
        (
            "drill_seed_02",
            "SS-4109",
            guardian_id,
            "mem_harish",
            "Harish Verma",
            "+919820445566",
            "hinglish",
            "OTP_KYC_BLOCK",
            1,
            "7390",
            "handset",
            "completed",
            "failed",
            2,
            0,
            json.dumps(
                [
                    {
                        "speaker": "scammer",
                        "text": "Sir, 30 second mein PAN verification code 7390 nahi diya toh ATM permanently band ho jayega!",
                        "ts": (now - timedelta(days=4)).isoformat(),
                    },
                    {
                        "speaker": "user",
                        "text": "Arre band mat karo, likho 7390...",
                        "ts": (now - timedelta(days=4, minutes=-1)).isoformat(),
                    },
                    {
                        "speaker": "sakhi",
                        "text": "Chinta mat kijiye, yeh SurakshaSakhi practice call thi. Urgency mein kabhi code mat boliye.",
                        "ts": (now - timedelta(days=4, minutes=-1)).isoformat(),
                    },
                ]
            ),
            "Chinta mat kijiye, yeh SurakshaSakhi practice call thi. Urgency mein kabhi code mat boliye.",
            "Harish Verma reacted to urgency fear and read out the dummy practice code. Gentle debrief delivered; 3-day Level 1 refresher scheduled.",
            "",
            (now - timedelta(days=4)).isoformat(),
            (now - timedelta(days=4, minutes=-2)).isoformat(),
        ),
    ]
    conn.executemany(
        """
        INSERT INTO drill_sessions (
            id, session_code, profile_id, member_id, member_name, phone, language,
            pattern_id, difficulty_level, dummy_code, channel, status, outcome,
            turn_count, redaction_triggered, transcript_json, reveal_text,
            report_summary, twilio_call_sid, started_at, ended_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        sample_drills,
    )


def row_to_dict(row: sqlite3.Row | None) -> dict[str, Any] | None:
    if row is None:
        return None
    d = dict(row)
    d.pop("password_hash", None)
    if "transcript_json" in d:
        try:
            d["transcript"] = json.loads(d.pop("transcript_json") or "[]")
        except json.JSONDecodeError:
            d["transcript"] = []
    if "matched_patterns_json" in d:
        try:
            d["matched_patterns"] = json.loads(d.pop("matched_patterns_json") or "[]")
        except json.JSONDecodeError:
            d["matched_patterns"] = []
    if "action_steps_json" in d:
        try:
            d["action_steps"] = json.loads(d.pop("action_steps_json") or "[]")
        except json.JSONDecodeError:
            d["action_steps"] = []
    for bool_col in ("voice_guidance", "is_demo", "redaction_triggered", "awareness_shared"):
        if bool_col in d:
            d[bool_col] = bool(d[bool_col])
    return d


def generate_id(prefix: str) -> str:
    return f"{prefix}_{secrets.token_hex(5)}"


def generate_session_code() -> str:
    return f"SS-{secrets.randbelow(9000) + 1000}"


def generate_dummy_code() -> str:
    return f"{secrets.randbelow(9000) + 1000}"


def generate_consent_token() -> str:
    return f"consent-{secrets.token_urlsafe(8)}"


def generate_auth_token() -> str:
    return f"sakhi_{secrets.token_urlsafe(24)}"


def generate_cert_code() -> str:
    return f"GARUDA-SS-{secrets.randbelow(9000) + 1000}"
