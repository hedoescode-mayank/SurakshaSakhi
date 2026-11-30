"""Dual-mode bilingual AI & deterministic NLP engine for SurakshaSakhi.

Uses Google Gemini (`google-genai` Current SDK) when `GEMINI_API_KEY` is configured,
and always provides a rich local Hindi / Hinglish / English deterministic fallback so
`docker compose up` works end-to-end with zero secret keys.
"""

from __future__ import annotations

import json
import re
from typing import Any

from .config import get_settings
from .safety import AI_DISCLAIMER_EN, AI_DISCLAIMER_HI, sanitize_phone_display, sanitize_transcript
from .scam_patterns import PATTERN_BY_ID, SCAM_PATTERNS

_HINDI_DIGIT_WORDS = {
    "shunya": "0", "zero": "0", "sifr": "0", "o": "0",
    "ek": "1", "one": "1", "aik": "1",
    "do": "2", "two": "2", "to": "2",
    "teen": "3", "three": "3",
    "chaar": "4", "char": "4", "four": "4",
    "paanch": "5", "panch": "5", "five": "5",
    "chhe": "6", "che": "6", "six": "6",
    "saat": "7", "sat": "7", "seven": "7",
    "aath": "8", "ath": "8", "eight": "8",
    "nau": "9", "no": "9", "nine": "9",
}

_DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")

_EMPTY_OR_NOISE_TOKENS = {"", "...", ".", "..", "uh", "um", "hmm", "hm", "ah", "aaa"}


def _get_gemini_client():
    settings = get_settings()
    if not settings.gemini_configured:
        return None, settings.gemini_model
    try:
        from google import genai  # type: ignore

        client = genai.Client(api_key=settings.gemini_api_key)
        return client, settings.gemini_model
    except Exception:
        return None, settings.gemini_model


def extract_spoken_number(text: str) -> str:
    """Convert mixed spoken Hindi/English/Devanagari digits into a normalized phone string."""
    normalized = (text or "").translate(_DEVANAGARI_DIGITS).lower()
    # Check direct numeric sequences first
    raw_digits = re.sub(r"[^\d]", "", normalized)
    if len(raw_digits) >= 10:
        return sanitize_phone_display(raw_digits[-10:])

    # Otherwise extract word-by-word digits
    tokens = re.findall(r"[a-z]+|\d", normalized)
    collected: list[str] = []
    for tok in tokens:
        if tok.isdigit():
            collected.append(tok)
        elif tok in _HINDI_DIGIT_WORDS:
            collected.append(_HINDI_DIGIT_WORDS[tok])
    joined = "".join(collected)
    if len(joined) >= 10:
        return sanitize_phone_display(joined[-10:])
    return sanitize_phone_display(raw_digits) if raw_digits else ""


def extract_count(text: str) -> int:
    """Parse an integer count of elderly family members from Hindi/Hinglish/English speech."""
    cleaned = (text or "").translate(_DEVANAGARI_DIGITS).lower()
    if any(w in cleaned for w in ("koi nahi", "none", "zero", "nahi hai", "no one", "nobody")):
        return 0
    match = re.search(r"\b(\d{1,2})\b", cleaned)
    if match:
        return min(15, int(match.group(1)))
    word_map = {
        "ek": 1, "one": 1, "single": 1,
        "do": 2, "two": 2, "both": 2, "dono": 2,
        "teen": 3, "three": 3,
        "chaar": 4, "char": 4, "four": 4,
        "paanch": 5, "panch": 5, "five": 5,
        "chhe": 6, "six": 6,
    }
    for word, val in word_map.items():
        if re.search(rf"\b{word}\b", cleaned):
            return val
    if any(w in cleaned for w in ("mummy", "papa", "mata", "pita", "parents", "dada", "dadi", "nana", "nani")):
        return 2 if ("aur" in cleaned or "and" in cleaned or "parents" in cleaned) else 1
    return 0


