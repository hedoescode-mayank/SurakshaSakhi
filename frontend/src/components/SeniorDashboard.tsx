import React, { useState } from "react";
import { PhoneCall, Volume2, ShieldCheck } from "lucide-react";
import { api } from "../api";
import type { DashboardData, DrillSession, ScamPattern } from "../types";
import { playSoftClick, speakText } from "../utils/voice";
import { Helpline1930Badge, PersonaEmblem } from "./BrandLogos";
import { GarudaCertificateSection } from "./GarudaCertificateSection";
import { LiveScamChecker } from "./LiveScamChecker";
import { RealCasesSection } from "./RealCasesSection";

interface Props {
  data: DashboardData;
  onRefresh: () => void;
  onStartDrillModal: (drill: DrillSession, pattern: ScamPattern) => void;
}

export const SeniorDashboard: React.FC<Props> = ({ data, onRefresh, onStartDrillModal }) => {
  const { profile, members, assessments, certificate } = data;
  const [busy, setBusy] = useState(false);
  const isEn = profile.preferred_language === "en";

  const welcomeAudio = isEn
    ? `Namaste ${profile.name}. You are in Simple Voice Mode. Tap the orange button to check any suspicious call, or tap the blue button for a 1-minute safe practice call.`
    : `Namaste ${profile.name} ji. Yeh aapka aasan SurakshaSakhi screen hai. Kisi suspicious call ke baare mein poochne ke liye mic dabayein, ya safe practice call karke dekhein.`;

  const startGentlePractice = async () => {
    playSoftClick();
    setBusy(true);
    try {
      const res = await api.startDrill({
        profile_id: profile.id,
        member_name: profile.name,
        phone: profile.phone,
        language: profile.preferred_language,
        pattern_id: "OTP_KYC_BLOCK",
        channel: "browser",
        bypass_consent_for_self_practice: true,
      });
      onStartDrillModal(res.drill, res.pattern);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack-lg">
      {/* Warm Simplified Reassuring Card */}
      <div className="clay-card clay-tint-sage stack-md">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <PersonaEmblem mode="senior" size={62} />
            <div>
              <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#2d6247" }}>
                {isEn ? "Simple Voice Mode" : "Saral Voice Mode"}
              </div>
              <h1 style={{ margin: "4px 0 4px" }}>
                {isEn ? `Namaste, ${profile.name}` : `Namaste, ${profile.name} ji`}
              </h1>
              <p className="subtle-text" style={{ fontSize: "1.05rem" }}>
                {isEn
                  ? "No complex menus. Just speak in your language."
                  : "Koi mushkil button nahi, bas bolkar apni madad lein."}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="clay-btn clay-btn-sage clay-btn-lg"
            onClick={() => {
              playSoftClick();
              speakText(welcomeAudio, profile.preferred_language, "sakhi");
            }}
          >
            <Volume2 size={22} /> {isEn ? "Listen Guide" : "Suniye (Madad)"}
          </button>
        </div>

        {/* Two Giant Primary Voice-First Actions */}
        <div className="grid-2" style={{ marginTop: "8px" }}>
          <button
            type="button"
            className="clay-btn clay-btn-primary clay-btn-lg"
            style={{ minHeight: "88px", fontSize: "1.18rem", flexDirection: "column", gap: "6px" }}
            disabled={busy}
            onClick={() => void startGentlePractice()}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
              <PhoneCall size={26} />
              {isEn ? "Try Safe 1-Minute Practice Call" : "1-Minute Safe Practice Call Karein"}
            </span>
            <span style={{ fontSize: "0.86rem", fontWeight: 400, opacity: 0.9 }}>
              {isEn ? "Learn how scammers sound without any risk" : "Bina kisi khatre ke nakli scammer call ka abhyas"}
            </span>
          </button>

          <div
            className="clay-card-sm"
            style={{ display: "flex", alignItems: "center", gap: "14px", background: "#FAF7F2" }}
          >
            <ShieldCheck size={42} color="#3B7A57" />
            <div>
              <div style={{ fontWeight: 700, fontSize: "1.08rem" }}>
                {isEn ? "Golden Safety Rule" : "Suraksha ka Pakka Niyam"}
              </div>
              <div style={{ fontSize: "0.96rem", color: "#4E5968" }}>
                {isEn
                  ? "Never tell OTP, UPI PIN, or password to ANY caller. Hang up & call bank card number."
                  : "Kisi bhi caller ko OTP ya UPI PIN mat batayein. Phone kaat kar bank card ke peeche wale number par call karein."}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Giant Voice Scam Checker */}
      <LiveScamChecker
        profileId={profile.id}
        language={profile.preferred_language}
        seniorMode
        pastAssessments={assessments}
        onAssessmentSaved={onRefresh}
      />

      <GarudaCertificateSection
        profile={profile}
        certificate={certificate}
        members={members}
        onUpdated={onRefresh}
      />

      <RealCasesSection language={profile.preferred_language} />

      <Helpline1930Badge large />
    </div>
  );
};
