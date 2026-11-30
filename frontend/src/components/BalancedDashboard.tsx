import React, { useState } from "react";
import { PhoneCall, Award, Smartphone } from "lucide-react";
import { api } from "../api";
import type { DashboardData, DrillSession, ScamPattern } from "../types";
import { PersonaEmblem, ScamPatternIcon } from "./BrandLogos";
import { GarudaCertificateSection } from "./GarudaCertificateSection";
import { LiveScamChecker } from "./LiveScamChecker";
import { RealCasesSection } from "./RealCasesSection";

interface Props {
  data: DashboardData;
  patterns: ScamPattern[];
  onRefresh: () => void;
  onStartDrillModal: (drill: DrillSession, pattern: ScamPattern) => void;
}

export const BalancedDashboard: React.FC<Props> = ({
  data,
  patterns,
  onRefresh,
  onStartDrillModal,
}) => {
  const { profile, members, drills, assessments, certificate } = data;
  const [busy, setBusy] = useState(false);

  const passedCount = drills.filter((d) => d.outcome === "passed").length;

  const startScenario = async (patternId: string, channel: "browser" | "handset") => {
    setBusy(true);
    try {
      const res = await api.startDrill({
        profile_id: profile.id,
        member_name: profile.name,
        phone: profile.phone,
        language: profile.preferred_language,
        pattern_id: patternId,
        channel,
        bypass_consent_for_self_practice: true,
      });
      onStartDrillModal(res.drill, res.pattern);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack-lg">
      <div className="clay-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "18px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <PersonaEmblem mode="balanced" size={56} />
          <div>
            <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#bd392b" }}>
              Personal Practice Mode
            </div>
            <h1 style={{ margin: "4px 0" }}>Namaste, {profile.name}</h1>
            <p className="subtle-text">{profile.onboarding_summary}</p>
          </div>
        </div>
        <div className="clay-card-sm clay-tint-sage" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Award size={28} color="#2F6849" />
          <div>
            <div className="mono-tech" style={{ fontSize: "0.72rem", color: "#2F6849" }}>DRILLS PASSED</div>
            <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#2F6849" }}>{passedCount}</div>
          </div>
        </div>
      </div>

      {/* Practice Scenarios */}
      <div className="clay-card stack-md">
        <div>
          <h2 className="section-title">Practice Real Indian Scam Calls Safely</h2>
          <p className="subtle-text">Pick a scenario to test your instinct against urgency and fear tactics.</p>
        </div>
        <div className="grid-2">
          {patterns.map((p) => (
            <div key={p.id} className="clay-card-sm stack-sm">
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <ScamPatternIcon patternId={p.id} size={42} />
                <div>
                  <div className="mono-tech" style={{ fontSize: "0.72rem", color: "#556173" }}>
                    LEVEL {p.difficulty_level} · {p.category}
                  </div>
                  <div style={{ fontWeight: 700 }}>{p.title}</div>
                </div>
              </div>
              <div className="row-wrap">
                <button
                  type="button"
                  className="clay-btn clay-btn-primary"
                  disabled={busy}
                  onClick={() => void startScenario(p.id, "browser")}
                >
                  <PhoneCall size={15} /> Practice Now
                </button>
                <button
                  type="button"
                  className="clay-btn clay-btn-soft"
                  disabled={busy}
                  onClick={() => void startScenario(p.id, "handset")}
                >
                  <Smartphone size={15} /> Ring My Phone
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <GarudaCertificateSection
        profile={profile}
        certificate={certificate}
        members={members}
        onUpdated={onRefresh}
      />

      <LiveScamChecker
        profileId={profile.id}
        language={profile.preferred_language}
        pastAssessments={assessments}
        onAssessmentSaved={onRefresh}
      />

      <RealCasesSection language={profile.preferred_language} />
    </div>
  );
};