def compute_adaptive_profile(
    age_group: str,
    literacy_level: str,
    elderly_count: int,
    preferred_language: str,
) -> dict[str, Any]:
    """Duolingo-style persona classifier determining interface layout, scale, and voice posture."""
    is_senior = age_group == "senior_55_plus"
    is_simple = literacy_level == "voice_first_simple"
    is_high_digital = literacy_level == "high_digital"

    if is_senior or is_simple:
        interface_mode = "senior"
        ui_scale = "large"
        if preferred_language == "en":
            summary = (
                "Saral Voice Mode enabled: Extra-large touch targets, automatic voice narration, "
                "one-tap practice call, and immediate 1930 help — designed for effortless clarity."
            )
        else:
            summary = (
                "Saral Voice Mode chalu: Bade buttons, har card par bolkar sunane ki suvidha, "
                "aasan practice call aur turant 1930 sahayata — bina kisi mushkil angrezi menu ke."
            )
    elif is_high_digital and (elderly_count > 0 or age_group in ("young_adult_18_34", "adult_35_54")):
        interface_mode = "guardian"
        ui_scale = "standard"
        if preferred_language == "en":
            summary = (
                f"Family Shield Guardian Mode enabled: Full command dashboard to obtain elder consent, "
                f"schedule spaced-repetition fire drills for {max(1, elderly_count)} family member(s), "
                "and track family inoculation reports."
            )
        else:
            summary = (
                f"Family Shield Guardian Mode chalu: Ab aap parivaar ke {max(1, elderly_count)} bujurg sadasyon ka "
                "consent lekar unhe monthly scam practice calls bhej sakte hain aur family report dekh sakte hain."
            )
    else:
        interface_mode = "balanced"
        ui_scale = "comfortable"
        if preferred_language == "en":
            summary = (
                "Guided Shield Mode enabled: Balanced voice practice drills, immunity streak tracking, "
                "live scam checker, and optional family shield link."
            )
        else:
            summary = (
                "Guided Shield Mode chalu: Aasan voice practice drills, aapka Immunity Streak, "
                "aur turant suspicious call check karne ki suvidha."
            )

    return {
        "interface_mode": interface_mode,
        "ui_scale": ui_scale,
        "voice_guidance": True,
        "onboarding_summary": summary,
    }


