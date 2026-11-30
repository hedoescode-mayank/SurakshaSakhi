"""Spaced repetition & Inoculation Theory scheduler (Ebbinghaus curve).

Adjusts interval days and scam scenario complexity based on how the family
member reacted during the voice fire drill:
- Passed (hung up / refused firmly): longer interval & harder next scenario.
- Hesitant / Delayed resistance: moderate review interval, keep same difficulty.
- Failed (shared dummy code / stayed trapped): short refresher interval & Level 1 basics.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Literal

DrillOutcome = Literal["passed", "hesitant", "failed"]


def compute_next_schedule(
    outcome: DrillOutcome,
    current_level: int,
    current_score: int,
    current_streak: int,
    now: datetime | None = None,
) -> dict:
    """Calculate updated inoculation score, next difficulty level, streak, and next drill timestamp."""
    ref = now or datetime.now(timezone.utc)
    level = max(1, min(4, int(current_level or 1)))
    score = max(0, min(100, int(current_score or 50)))
    streak = max(0, int(current_streak or 0))

    if outcome == "passed":
        new_streak = streak + 1
        interval_days = min(60, 14 if new_streak == 1 else 30 if new_streak == 2 else 45)
        new_level = min(4, level + 1)
        new_score = min(100, score + 14)
        rationale_en = (
            f"Strong refusal! By Ebbinghaus spaced repetition, next harder drill (Level {new_level}) "
            f"is scheduled in {interval_days} days."
        )
        rationale_hi = (
            f"Bahut badhiya! Spaced repetition ke hisaab se agla Level {new_level} practice call "
            f"{interval_days} din baad hoga."
        )
    elif outcome == "hesitant":
        new_streak = streak
        interval_days = 7
        new_level = level
        new_score = min(100, max(20, score + 2))
        rationale_en = (
            f"Resisted after hesitation. Scheduling a 7-day reinforcement drill at Level {new_level} "
            "to sharpen fast hang-up reflex."
        )
        rationale_hi = (
            f"Thodi hichkichahat ke baad bachav hua. Reflex tez karne ke liye {interval_days} din baad "
            f"Level {new_level} par dubara practice hogi."
        )
    else:
        new_streak = 0
        interval_days = 3
        new_level = max(1, level - 1) if level > 1 else 1
        new_score = max(15, score - 15)
        rationale_en = (
            f"Fell for pressure tactic. Gentle refresher scheduled in {interval_days} days "
            f"with simpler Level {new_level} training."
        )
        rationale_hi = (
            f"Dabav mein aakar jawaab de diya. Aasan Level {new_level} refresher call "
            f"{interval_days} din baad dubara aayega."
        )

    next_drill_at = (ref + timedelta(days=interval_days)).isoformat()
    return {
        "outcome": outcome,
        "interval_days": interval_days,
        "next_level": new_level,
        "new_score": new_score,
        "new_streak": new_streak,
        "next_drill_at": next_drill_at,
        "rationale_en": rationale_en,
        "rationale_hi": rationale_hi,
    }
