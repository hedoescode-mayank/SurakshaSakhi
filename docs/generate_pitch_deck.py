"""Generate a clean, text-selectable Pitch Deck PDF for Round 2 submission.

Follows all Round 2 deck requirements:
- <= 30 pages, <= 10 MB, 100% text-readable (no image-only slides).
- Covers Problem, Solution, Users & Market, Science/Psychology, Architecture,
  Third-Party Dependencies + Cost/Availability Risks, and Go-To-Market Plan.
"""

from __future__ import annotations

from pathlib import Path
from fpdf import FPDF

OUTPUT_PATH = Path(__file__).resolve().parent / "SurakshaSakhi_Pitch_Deck.pdf"

SLIDES = [
    {
        "kicker": "ROUND 2 SUBMISSION · EVERYDAY ACCESS FOR ALL",
        "title": "SurakshaSakhi: A Voice-First Fire Drill for Scams",
        "subtitle": "Turning a young adult's phone into a consented family shield across India.",
        "bullets": [
            "Core Mechanism: Safe monthly simulated scam calls in Hindi, Hinglish, and English (extensible to Tamil, Bengali, Telugu) followed by a calm debrief.",
            "Target Victims: Parents, grandparents, first-time smartphone users, and non-English speakers.",
            "Built on Inoculation Theory (McGuire, 1961) + Ebbinghaus Spaced Repetition.",
            "Live Working Prototype: Voice-adaptive UI (Guardian vs. Senior Saral Mode), 3-tier calling (Browser + QR Companion Handset + Twilio PSTN), and Real-Attack Voice Triage.",
        ],
    },
    {
        "kicker": "01 · THE PROBLEM",
        "title": "Fear Shuts Down Calm Thinking in Under 3 Minutes",
        "subtitle": "Static SMS alerts and apps fail when scammers create panic on a live phone call.",
        "bullets": [
            "Fraudsters pose as banks, customs/courier desks, or CBI/Police ('Digital Arrest'), shouting 'don't hang up, don't tell anyone'.",
            "Scale in India (I4C 2025): ~Rs. 19,813 crore lost across 21.7+ lakh complaints; Tamil Nadu alone lost Rs. 1,897 crore.",
            "Digital Arrest Surge: 1,23,672 complaints (Rs. 1,935 crore) in 2024; 58,239 complaints (Rs. 1,211 crore) in 2025.",
            "The Helpline Gap: Fast reporting on 1930 saved over Rs. 7,000 crore across 23+ lakh complaints — prevention before the panic transfer is even stronger.",
        ],
    },
    {
        "kicker": "02 · WHY VOICE FIRST?",
        "title": "Scams Happen on Voice Calls — So Immunity Must Be Trained by Voice",
        "subtitle": "Zero typing, zero English menus for elders; pure mother-tongue listening & speaking.",
        "bullets": [
            "Only a real ringing phone recreates urgency, authority intimidation, and panic pressure that text videos never trigger.",
            "Adaptive Voice Onboarding: Sakhi asks age, digital comfort, and elderly count by voice — morphing the UI like Duolingo into Guardian Command vs. Senior Saral Voice Mode.",
            "Indian Family Psychology: Educated adult children act as Family Guardians, securing one-time elder consent before any practice drill runs.",
            "Real Attack Mode: Anyone receiving a suspicious call right now simply speaks what happened for Risk Level, clarifying checks, audio replay, and 1930 SOS.",
        ],
    },
    {
        "kicker": "03 · HOW IT WORKS END-TO-END",
        "title": "From Consented Setup to Ebbinghaus Immunity",
        "subtitle": "5-step loop designed for safety, dignity, and measurable reflex building.",
        "bullets": [
            "1. Voice Setup & Consent: Guardian adds parents by voice; elder confirms one-time consent via link or spoken voice confirmation.",
            "2. Fire Drill Call: Sakhi phones in the elder's language (Level 1 OTP -> Level 2 UPI Collect -> Level 3 Courier -> Level 4 Digital Arrest), requesting only a synthetic dummy code.",
            "3. Calm Reveal: After hang-up or ~60s, Sakhi switches to a soothing voice: 'This was a practice call; your money is safe.'",
            "4. Spaced Repetition: Pass -> next harder drill in 14-45 days. Fail -> simpler Level 1 refresher in 3 days.",
            "5. Non-Shaming Family Report: Guardian sees outcome summary to reinforce gently over a family call.",
        ],
    },
    {
        "kicker": "04 · ADDRESSABLE MARKET & USERS",
        "title": "Protecting 140M+ Elderly & First-Time Digital Payment Households",
        "subtitle": "Bottom-up distribution powered by urban/semi-urban educated youth.",
        "bullets": [
            "Primary Buyer / Champion: 350M+ urban & semi-urban digitally literate youth and working professionals worrying about parents back home.",
            "End Protected Users: 140M+ Indian senior citizens and 400M+ UPI users vulnerable to social engineering.",
            "Bilingual Architecture: Live in Hindi, Hinglish, and Indian English; structured pattern schema ready for Tamil, Bengali, Telugu, and Marathi.",
            "Multi-User Adaptation: Automatically simplifies fonts, buttons, and audio prompts for elderly users while keeping rich telemetry for Guardians.",
        ],
    },
    {
        "kicker": "05 · TECHNICAL ARCHITECTURE & SAFETY",
        "title": "Zero-Key Docker Prototype with Real Telephony & Guardrails",
        "subtitle": "Runs out-of-the-box with `docker compose up` and zero paid secrets.",
        "bullets": [
            "Frontend: React 18 + TypeScript + Claymorphism UI (non-neon matte palette, Roboto + Noto Sans Devanagari) + Web Speech API + Web Audio Indian ringtone.",
            "Backend: FastAPI + WebSockets + SQLite (Profiles, Consent Logs, Drill Sessions, Scam Checks) + Spaced Repetition Scheduler.",
            "3-Tier Call Delivery: (a) Instant On-Screen Live Voice Call, (b) Zero-Key QR Companion Smartphone Handset over WebSocket, (c) Real Twilio PSTN TwiML <Gather> webhooks.",
            "Safety Guardrails: Regex redaction of accidental 12-16 digit numbers/real OTPs, explicit AI-generated guidance disclaimer, and zero false 'safe' assurances.",
        ],
    },
    {
        "kicker": "06 · THIRD-PARTY DEPENDENCIES & RISKS",
        "title": "Dependency Matrix, Cost Structure & Resilience Plan",
        "subtitle": "Graceful local fallbacks ensure availability even when cloud APIs fail or keys are absent.",
        "bullets": [
            "Voice / STT / TTS: Browser Web Speech API (Free) + Optional Google Gemini 2.5 Flash (`google-genai`, pay-per-token). Risk: Chrome dependency or rural bandwidth -> Mitigation: Local Hindi/Hinglish NLP fallback, audio upload fallback, and text confirmation chips.",
            "PSTN Telephony (Production): Twilio Programmable Voice or India Exotel (~Rs. 0.45-1.20/min outbound India). Risk: Telecom DLT registration, spam-label blocking, or per-minute cost -> Mitigation: DLT-registered verified caller ID + free WebSocket Companion Handset / WhatsApp voice note channel.",
            "LLM Reasoning: Google Gemini API (optional). Risk: Rate limits, latency, or API outage -> Mitigation: Deterministic Indian scam-pattern engine handles 100% of core drill turns and risk triage offline.",
            "Privacy & Liability Risk: Accidental credential speech -> Mitigation: Real-time redaction before persistence; dummy practice tokens only.",
        ],
    },
    {
        "kicker": "07 · GO-TO-MARKET & 3-MONTH PILOT",
        "title": "Launch Plan: Community Trust First, Family Viral Loop Second",
        "subtitle": "3-month pilot with 500 users scaling through Indian family & civic channels.",
        "bullets": [
            "Phase 1 (Months 1-3 Pilot): 500 participants across Resident Welfare Associations (RWAs), college NSS chapters, and senior-citizen clubs in 2 Tier-2 cities.",
            "Success Metrics: >=80% unassisted voice check/drill completion; >=85% precision across simulated OTP, UPI, Courier & Digital Arrest calls with false-alarm tracking.",
            "Phase 2 (Growth Loop): College students and corporate employees onboard 2-3 elders per household ('Diwali / Parents Day Family Shield').",
            "Phase 3 (Institutional Scale): Partnerships with cooperative banks, Gramin digital-literacy NGOs, and state cyber cells supplementing 1930 awareness.",
        ],
    },
]