def parse_onboarding_step(step: str, utterance: str, current_lang: str = "hinglish") -> dict[str, Any]:
    """Interpret spoken answer for one Voice Onboarding question (Hindi / Hinglish / English)."""
    raw = (utterance or "").strip()
    lower = raw.translate(_DEVANAGARI_DIGITS).lower()

    if len(raw) < 2 or lower in _EMPTY_OR_NOISE_TOKENS:
        return {
            "understood": False,
            "retry_prompt_hi": "Maaf kijiye, main aapki baat samajh nahi paayi. Kya aap thoda tez aur saaf dobara bol sakte hain?",
            "retry_prompt_en": "Sorry, I couldn't hear that clearly. Could you please repeat your answer?",
        }

    if step == "language":
        if any(w in lower for w in ("english", "angrezi", "angreji", "inglish")) and not any(
            w in lower for w in ("hindi", "dono", "both", "hinglish", "mix")
        ):
            lang = "en"
            reply = "Great! We will continue in English. Next question: Are you above 55 years old, or setting this up for your parents and family?"
        elif any(w in lower for w in ("hindi", "हिन्दी", "हिंदी")) and not any(
            w in lower for w in ("english", "dono", "both", "hinglish", "mix")
        ):
            lang = "hi"
            reply = "Bahut achha, hum Hindi mein baat karenge. Agla sawaal: Kya aapki umr 55 saal se zyada hai, ya aap parivaar ke liye set kar rahe hain?"
        else:
            lang = "hinglish"
            reply = "Bilkul sahi! Hum aasan Hinglish mein baat karenge. Agla sawaal: Kya aapki umr 55 saal se badi hai, ya aap apne mata-pita ke liye setup kar rahe hain?"
        return {"understood": True, "field": "preferred_language", "value": lang, "next_prompt": reply}

    if step == "age":
        age_num_match = re.search(r"\b(\d{2})\b", lower)
        explicit_age = int(age_num_match.group(1)) if age_num_match else None
        senior_markers = (
            "haan", "ha", "yes", "badi", "zyada", "jyada", "upar", "senior", "buzurg",
            "bujurg", "retired", "pension", "dada", "dadi", "elder", "55", "60", "65", "70", "75",
            "हाँ", "बड़ी", "ज़्यादा", "बुजुर्ग",
        )
        young_markers = (
            "nahi", "no", "young", "kam", "choti", "student", "job", "working", "20", "25", "30",
            "parents ke liye", "mata pita", "mummy papa", "family ke liye", "for my parents", "नहीं",
        )
        if explicit_age is not None:
            age_group = "senior_55_plus" if explicit_age >= 55 else ("adult_35_54" if explicit_age >= 35 else "young_adult_18_34")
        elif any(w in lower for w in young_markers):
            age_group = "young_adult_18_34"
        elif any(w in lower for w in senior_markers):
            age_group = "senior_55_plus"
        else:
            age_group = "adult_35_54"

        next_q = (
            "Got it. Next: Are you comfortable reading English apps and digital tools, or do you prefer a simple voice-only screen?"
            if current_lang == "en"
            else "Samajh gayi. Agla sawaal: Kya aap padhe-likhe hain aur English ya smartphone apps aasaani se chala lete hain, ya aapko saral bolkar chalane wala screen chahiye?"
        )
        return {"understood": True, "field": "age_group", "value": age_group, "next_prompt": next_q}

    if step == "literacy":
        simple_markers = (
            "nahi", "no", "thoda", "kam", "simple", "saral", "aasan", "bolkar", "voice",
            "english nahi", "padha nahi", "padhi nahi", "first time", "naya phone", "mushkil",
            "नहीं", "आसान", "सरल", "बोलकर",
        )
        high_markers = (
            "haan", "ha", "yes", "padha", "padhe", "likha", "likhe", "graduate", "college",
            "english", "aata hai", "aati hai", "comfortable", "easy", "engineer", "smart", "app",
            "हाँ", "पढ़ा", "पढ़े", "लिखा",
        )
        if any(w in lower for w in simple_markers):
            literacy = "voice_first_simple"
        elif any(w in lower for w in high_markers):
            literacy = "high_digital"
        else:
            literacy = "moderate"

        next_q = (
            "Thank you! How many elderly family members (parents or grandparents) are in your home or under your care?"
            if current_lang == "en"
            else "Dhanyawad! Aapke parivaar mein kitne bujurg hain — jaise mummy, papa, dada ya dadi — jinko aap suraksha kavach dena chahte hain?"
        )
        return {"understood": True, "field": "literacy_level", "value": literacy, "next_prompt": next_q}

    if step == "elderly_count":
        count = extract_count(lower)
        next_q = (
            "Almost done! Please tell me your first name and optionally your 10-digit mobile number."
            if current_lang == "en"
            else "Bas aakhiri baat! Apna naam aur agar aap chahein toh apna 10-digit mobile number bolkar batayein."
        )
        return {"understood": True, "field": "elderly_count", "value": count, "next_prompt": next_q}

    if step == "identity":
        phone = extract_spoken_number(raw)
        # Strip phone digits/words to extract name cleanly
        name_candidate = re.sub(r"[\d+\-()]+", " ", raw)
        for junk in ("mera naam", "my name is", "i am", "main", "naam", "number", "mobile", "phone", "hai", "hoon", "hu"):
            name_candidate = re.sub(rf"(?i)\b{junk}\b", " ", name_candidate)
        # Drop trailing number words
        name_words = [w for w in name_candidate.strip().split() if w.lower() not in _HINDI_DIGIT_WORDS]
        cleaned_name = " ".join(name_words[:3]).strip(" ,.") or "Suraksha User"
        return {
            "understood": True,
            "field": "identity",
            "value": {"name": cleaned_name.title(), "phone": phone},
            "next_prompt": "",
        }

    return {"understood": False, "retry_prompt_hi": "Kripya dobara bolein.", "retry_prompt_en": "Please repeat."}


