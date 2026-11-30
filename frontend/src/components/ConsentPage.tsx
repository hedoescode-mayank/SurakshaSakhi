import React, { useEffect, useState } from "react";
import { CheckCircle2, Mic, Volume2, ShieldCheck } from "lucide-react";
import { api } from "../api";
import type { FamilyMember } from "../types";
import { isSpeechRecognitionSupported, speakText, startListening } from "../utils/voice";
import { SurakshaSakhiLogo } from "./BrandLogos";

interface Props {
  token: string;
}

export const ConsentPage: React.FC<Props> = ({ token }) => {
  const [member, setMember] = useState<(FamilyMember & { guardian_name: string }) | null>(null);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    api
      .getConsentDetails(token)
      .then((res) => {
        setMember(res.consent);
        if (res.consent.consent_status === "granted") {
          setConfirmed(true);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Invalid consent link"));
  }, [token]);

  const explanationHi = member
    ? `Namaste ${member.name} ji! ${member.guardian_name} ne aapki digital suraksha ke liye SurakshaSakhi chalu kiya hai. Mahine mein ek baar aapko ek safe practice call aayegi taaki aap nakli scammer ko pehchan sakein. Yeh call kabhi aapka asli OTP, PIN ya bank khata nahi maangegi.`
    : "";

  const handleConfirm = async (method: "tap_confirm" | "voice_consent", note = "") => {
    try {
      await api.confirmConsent(token, method, note);
      setConfirmed(true);
      speakText(
        "Dhanyawad! Aapki sahmati darj ho gayi hai. Ab aapka SurakshaSakhi kavach chalu hai.",
        member?.preferred_language || "hi",
        "sakhi"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record consent");
    }
  };

  const handleVoiceConsent = () => {
    if (!isSpeechRecognitionSupported()) {
      void handleConfirm("tap_confirm", "Confirmed via browser consent button.");
      return;
    }
    setListening(true);
    startListening({
      language: member?.preferred_language || "hi",
      onInterim: () => {},
      onFinal: (txt) => {
        setListening(false);
        void handleConfirm("voice_consent", `Voice consent spoken: "${txt}"`);
      },
      onError: () => {
        setListening(false);
        setError("Aawaz sunai nahi di. Neeche hara button dabakar bhi sahmati de sakte hain.");
      },
      onEnd: () => setListening(false),
    });
  };

  return (
    <div className="app-container" style={{ maxWidth: "680px" }}>
      <div className="stack-lg">
        <SurakshaSakhiLogo />

        {error && <div className="clay-card clay-tint-crimson">{error}</div>}

        {member && (
          <div className="clay-card stack-md">
            <span className="clay-badge badge-indigo">ONE-TIME FAMILY CONSENT</span>
            <h1 style={{ margin: 0 }}>Namaste, {member.name} ji</h1>
            <p style={{ fontSize: "1.06rem", margin: 0 }}>{explanationHi}</p>

            <div>
              <button
                type="button"
                className="clay-btn clay-btn-soft"
                onClick={() => speakText(explanationHi, member.preferred_language, "sakhi")}
              >
                <Volume2 size={18} /> Suniye (Play Explanation)
              </button>
            </div>

            <div className="clay-inset stack-xs">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
                <ShieldCheck size={18} color="#3B7A57" /> SurakshaSakhi Promise:
              </div>
              <div className="subtle-text">• Never asks for real OTPs, UPI PINs, or passwords.</div>
              <div className="subtle-text">• Practice calls end with a calm reveal and safety reminder.</div>
              <div className="subtle-text">• Your family guardian ({member.guardian_name}) helps guide you gently.</div>
            </div>

            {confirmed ? (
              <div className="clay-card-sm clay-tint-sage" style={{ display: "flex", alignItems: "center", gap: "12px", fontWeight: 700 }}>
                <CheckCircle2 size={24} color="#2F6849" />
                Consent Recorded! Aapka SurakshaSakhi Family Shield ab chalu hai.
              </div>
            ) : (
              <div className="row-wrap">
                <button
                  type="button"
                  className="clay-btn clay-btn-sage clay-btn-lg"
                  onClick={() => void handleConfirm("tap_confirm")}
                >
                  <CheckCircle2 size={20} /> Haan, Main Sahmat Hoon (I Agree)
                </button>
                <button
                  type="button"
                  className="clay-btn clay-btn-terracotta clay-btn-lg"
                  onClick={handleVoiceConsent}
                >
                  <Mic size={20} /> {listening ? "Sun rahi hoon..." : "Bolkar Sahmati Dein"}
                </button>
              </div>
            )}

            <div>
              <a href="/" className="clay-btn clay-btn-soft">
                Return to SurakshaSakhi Home
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