def _safe(text: str) -> str:
    return (
        text.replace("—", "-")
        .replace("–", "-")
        .replace("·", "|")
        .replace("’", "'")
        .replace("“", '"')
        .replace("”", '"')
    )


def build_pdf() -> None:
    pdf = FPDF(orientation="L", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=False)

    for idx, slide in enumerate(SLIDES, start=1):
        pdf.add_page()
        # Warm porcelain background
        pdf.set_fill_color(243, 239, 230)
        pdf.rect(0, 0, 297, 210, "F")

        # Soft clay card frame
        pdf.set_fill_color(251, 249, 244)
        pdf.set_draw_color(216, 209, 196)
        pdf.rect(14, 14, 269, 182, "DF")

        # Top accent stripe (matte slate indigo + terracotta)
        pdf.set_fill_color(43, 65, 98)
        pdf.rect(14, 14, 215, 5, "F")
        pdf.set_fill_color(204, 95, 55)
        pdf.rect(229, 14, 54, 5, "F")

        # Kicker
        pdf.set_xy(24, 26)
        pdf.set_font("Helvetica", "B", 10)
        pdf.set_text_color(204, 95, 55)
        pdf.cell(0, 6, _safe(slide["kicker"]))

        # Slide Number
        pdf.set_xy(245, 26)
        pdf.set_font("Helvetica", "B", 10)
        pdf.set_text_color(108, 118, 132)
        pdf.cell(28, 6, f"{idx:02d} / {len(SLIDES):02d}", align="R")

        # Title
        pdf.set_xy(24, 36)
        pdf.set_font("Helvetica", "B", 22)
        pdf.set_text_color(29, 36, 48)
        pdf.multi_cell(248, 10, _safe(slide["title"]))

        # Subtitle
        pdf.set_xy(24, pdf.get_y() + 2)
        pdf.set_font("Helvetica", "I", 12)
        pdf.set_text_color(78, 89, 104)
        pdf.multi_cell(248, 7, _safe(slide["subtitle"]))

        # Bullets
        y_curr = max(pdf.get_y() + 8, 76)
        for bullet in slide["bullets"]:
            pdf.set_fill_color(204, 95, 55)
            pdf.ellipse(25, y_curr + 2.5, 3, 3, "F")
            pdf.set_xy(32, y_curr)
            pdf.set_font("Helvetica", "", 12)
            pdf.set_text_color(36, 48, 66)
            pdf.multi_cell(238, 7, _safe(bullet))
            y_curr = pdf.get_y() + 4.5

        # Footer
        pdf.set_xy(24, 183)
        pdf.set_font("Helvetica", "", 9)
        pdf.set_text_color(108, 118, 132)
        pdf.cell(0, 6, "SurakshaSakhi | Voice-First Family Scam Fire Drill | National Cybercrime Helpline: 1930 | cybercrime.gov.in")

    pdf.output(str(OUTPUT_PATH))
    size_kb = OUTPUT_PATH.stat().st_size / 1024
    print(f"Generated {OUTPUT_PATH} ({len(SLIDES)} slides, {size_kb:.1f} KB)")


if __name__ == "__main__":
    build_pdf()