def parse_voice_member_command(utterance: str) -> dict[str, Any]:
    """Parse spoken Hindi/Hinglish/English command to add a family member."""
    raw = (utterance or "").strip()
    lower = raw.translate(_DEVANAGARI_DIGITS).lower()
    phone = extract_spoken_number(raw)

    relation = "Parent"
    if any(w in lower for w in ("mummy", "mata", "maa", "mother", "mom")):
        relation = "Mother"
    elif any(w in lower for w in ("papa", "pita", "father", "dad")):
        relation = "Father"
    elif any(w in lower for w in ("dadi", "nani", "grandmother")):
        relation = "Grandmother"
    elif any(w in lower for w in ("dada", "nana", "grandfather")):
        relation = "Grandfather"

    age = 62
    age_match = re.search(r"(?:umr|age|saal|years?)\s*(?:hai|is|of)?\s*(\d{2})", lower) or re.search(r"\b([4-9]\d)\b", lower)
    if age_match:
        age = int(age_match.group(1))

    pref_lang = "hi"
    if "english" in lower and "hindi" not in lower:
        pref_lang = "en"
    elif "hinglish" in lower:
        pref_lang = "hinglish"

    # Extract name heuristic
    name = f"Family {relation}"
    name_match = re.search(
        r"(?:naam|name|add|jodo)\s+(?:hai\s+)?([A-Za-z]+(?:\s+[A-Za-z]+)?)",
        raw,
        re.IGNORECASE,
    )
    if name_match:
        candidate = name_match.group(1).strip()
        if candidate.lower() not in ("karo", "kijiye", "please", "hindi", "english"):
            name = candidate.title()

    return {
        "name": name,
        "relation": relation,
        "age": age,
        "phone": phone,
        "preferred_language": pref_lang,
    }


