"""Application settings and runtime capability detection.

All external keys are strictly optional so `docker compose up` starts cleanly
without a `.env` file or secret keys.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


def _is_real_key(value: str | None) -> bool:
    """Return True if an environment variable looks configured rather than a placeholder."""
    if not value:
        return False
    cleaned = value.strip()
    if not cleaned:
        return False
    placeholders = (
        "your_",
        "placeholder",
        "xxxxxxxx",
        "changeme",
        "example",
        "dummy",
    )
    lowered = cleaned.lower()
    return not any(marker in lowered for marker in placeholders)


@dataclass(frozen=True)
class Settings:
    """Immutable application configuration snapshot."""

    database_path: str
    gemini_api_key: str
    gemini_model: str
    twilio_account_sid: str
    twilio_auth_token: str
    twilio_phone_number: str
    public_base_url: str

    @property
    def gemini_configured(self) -> bool:
        return _is_real_key(self.gemini_api_key)

    @property
    def twilio_configured(self) -> bool:
        return (
            _is_real_key(self.twilio_account_sid)
            and _is_real_key(self.twilio_auth_token)
            and _is_real_key(self.twilio_phone_number)
            and _is_real_key(self.public_base_url)
        )


def get_settings() -> Settings:
    """Read current settings from environment variables."""
    default_db = "/tmp/surakshasakhi.db" if os.getenv("VERCEL") else "./data/surakshasakhi.db"
    return Settings(
        database_path=os.getenv("DATABASE_PATH", default_db),
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash",
        twilio_account_sid=os.getenv("TWILIO_ACCOUNT_SID", "").strip(),
        twilio_auth_token=os.getenv("TWILIO_AUTH_TOKEN", "").strip(),
        twilio_phone_number=os.getenv("TWILIO_PHONE_NUMBER", "").strip(),
        public_base_url=os.getenv("PUBLIC_BASE_URL", "").strip().rstrip("/"),
    )
