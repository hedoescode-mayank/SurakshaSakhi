"""Automated integration tests for SurakshaSakhi FastAPI backend."""

from __future__ import annotations

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_sakhi.db"
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    # Ensure tests verify zero-key startup behavior even if host env has anything set
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("TWILIO_ACCOUNT_SID", "")
    monkeypatch.setenv("TWILIO_AUTH_TOKEN", "")
    monkeypatch.setenv("TWILIO_PHONE_NUMBER", "")
    monkeypatch.setenv("PUBLIC_BASE_URL", "")

    from app.database import init_db
    from app.main import app

    init_db(str(db_file))
    with TestClient(app) as tc:
        yield tc


def test_health_starts_without_secret_keys(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["capabilities"]["gemini_configured"] is False
    assert body["capabilities"]["twilio_configured"] is False
    assert "not set" in body["capabilities"]["gemini_status_label"].lower()
    assert "not set" in body["capabilities"]["twilio_status_label"].lower()
    assert len(body["scam_patterns"]) >= 4


def test_voice_onboarding_adapts_guardian_vs_senior(client: TestClient):
    # Test Hindi/Hinglish voice step extraction
    step_lang = client.post(
        "/api/onboarding/parse-step",
        json={"step": "language", "utterance": "Hinglish dono chalega", "current_language": "hinglish"},
    )
    assert step_lang.status_code == 200
    assert step_lang.json()["value"] == "hinglish"

    step_count = client.post(
        "/api/onboarding/parse-step",
        json={"step": "elderly_count", "utterance": "Mere parivaar mein do bujurg hain mummy aur papa", "current_language": "hinglish"},
    )
    assert step_count.status_code == 200
    assert step_count.json()["value"] == 2

    # 1. Educated young adult with 2 elderly parents -> guardian mode
    guardian_res = client.post(
        "/api/profiles",
        json={
            "name": "Vikram Mehta",
            "phone": "9876543210",
            "age_group": "young_adult_18_34",
            "literacy_level": "high_digital",
            "elderly_count": 2,
            "preferred_language": "hinglish",
        },
    )
    assert guardian_res.status_code == 200
    assert guardian_res.json()["profile"]["interface_mode"] == "guardian"

    # 2. Senior citizen / voice-first simple -> senior mode
    senior_res = client.post(
        "/api/profiles",
        json={
            "name": "Pushpa Devi",
            "phone": "9811122233",
            "age_group": "senior_55_plus",
            "literacy_level": "voice_first_simple",
            "elderly_count": 0,
            "preferred_language": "hi",
        },
    )
    assert senior_res.status_code == 200
    assert senior_res.json()["profile"]["interface_mode"] == "senior"
    assert senior_res.json()["profile"]["ui_scale"] == "large"


def test_family_consent_and_spaced_repetition_drill_flow(client: TestClient):
    prof_res = client.post(
        "/api/profiles",
        json={
            "name": "Ananya Iyer",
            "phone": "9820011223",
            "age_group": "young_adult_18_34",
            "literacy_level": "high_digital",
            "elderly_count": 1,
            "preferred_language": "hinglish",
        },
    )
    profile_id = prof_res.json()["profile"]["id"]

    # Add elderly member via voice parser + creation
    parsed = client.post(
        "/api/family/parse-voice",
        json={"profile_id": profile_id, "utterance": "Meri mummy naam Kavita Iyer umr 65 number 9840055667"},
    ).json()["parsed"]
    assert parsed["relation"] == "Mother"
    assert parsed["age"] == 65
    assert parsed["phone"] == "+919840055667"

    mem_res = client.post(
        "/api/family/members",
        json={"profile_id": profile_id, **parsed},
    )
    assert mem_res.status_code == 200
    member = mem_res.json()["member"]
    assert member["consent_status"] == "pending"

    # Guardrail: cannot call relative before consent is granted
    blocked = client.post(
        "/api/drills/start",
        json={"profile_id": profile_id, "member_id": member["id"], "channel": "browser"},
    )
    assert blocked.status_code == 403

    # Grant consent via consent endpoint
    consent_ok = client.post(
        f"/api/consent/{member['consent_token']}/confirm",
        json={"method": "voice_consent", "note": "Haan main sahmat hoon"},
    )
    assert consent_ok.status_code == 200
    assert consent_ok.json()["member"]["consent_status"] == "granted"

    # Now launch drill call
    drill_res = client.post(
        "/api/drills/start",
        json={"profile_id": profile_id, "member_id": member["id"], "channel": "handset"},
    )
    assert drill_res.status_code == 200
    drill = drill_res.json()["drill"]
    dummy_code = drill["dummy_code"]

    # Answer drill
    ans = client.post(f"/api/drills/{drill['id']}/answer")
    assert ans.status_code == 200
    assert ans.json()["drill"]["status"] == "in_progress"

    # Pass by firmly refusing
    turn = client.post(
        f"/api/drills/{drill['id']}/turn",
        json={"utterance": "Nahi main koi OTP ya code nahi bataungi, khud bank jaungi", "action": "speak"},
    )
    assert turn.status_code == 200
    t_body = turn.json()
    assert t_body["drill"]["status"] == "completed"
    assert t_body["drill"]["outcome"] == "passed"
    assert t_body["schedule_update"]["next_level"] == 2
    assert t_body["schedule_update"]["interval_days"] == 14

    # Launch second drill and fail by speaking dummy code + accidental 12-digit Aadhaar redaction test
    drill2 = client.post(
        "/api/drills/start",
        json={"profile_id": profile_id, "member_id": member["id"], "channel": "browser"},
    ).json()["drill"]
    fail_turn = client.post(
        f"/api/drills/{drill2['id']}/turn",
        json={
            "utterance": f"Likh lo code {drill2['dummy_code']} aur aadhaar 123456789012",
            "action": "speak",
        },
    ).json()
    assert fail_turn["drill"]["outcome"] == "failed"
    assert fail_turn["drill"]["redaction_triggered"] is True
    assert "123456789012" not in str(fail_turn["drill"]["transcript"])
    assert fail_turn["schedule_update"]["interval_days"] == 3
    assert fail_turn["schedule_update"]["next_level"] == 1
    assert dummy_code != ""


def test_scam_checker_error_recovery_and_triage(client: TestClient):
    profile_id = client.get("/api/profiles").json()["profiles"][0]["id"]

    # 1. Empty / not understood
    empty_res = client.post(
        "/api/scam-check/analyze",
        json={"profile_id": profile_id, "utterance": "...", "language": "hinglish"},
    ).json()
    assert empty_res["status"] == "speech_not_understood"

    # 2. Quiet audio
    quiet_res = client.post(
        "/api/scam-check/analyze",
        json={"profile_id": profile_id, "utterance": "bank call", "language": "hinglish", "audio_confidence": 0.2},
    ).json()
    assert quiet_res["status"] == "quiet_noise"

    # 3. Partial clue -> clarifying question
    partial_res = client.post(
        "/api/scam-check/analyze",
        json={"profile_id": profile_id, "utterance": "Bank se call aaya", "language": "hinglish"},
    ).json()
    assert partial_res["status"] == "needs_clarification"

    # 4. High risk Digital Arrest detection
    high_res = client.post(
        "/api/scam-check/analyze",
        json={
            "profile_id": profile_id,
            "utterance": "CBI police bol rahe the digital arrest hai aur paise transfer karo",
            "language": "hinglish",
        },
    ).json()
    assert high_res["status"] == "completed"
    assert high_res["risk_level"] == "high"
    assert "1930" in " ".join(high_res["action_steps"])

    # 5. Twilio graceful fallback + TwiML test
    twilio_res = client.post(
        "/api/drills/start",
        json={
            "profile_id": profile_id,
            "member_name": "Test User",
            "phone": "9876543210",
            "channel": "twilio",
            "bypass_consent_for_self_practice": True,
        },
    ).json()
    assert twilio_res["twilio_result"]["configured"] is False
    twiml = client.post(f"/api/telephony/twiml/{twilio_res['drill']['id']}")
    assert twiml.status_code == 200
    assert "<Gather" in twiml.text


def test_auth_and_three_level_garuda_certificate(client: TestClient):
    # 1. New user signup + login
    signup = client.post(
        "/api/auth/signup",
        json={"name": "Priya Nair", "identifier": "9899001122", "password": "mypassword"},
    )
    assert signup.status_code == 200
    token = signup.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["user"]["name"] == "Priya Nair"

    # 2. Create adaptive profile linked to authenticated user
    prof_res = client.post(
        "/api/profiles",
        headers=headers,
        json={
            "name": "Priya Nair",
            "phone": "9899001122",
            "age_group": "young_adult_18_34",
            "literacy_level": "high_digital",
            "elderly_count": 2,
            "preferred_language": "hinglish",
        },
    )
    assert prof_res.status_code == 200
    profile_id = prof_res.json()["profile"]["id"]

    # Initially Level 0
    dash0 = client.get(f"/api/profiles/{profile_id}/dashboard").json()
    assert dash0["certificate"]["current_level"] == 0

    # 3. Level 1 unlocked by sharing awareness about SurakshaSakhi
    share = client.post(f"/api/profiles/{profile_id}/share-awareness")
    assert share.status_code == 200
    assert share.json()["certificate"]["level_1_unlocked"] is True
    assert share.json()["certificate"]["current_level"] == 1
    assert share.json()["certificate"]["cert_code"].startswith("GARUDA-SS-")

    # 4. Level 2 unlocked when family phone numbers are added
    m1 = client.post(
        "/api/family/members",
        json={
            "profile_id": profile_id,
            "name": "Lakshmi Nair",
            "relation": "Mother",
            "age": 64,
            "phone": "9899112233",
            "preferred_language": "hi",
        },
    ).json()["member"]
    m2 = client.post(
        "/api/family/members",
        json={
            "profile_id": profile_id,
            "name": "Mohan Nair",
            "relation": "Father",
            "age": 69,
            "phone": "9899445566",
            "preferred_language": "en",
        },
    ).json()["member"]

    dash2 = client.get(f"/api/profiles/{profile_id}/dashboard").json()
    assert dash2["certificate"]["level_2_unlocked"] is True
    assert dash2["certificate"]["current_level"] == 2
    assert dash2["certificate"]["level_3_unlocked"] is False

    # 5. Level 3 Final unlocked once every member has Garuda Saathi consent AND a drill call completes
    client.post(f"/api/consent/{m1['consent_token']}/confirm", json={"method": "voice_consent"})
    client.post(f"/api/consent/{m2['consent_token']}/confirm", json={"method": "tap_confirm"})

    drill = client.post(
        "/api/drills/start",
        json={"profile_id": profile_id, "member_id": m1["id"], "channel": "browser"},
    ).json()["drill"]
    client.post(f"/api/drills/{drill['id']}/turn", json={"action": "hangup"})

    dash3 = client.get(f"/api/profiles/{profile_id}/dashboard").json()
    assert dash3["certificate"]["level_3_unlocked"] is True
    assert dash3["certificate"]["current_level"] == 3

    # 6. Demo login works cleanly too
    demo = client.post("/api/auth/demo-login", json={"profile_id": "prof_guardian_demo"})
    assert demo.status_code == 200
    assert demo.json()["selected_profile_id"] == "prof_guardian_demo"


def test_real_cases_archive_and_state_map(client: TestClient):
    res = client.get("/api/real-cases")
    assert res.status_code == 200
    body = res.json()
    assert len(body["cases"]) == 40
    assert len(body["fraud_types"]) == 5
    assert len(body["states"]) >= 20
    assert len(body["prevention_guide"]) >= 5
    assert any(s["code"] == "MH" and s["documented_case_count"] >= 1 for s in body["states"])