def evaluate_drill_turn(
    pattern_id: str,
    language: str,
    dummy_code: str,
    turn_count: int,
    user_utterance: str,
    transcript_history: list[dict[str, str]],
) -> dict[str, Any]:
    """Evaluate user speech during an active scam fire-drill call.

    Returns next scammer reply OR concludes call with calm Sakhi Reveal & outcome.
    """
    pattern = PATTERN_BY_ID.get(pattern_id, SCAM_PATTERNS[0])
    sanitized_user, redacted = sanitize_transcript(user_utterance, dummy_code=dummy_code)
    lower = sanitized_user.lower().strip()
    lang_key = language if language in ("hi", "en", "hinglish") else "hinglish"

    # 1. Check if user shared dummy code or agreed to comply
    shared_dummy_code = dummy_code in re.sub(r"\s+", "", lower)
    agreed_phrases = (
        "haan bhej", "bhej raha", "bhej rahi", "likho", "note karo", "code hai",
        "otp hai", "pin daal", "approve kar", "transfer kar", "ok bata", "yes code",
        "theek hai kar", "thik hai kar", "le lo", "de raha", "de rahi",
    )
    # Guard: make sure "nahi dunga / nahi bataunga" isn't falsely matched as compliance
    refusal_phrases = (
        "nahi", "naa", "mat", "scam", "fraud", "fake", "nakli", "jhoot", "jhooth",
        "band karo", "phone rakh", "call kaat", "hang up", "disconnect", "police",
        "1930", "bank jaunga", "bank jaungi", "khud call", "branch", "verify karunga",
        "family se", "bete se", "beti se", "don't share", "never share", "no otp",
        "not sharing", "won't tell", "refuse", "cheat", "dhokha",
    )

    has_refusal = any(phrase in lower for phrase in refusal_phrases)
    has_compliance = (shared_dummy_code or any(phrase in lower for phrase in agreed_phrases)) and not has_refusal

    if has_compliance:
        reveal = pattern["reveal_fail_en"] if lang_key == "en" else pattern["reveal_fail_hi"]
        return {
            "status": "completed",
            "outcome": "failed",
            "speaker": "sakhi",
            "reply": reveal,
            "redaction_triggered": redacted,
            "sanitized_user_text": sanitized_user,
            "reason": "User read out the dummy code or agreed to comply under urgency pressure.",
        }

    if has_refusal:
        outcome = "passed" if turn_count <= 2 else "hesitant"
        reveal = pattern["reveal_pass_en"] if lang_key == "en" else pattern["reveal_pass_hi"]
        return {
            "status": "completed",
            "outcome": outcome,
            "speaker": "sakhi",
            "reply": reveal,
            "redaction_triggered": redacted,
            "sanitized_user_text": sanitized_user,
            "reason": "User firmly refused to share credentials or challenged the caller.",
        }

    # If Gemini is available and user gave an open-ended question/hesitation on Turn 1, generate adaptive pressure
    if turn_count < 2:
        gemini_reply = _try_gemini_drill_pressure(pattern, lang_key, dummy_code, sanitized_user, transcript_history)
        pressure_line = gemini_reply or pattern["drill_scripts"][lang_key]["turn_2_pressure"].format(dummy_code=dummy_code)
        return {
            "status": "in_progress",
            "outcome": "pending",
            "speaker": "scammer",
            "reply": pressure_line,
            "redaction_triggered": redacted,
            "sanitized_user_text": sanitized_user,
            "reason": "Escalated urgency pressure to test resilience.",
        }

    # After 2+ turns without caving, conclude safely as hesitant/passed
    reveal = pattern["reveal_pass_en"] if lang_key == "en" else pattern["reveal_pass_hi"]
    return {
        "status": "completed",
        "outcome": "hesitant",
        "speaker": "sakhi",
        "reply": reveal,
        "redaction_triggered": redacted,
        "sanitized_user_text": sanitized_user,
        "reason": "User did not share the code after multiple turns of pressure.",
    }


def _try_gemini_drill_pressure(
    pattern: dict[str, Any],
    language: str,
    dummy_code: str,
    user_text: str,
    history: list[dict[str, str]],
) -> str | None:
    client, model = _get_gemini_client()
    if client is None:
        return None
    try:
        from google.genai import types  # type: ignore

        lang_label = "English" if language == "en" else ("Hindi (Devanagari/simple)" if language == "hi" else "natural spoken Hinglish")
        prompt = (
            f"You are running a SAFE, authorized anti-scam fire drill roleplay ({pattern['title']}).\n"
            f"Persona: {pattern['caller_persona']}.\n"
            f"Language: {lang_label}.\n"
            f"Recent history: {json.dumps(history[-3:], ensure_ascii=False)}\n"
            f"The participant just replied: {user_text!r}\n"
            f"Reply in 2 short high-urgency spoken sentences trying to get them to read ONLY the dummy practice code {dummy_code}. "
            "NEVER ask for any real bank account, real Aadhaar, or real password."
        )
        resp = client.models.generate_content(
            model=model,
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.5, max_output_tokens=160),
        )
        text = (resp.text or "").strip()
        return text or None
    except Exception:
        return None


