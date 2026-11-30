"""Safety guardrails for SurakshaSakhi.

Enforces strict privacy and anti-false-reassurance rules:
1. Never request or persist real OTPs, UPI PINs, passwords, Aadhaar, or card numbers.
2. Redact sensitive numeric strings from stored transcripts if a user accidentally speaks them.
3. Label every automated risk assessment as AI-generated, not official verification.
4. Never give a false all-clear when uncertainty exists.
"""

from __future__ import annotations

import re

# Matches 12-16 digit card/Aadhaar numbers (with optional spaces/dashes)
_CARD_OR_AADHAAR_RE = re.compile(r"\b(?:\d[ -]?){12,16}\b")
# Matches spoken/typed 4-8 digit numeric codes when paired with sensitive context
_SENSITIVE_CODE_RE = re.compile(
    r"(?i)\b(otp|pin|upi\s*pin|cvv|password|passcode|mpin)\s*(?:is|hai|number|code|:|=)?\s*([0-9]{4,8})\b"
)

AI_DISCLAIMER_EN = (
    "AI-generated educational guidance — not an official bank, police, or telecom verification."
)
AI_DISCLAIMER_HI = (
    "Yeh AI dwara banayi gayi suraksha salah hai — yeh bank ya police ka official verification nahi hai."
)


def sanitize_transcript(text: str, dummy_code: str | None = None) -> tuple[str, bool]:
    """Redact accidental real OTPs, PINs, card numbers, or Aadhaar digits from text.

    Allows clearly marked practice dummy codes (e.g. '4920') to be evaluated safely
    when they match the active drill's dummy code, while blocking real credentials.
    Returns (sanitized_text, redaction_applied).
    """
    if not text:
        return "", False

    redacted = False
    cleaned = text

    if _CARD_OR_AADHAAR_RE.search(cleaned):
        cleaned = _CARD_OR_AADHAAR_RE.sub("[REDACTED-SENSITIVE-NUMBER]", cleaned)
        redacted = True

    def _mask_sensitive(match: re.Match[str]) -> str:
        nonlocal redacted
        label = match.group(1)
        digits = match.group(2)
        if dummy_code and digits == dummy_code:
            return match.group(0)
        redacted = True
        return f"{label} [REDACTED-CODE]"

    cleaned = _SENSITIVE_CODE_RE.sub(_mask_sensitive, cleaned)
    return cleaned, redacted


def sanitize_phone_display(phone: str) -> str:
    """Normalize an Indian or international phone number cleanly without storing non-phone junk."""
    digits = re.sub(r"[^\d+]", "", phone or "")
    if not digits:
        return ""
    if len(digits) == 10 and digits[0] in "6789":
        return f"+91{digits}"
    if len(digits) == 12 and digits.startswith("91"):
        return f"+{digits}"
    if digits.startswith("+"):
        return digits
    return f"+{digits}"