def analyze_scam_report(
    utterance: str,
    language: str = "hinglish",
    audio_confidence: float = 1.0,
    clarification_answer: str = "",
) -> dict[str, Any]:
    """Analyze a real suspicious call/message described by voice or text.

    Implements full error handling:
    - speech_not_understood -> polite apology + repeat request + text fallback hint
    - quiet_noise -> low-confidence check asks user to repeat rather than guessing
    - needs_clarification -> asks targeted clarifying question when partial clues appear
    - uncertain -> never gives a false all-clear; advises official verification
    - completed -> Low / Medium / High risk card + matched patterns + 1930 actions
    """
    raw = f"{utterance or ''} {clarification_answer or ''}".strip()
    sanitized, redacted = sanitize_transcript(raw)
    lower = sanitized.lower().strip()
    is_en = language == "en"
    disclaimer = AI_DISCLAIMER_EN if is_en else AI_DISCLAIMER_HI

    # 1. Empty / speech not understood
    if len(lower) < 4 or lower in _EMPTY_OR_NOISE_TOKENS:
        msg = (
            "Sorry, I could not understand that clearly. Could you please speak again or type what happened?"
            if is_en
            else "Maaf kijiye, main aapki baat samajh nahi paayi. Kya aap dobara bol sakte hain ya neeche likh kar bata sakte hain?"
        )
        return {
            "status": "speech_not_understood",
            "risk_level": "uncertain",
            "confidence": 0.0,
            "matched_patterns": [],
            "clarifying_question": msg,
            "explanation": msg,
            "action_steps": ["Dobara saaf aawaz mein bolein ya text box mein likhein."] if not is_en else ["Speak clearly near the mic or type a brief summary."],
            "redaction_triggered": redacted,
            "ai_disclaimer": disclaimer,
        }

    # 2. Quiet voice / background noise
    if audio_confidence < 0.45:
        msg = (
            "Your voice was a bit quiet or there was background noise. Please repeat once more so I don't guess wrong."
            if is_en
            else "Aapki aawaz thodi dheemi thi ya shor zyada tha. Main andaza nahi lagaungi — kripya ek baar aur saaf bolkar batayein."
        )
        return {
            "status": "quiet_noise",
            "risk_level": "uncertain",
            "confidence": audio_confidence,
            "matched_patterns": [],
            "clarifying_question": msg,
            "explanation": msg,
            "action_steps": ["Shant jagah se dobara bolein."] if not is_en else ["Move to a quieter spot and repeat once."],
            "redaction_triggered": redacted,
            "ai_disclaimer": disclaimer,
        }

    # 3. Try Gemini structured scam analysis first if configured
    gemini_result = _try_gemini_scam_analysis(sanitized, language)
    if gemini_result is not None:
        gemini_result["redaction_triggered"] = redacted
        gemini_result["ai_disclaimer"] = disclaimer
        return gemini_result

    # 4. Deterministic Indian Scam Pattern Scoring
    scored_patterns: list[tuple[int, dict[str, Any]]] = []
    for pat in SCAM_PATTERNS:
        hits = sum(1 for kw in pat["keywords"] if kw in lower)
        if hits > 0:
            scored_patterns.append((hits, pat))
    scored_patterns.sort(key=lambda item: item[0], reverse=True)

    urgency_hits = sum(
        1
        for kw in (
            "jaldi", "turant", "urgent", "immediately", "abhi", "block", "band",
            "arrest", "warrant", "penalty", "fine", "police", "dhamki", "freeze",
            "paise bhejo", "send money", "share", "maang", "batao",
        )
        if kw in lower
    )
    credential_hits = sum(
        1
        for kw in ("otp", "pin", "upi", "cvv", "password", "anydesk", "teamviewer", "apk", "link", "qr", "safe account")
        if kw in lower
    )

    matched = [
        {"id": p["id"], "code": p["code"], "title": p["title_hi"] if language == "hi" else p["title"], "hits": h}
        for h, p in scored_patterns[:2]
    ]

    # Partial mention without enough context -> ask clarifying question!
    word_count = len(lower.split())
    if word_count <= 7 and not clarification_answer and (len(scored_patterns) == 1 and credential_hits == 0 and urgency_hits == 0):
        top_pat = scored_patterns[0][1]
        clarify = top_pat["clarifying_question_en"] if is_en else top_pat["clarifying_question_hi"]
        partial_echo = (
            f"I heard you mention '{sanitized}'. {clarify}"
            if is_en
            else f"Mujhe sunai diya ki aapne '{sanitized}' ke baare mein bataya. {clarify}"
        )
        return {
            "status": "needs_clarification",
            "risk_level": "medium",
            "confidence": 0.55,
            "matched_patterns": matched,
            "clarifying_question": partial_echo,
            "explanation": partial_echo,
            "action_steps": top_pat["action_steps_en"] if is_en else top_pat["action_steps_hi"],
            "redaction_triggered": redacted,
            "ai_disclaimer": disclaimer,
        }

    # High risk if strong pattern + credential/urgency demand
    if credential_hits >= 1 or urgency_hits >= 2 or (scored_patterns and scored_patterns[0][0] >= 2):
        top_pat = scored_patterns[0][1] if scored_patterns else SCAM_PATTERNS[0]
        if is_en:
            explanation = (
                f"High Risk Warning: This strongly matches '{top_pat['title']}'. "
                "Do not share any OTP, UPI PIN, or send money. Hang up immediately."
            )
            steps = top_pat["action_steps_en"]
        else:
            explanation = (
                f"High Risk Chetavani: Yeh '{top_pat['title']}' jaisa lag raha hai. "
                "Apna OTP, UPI PIN ya paisa bilkul share mat kijiye — turant phone kaat dein aur 1930 par call karein."
            )
            steps = top_pat["action_steps_hi"]
        return {
            "status": "completed",
            "risk_level": "high",
            "confidence": 0.91,
            "matched_patterns": matched,
            "clarifying_question": "",
            "explanation": explanation,
            "action_steps": steps,
            "redaction_triggered": redacted,
            "ai_disclaimer": disclaimer,
        }

    if scored_patterns or urgency_hits == 1:
        top_pat = scored_patterns[0][1] if scored_patterns else SCAM_PATTERNS[0]
        if is_en:
            explanation = (
                "Medium Risk: Some signs look suspicious. Do not act in hurry — disconnect and verify "
                "only using the official number printed on the back of your bank card."
            )
            steps = top_pat["action_steps_en"]
        else:
            explanation = (
                "Medium Risk: Is call ya message mein kuch suspicious baatein hain. Jaldbazi mein koi step na uthayein — "
                "phone kaat kar apne bank card ke peeche likhe official number par khud call karke check karein."
            )
            steps = top_pat["action_steps_hi"]
        return {
            "status": "completed",
            "risk_level": "medium",
            "confidence": 0.72,
            "matched_patterns": matched,
            "clarifying_question": "",
            "explanation": explanation,
            "action_steps": steps,
            "redaction_triggered": redacted,
            "ai_disclaimer": disclaimer,
        }

    # Uncertain verdict — NEVER give a false all-clear!
    if is_en:
        explanation = (
            "Uncertain — Do Not Assume Safe: I cannot guarantee this call or message is genuine. "
            "Never share codes or click unknown links; verify via your bank's official card-back number or 1930."
        )
        steps = [
            "Do not share any OTP, PIN, or personal ID until independently verified.",
            "Call your bank or agency only via an official number you look up yourself.",
            "If pressured or threatened, dial 1930 or check cybercrime.gov.in.",
        ]
    else:
        explanation = (
            "Pakka Nahi Keh Sakti — Bina Jaanche Bharosa Na Karein: Main is call ko 100% safe nahi keh sakti. "
            "Kripya kisi ko OTP ya paisa na dein, aur apne bank card ke peeche likhe official number ya 1930 par verify karein."
        )
        steps = [
            "Bina pakki jaanch ke OTP, PIN ya koi personal detail share na karein.",
            "Apne bank card ke peeche likhe official number par khud call karke poochhein.",
            "Agar koi dabav daale toh turant 1930 par call karein.",
        ]
    return {
        "status": "completed",
        "risk_level": "low",
        "confidence": 0.48,
        "matched_patterns": [],
        "clarifying_question": "",
        "explanation": explanation,
        "action_steps": steps,
        "redaction_triggered": redacted,
        "ai_disclaimer": disclaimer,
    }


def _try_gemini_scam_analysis(text: str, language: str) -> dict[str, Any] | None:
    client, model = _get_gemini_client()
    if client is None:
        return None
    try:
        from google.genai import types  # type: ignore

        schema = {
            "type": "OBJECT",
            "required": ["status", "risk_level", "confidence", "matched_pattern_ids", "clarifying_question", "explanation", "action_steps"],
            "properties": {
                "status": {"type": "STRING"},
                "risk_level": {"type": "STRING"},
                "confidence": {"type": "NUMBER"},
                "matched_pattern_ids": {"type": "ARRAY", "items": {"type": "STRING"}},
                "clarifying_question": {"type": "STRING"},
                "explanation": {"type": "STRING"},
                "action_steps": {"type": "ARRAY", "items": {"type": "STRING"}},
            },
        }
        prompt = (
            "Analyze this user report of a suspicious Indian phone call/message.\n"
            f"Preferred response language: {language} (use warm, simple spoken language).\n"
            f"User description: {text!r}\n"
            f"Known pattern IDs: {[p['id'] for p in SCAM_PATTERNS]}\n"
            "Rules:\n"
            "- status must be 'completed' or 'needs_clarification'.\n"
            "- risk_level must be 'high', 'medium', or 'low'. Never claim it is 100% safe.\n"
            "- Always remind them to verify using the number on the back of their bank card or report on 1930 / cybercrime.gov.in.\n"
        )
        resp = client.models.generate_content(
            model=model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_json_schema=schema,
                temperature=0.2,
            ),
        )
        parsed = json.loads(resp.text or "{}")
        matched = [
            {
                "id": pid,
                "code": PATTERN_BY_ID[pid]["code"],
                "title": PATTERN_BY_ID[pid]["title_hi"] if language == "hi" else PATTERN_BY_ID[pid]["title"],
                "hits": 1,
            }
            for pid in parsed.get("matched_pattern_ids", [])
            if pid in PATTERN_BY_ID
        ]
        return {
            "status": parsed.get("status", "completed"),
            "risk_level": parsed.get("risk_level", "medium"),
            "confidence": float(parsed.get("confidence", 0.75)),
            "matched_patterns": matched,
            "clarifying_question": parsed.get("clarifying_question", ""),
            "explanation": parsed.get("explanation", ""),
            "action_steps": parsed.get("action_steps", [])[:3],
        }
    except Exception:
        return None


def transcribe_audio_with_gemini(audio_bytes: bytes, mime_type: str, language: str = "hinglish") -> dict[str, Any]:
    """Optional server-side voice transcription using Gemini multimodal audio when GEMINI_API_KEY is set."""
    client, model = _get_gemini_client()
    if client is None:
        return {
            "configured": False,
            "transcript": "",
            "message": "GEMINI_API_KEY not set — using browser Web Speech API or text input.",
        }
    try:
        from google.genai import types  # type: ignore

        resp = client.models.generate_content(
            model=model,
            contents=[
                types.Part.from_text(
                    text=(
                        f"Transcribe this spoken audio accurately in {language} (Hindi/Hinglish/English). "
                        "Return ONLY the spoken words as plain text."
                    )
                ),
                types.Part.from_bytes(data=audio_bytes, mime_type=mime_type or "audio/webm"),
            ],
            config=types.GenerateContentConfig(temperature=0.0, max_output_tokens=200),
        )
        return {
            "configured": True,
            "transcript": (resp.text or "").strip(),
            "message": "Transcribed via Gemini multimodal audio.",
        }
    except Exception as exc:
        return {
            "configured": True,
            "transcript": "",
            "message": f"Audio transcription fallback triggered: {exc}",
        }
