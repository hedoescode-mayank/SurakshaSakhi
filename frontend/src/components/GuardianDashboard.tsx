import React, { useRef, useState } from "react";
import {
  PhoneCall,
  Smartphone,
  UserPlus,
  Mic,
  MicOff,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  ExternalLink,
  Volume2,
  AlertCircle,
  MapPin,
} from "lucide-react";
import { api } from "../api";
import type { Capabilities, DashboardData, DrillSession, FamilyMember, ScamPattern } from "../types";
import { isSpeechRecognitionSupported, playSoftClick, speakText, startListening } from "../utils/voice";
import { ScamPatternIcon } from "./BrandLogos";
import { GarudaCertificateSection } from "./GarudaCertificateSection";
import { LiveScamChecker } from "./LiveScamChecker";
import { RealCasesSection } from "./RealCasesSection";

export type GuardianTab = "shield" | "cases" | "scam_check" | "reports" | "certificate";

interface Props {
  data: DashboardData;
  capabilities: Capabilities;
  patterns: ScamPattern[];
  activeTab: GuardianTab;
  onTabChange: (tab: GuardianTab) => void;
  onRefresh: () => void;
  onStartDrillModal: (drill: DrillSession, pattern: ScamPattern, twilioMsg?: string) => void;
}

const LANG_NAMES: Record<string, string> = {
  hi: "Hindi",
  hinglish: "Hinglish",
  en: "English",
  ta: "Tamil",
  bn: "Bengali",
  te: "Telugu",
};

const SCAMMER_QUOTES = [
  "Arre! Pakad liya?! 😳",
  "Main toh bas OTP maang raha tha...",
  "Aapko itna smart kisne banaya? 🥲",
  "Please police ko mat batana!",
  "Link mat kholo, meri galti thi!",
];

export const GuardianDashboard: React.FC<Props> = ({
  data,
  capabilities,
  patterns,
  activeTab,
  onTabChange,
  onRefresh,
  onStartDrillModal,
}) => {
  const { profile, members, drills, assessments, certificate, stats } = data;

  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("Mother");
  const [age, setAge] = useState(64);
  const [phone, setPhone] = useState("");
  const [prefLang, setPrefLang] = useState("hi");
  const [voiceAdding, setVoiceAdding] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const [selectedPatternId, setSelectedPatternId] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string>("");
  const [statusError, setStatusError] = useState("");
  const [busy, setBusy] = useState(false);

  // Scammer rail mascot state
  const [scammerCaught, setScammerCaught] = useState(false);
  const [scammerQuote, setScammerQuote] = useState("");

  const stopListenRef = useRef<(() => void) | null>(null);

  // Honest metrics computed strictly from actual DB records
  const testedMembers = members.filter((m) => m.last_outcome !== "not_tested");
  const testedAvgScore =
    testedMembers.length > 0
      ? Math.round(testedMembers.reduce((sum, m) => sum + m.immunity_score, 0) / testedMembers.length)
      : null;
  const consentPct =
    stats.family_count > 0 ? Math.round((stats.consented_count / stats.family_count) * 100) : 0;

  const pendingConsentMembers = members.filter((m) => m.consent_status !== "granted");
  const needsFollowupMembers = members.filter(
    (m) => m.consent_status === "granted" && m.last_outcome === "failed"
  );

  const handleVoiceFillMember = () => {
    playSoftClick();
    if (voiceAdding) {
      stopListenRef.current?.();
      setVoiceAdding(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setStatusError("Voice fill requires Chrome or Edge. You can enter family details directly below.");
      return;
    }
    setVoiceAdding(true);
    setStatusError("");
    stopListenRef.current = startListening({
      language: profile.preferred_language,
      onInterim: (t) => setVoiceText(t),
      onFinal: async (t) => {
        setVoiceAdding(false);
        setVoiceText(t);
        try {
          const res = await api.parseFamilyVoice(profile.id, t);
          setName(res.parsed.name);
          setRelation(res.parsed.relation);
          setAge(res.parsed.age);
          if (res.parsed.phone) setPhone(res.parsed.phone);
          setPrefLang(res.parsed.preferred_language);
          setShowAddForm(true);
        } catch (err) {
          setStatusError(err instanceof Error ? err.message : "Could not parse voice input.");
        }
      },
      onError: () => {
        setVoiceAdding(false);
        setStatusError("Could not hear clearly. Try speaking again or use the form.");
      },
      onEnd: () => setVoiceAdding(false),
    });
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setBusy(true);
    setStatusError("");
    try {
      await api.addFamilyMember({
        profile_id: profile.id,
        name,
        relation,
        age,
        phone,
        preferred_language: prefLang,
      });
      setName("");
      setPhone("");
      setShowAddForm(false);
      setVoiceText("");
      onRefresh();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "Failed to add family member.");
    } finally {
      setBusy(false);
    }
  };

  const handleInPersonVoiceConsent = async (member: FamilyMember) => {
    playSoftClick();
    setBusy(true);
    try {
      await api.confirmConsent(
        member.consent_token,
        "voice_consent",
        `In-person family voice consent recorded with ${profile.name}.`
      );
      speakText(
        `${member.name} ka consent record ho gaya hai. Ab SurakshaSakhi safe practice calls bhej sakti hai.`,
        member.preferred_language,
        "sakhi"
      );
      onRefresh();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "Consent recording failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchDrill = async (
    channel: "browser" | "handset" | "twilio",
    member?: FamilyMember
  ) => {
    playSoftClick();
    setBusy(true);
    setStatusError("");
    try {
      const res = await api.startDrill({
        profile_id: profile.id,
        member_id: member ? member.id : null,
        member_name: member ? member.name : profile.name,
        phone: member ? member.phone : profile.phone,
        language: member ? member.preferred_language : profile.preferred_language,
        pattern_id: selectedPatternId || undefined,
        channel,
        bypass_consent_for_self_practice: !member,
      });
      onStartDrillModal(
        res.drill,
        res.pattern,
        res.twilio_result && !res.twilio_result.placed ? res.twilio_result.message : undefined
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "Could not start drill.");
    } finally {
      setBusy(false);
    }
  };

  const copyConsentInvite = (member: FamilyMember) => {
    playSoftClick();
    const link = `${window.location.origin}/consent/${member.consent_token}`;
    const msg = `Namaste ${member.name}, maine aapki digital suraksha ke liye SurakshaSakhi chalu kiya hai. Is link par click karke apni sahmati dein (yeh sirf safe scam practice call hai, kabhi asli OTP nahi mangega): ${link}`;
    navigator.clipboard.writeText(msg).then(() => {
      setCopiedId(member.id);
      window.setTimeout(() => setCopiedId(""), 2200);
    });
  };

  const catchScammer = () => {
    playSoftClick();
    setScammerCaught(true);
    setScammerQuote(SCAMMER_QUOTES[Math.floor(Math.random() * SCAMMER_QUOTES.length)]);
    window.setTimeout(() => setScammerCaught(false), 5500);
  };

  return (
    <div className="workspace-grid">
      {/* PRIMARY WORKSPACE COLUMN (Left / Wide) */}
      <div className="stack-md">
        {statusError && (
          <div className="clay-card-sm clay-tint-crimson" role="alert" style={{ fontWeight: 500 }}>
            {statusError}
          </div>
        )}

        {/* VIEW 1: FAMILY SHIELD & ROSTER */}
        {activeTab === "shield" && (
          <section className="clay-card stack-md" role="tabpanel" aria-label="Family Shield Roster">
            {/* Editorial Family Header (Integrated directly with Garuda — zero extra banner box) */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "18px", flex: 1, minWidth: "240px" }}>
                <img
                  src="/assets/garuda-mascot.png"
                  alt="Garuda Shield Mascot"
                  style={{ width: "86px", height: "auto", imageRendering: "pixelated" }}
                />
                <div className="stack-xs">
                  <h1 style={{ margin: 0, fontSize: "clamp(1.5rem, 2.3vw, 1.95rem)" }}>
                    {profile.name}’s Family Shield
                  </h1>
                  <p className="subtle-text">
                    Add parents or grandparents by voice, record consent, and send safe monthly practice calls.
                  </p>
                </div>
              </div>

              <div className="row-wrap">
                <button
                  type="button"
                  className={`clay-btn ${voiceAdding ? "clay-btn-crimson" : "clay-btn-terracotta"}`}
                  onClick={handleVoiceFillMember}
                >
                  {voiceAdding ? <MicOff size={16} /> : <Mic size={16} />}
                  {voiceAdding ? "Stop Listening" : "Add by Voice"}
                </button>
                <button
                  type="button"
                  className="clay-btn clay-btn-primary"
                  onClick={() => {
                    playSoftClick();
                    setShowAddForm((prev) => !prev);
                  }}
                >
                  <UserPlus size={16} /> {showAddForm ? "Close Form" : "Add Member"}
                </button>
              </div>
            </div>

            {voiceText && (
              <div className="clay-inset">
                <strong>Voice transcript:</strong> “{voiceText}”
              </div>
            )}

            {/* Scenario Toolbar (Hairline separated, zero nested card) */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                flexWrap: "wrap",
                padding: "12px 0",
                borderTop: "1px solid var(--border-subtle)",
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", flex: 1 }}>
                <label htmlFor="drill-pattern-select" style={{ fontSize: "0.86rem", fontWeight: 600, color: "#67584e" }}>
                  Practice scenario:
                </label>
                <select
                  id="drill-pattern-select"
                  className="clay-select"
                  style={{ maxWidth: "360px" }}
                  value={selectedPatternId}
                  onChange={(e) => setSelectedPatternId(e.target.value)}
                >
                  <option value="">Automatic (Ebbinghaus Level)</option>
                  {patterns.map((p) => (
                    <option key={p.id} value={p.id}>
                      Level {p.difficulty_level}: {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="clay-btn clay-btn-soft clay-btn-sm"
                disabled={busy}
                onClick={() => void handleLaunchDrill("browser")}
              >
                <PhoneCall size={15} /> Self-Test Drill
              </button>
            </div>

            {/* Add Member Form */}
            {showAddForm && (
              <form onSubmit={handleAddMember} className="clay-inset stack-md">
                <div className="grid-2">
                  <div className="stack-xs">
                    <label htmlFor="member-name" style={{ fontWeight: 600, fontSize: "0.86rem" }}>
                      Full Name
                    </label>
                    <input
                      id="member-name"
                      className="clay-input"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Sunita Devi"
                    />
                  </div>
                  <div className="stack-xs">
                    <label htmlFor="member-phone" style={{ fontWeight: 600, fontSize: "0.86rem" }}>
                      Mobile Number (+91 / 10 digits)
                    </label>
                    <input
                      id="member-phone"
                      className="clay-input"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                    />
                  </div>
                  <div className="stack-xs">
                    <label htmlFor="member-relation" style={{ fontWeight: 600, fontSize: "0.86rem" }}>
                      Relation & Age
                    </label>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <select
                        id="member-relation"
                        className="clay-select"
                        value={relation}
                        onChange={(e) => setRelation(e.target.value)}
                      >
                        <option value="Mother">Mother</option>
                        <option value="Father">Father</option>
                        <option value="Grandmother">Grandmother</option>
                        <option value="Grandfather">Grandfather</option>
                        <option value="Relative">Other Relative</option>
                      </select>
                      <input
                        aria-label="Member age"
                        className="clay-input"
                        type="number"
                        min={18}
                        max={105}
                        style={{ maxWidth: "96px" }}
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <div className="stack-xs">
                    <label htmlFor="member-lang" style={{ fontWeight: 600, fontSize: "0.86rem" }}>
                      Spoken Language
                    </label>
                    <select
                      id="member-lang"
                      className="clay-select"
                      value={prefLang}
                      onChange={(e) => setPrefLang(e.target.value)}
                    >
                      <option value="hi">Hindi (हिन्दी)</option>
                      <option value="hinglish">Hinglish (Hindi + English)</option>
                      <option value="en">English (India)</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button
                    type="button"
                    className="clay-btn clay-btn-soft clay-btn-sm"
                    onClick={() => setShowAddForm(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="clay-btn clay-btn-primary clay-btn-sm" disabled={busy}>
                    Save & Create Consent Link
                  </button>
                </div>
              </form>
            )}

            {/* Protected Family Members List */}
            {members.length === 0 ? (
              <p className="subtle-text" style={{ padding: "12px 0" }}>
                No family members added yet. Use <strong>Add by Voice</strong> or <strong>Add Member</strong> above.
              </p>
            ) : (
              <ul className="roster-list">
                {members.map((m) => {
                  const consented = m.consent_status === "granted";
                  const nextDate = new Date(m.next_drill_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  });

                  return (
                    <li key={m.id} className="roster-row">
                      <div className="stack-xs">
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 700, fontSize: "1.06rem", color: "#261E19" }}>{m.name}</span>
                          <span className={`clay-badge ${consented ? "badge-sage" : "badge-ochre"}`}>
                            {consented ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                            {consented ? "Verified" : "Pending Consent"}
                          </span>
                        </div>
                        <div className="subtle-text" style={{ fontSize: "0.86rem" }}>
                          {m.relation}, {m.age} yrs · <span className="mono-tech">{m.phone}</span> ·{" "}
                          {LANG_NAMES[m.preferred_language] || m.preferred_language}
                        </div>
                      </div>

                      <div className="stack-xs">
                        <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>
                          {m.last_outcome === "not_tested"
                            ? "Not yet drilled"
                            : m.last_outcome === "passed"
                            ? `Last drill: Passed (${m.immunity_score}%)`
                            : m.last_outcome === "failed"
                            ? `Last drill: Needs refresher (${m.immunity_score}%)`
                            : `Last drill: ${m.last_outcome} (${m.immunity_score}%)`}
                        </div>
                        <div className="subtle-text" style={{ fontSize: "0.82rem" }}>
                          Level {m.difficulty_level}/4 · Next: {nextDate}
                        </div>
                      </div>

                      <div className="row-wrap">
                        {!consented ? (
                          <>
                            <a
                              href={`/consent/${m.consent_token}`}
                              target="_blank"
                              rel="noreferrer"
                              className="clay-btn clay-btn-primary clay-btn-sm"
                            >
                              <ExternalLink size={14} /> Open Consent
                            </a>
                            <button
                              type="button"
                              className="clay-btn clay-btn-soft clay-btn-sm"
                              onClick={() => copyConsentInvite(m)}
                            >
                              {copiedId === m.id ? <Check size={14} /> : <Copy size={14} />}
                              {copiedId === m.id ? "Copied" : "Copy Invite"}
                            </button>
                            <button
                              type="button"
                              className="clay-btn clay-btn-sage clay-btn-sm"
                              disabled={busy}
                              onClick={() => void handleInPersonVoiceConsent(m)}
                            >
                              <Mic size={14} /> Voice Consent
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="clay-btn clay-btn-terracotta clay-btn-sm"
                              disabled={busy}
                              onClick={() => void handleLaunchDrill("handset", m)}
                            >
                              <Smartphone size={14} /> Ring Phone
                            </button>
                            <button
                              type="button"
                              className="clay-btn clay-btn-soft clay-btn-sm"
                              disabled={busy}
                              onClick={() => void handleLaunchDrill("browser", m)}
                            >
                              <PhoneCall size={14} /> Screen Drill
                            </button>
                            <button
                              type="button"
                              className="clay-btn clay-btn-soft clay-btn-sm"
                              disabled={busy}
                              onClick={() => void handleLaunchDrill("twilio", m)}
                              title={capabilities.twilio_status_label}
                            >
                              {capabilities.twilio_configured ? "PSTN Call" : "PSTN (Key)"}
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* VIEW 2: REAL CASES & INDIA STATE MAP */}
        {activeTab === "cases" && (
          <div role="tabpanel" aria-label="Real Indian Scam Cases">
            <RealCasesSection language={profile.preferred_language} />
          </div>
        )}

        {/* VIEW 3: LIVE SCAM CHECK */}
        {activeTab === "scam_check" && (
          <div role="tabpanel" aria-label="Live Scam Check">
            <LiveScamChecker
              profileId={profile.id}
              language={profile.preferred_language}
              pastAssessments={assessments}
              onAssessmentSaved={onRefresh}
            />
          </div>
        )}

        {/* VIEW 4: DRILL REPORTS */}
        {activeTab === "reports" && (
          <section className="clay-card stack-md" role="tabpanel" aria-label="Family Drill Reports">
            <div>
              <h2 className="section-title">Family Drill Reports</h2>
              <p className="subtle-text">
                Plain summaries of how each relative handled practice calls so you can guide them calmly.
              </p>
            </div>
            {drills.length === 0 ? (
              <p className="subtle-text">No fire drills completed yet. Start a drill from the Family tab.</p>
            ) : (
              <ul className="roster-list">
                {drills.map((d) => {
                  const pat = patterns.find((p) => p.id === d.pattern_id);
                  return (
                    <li key={d.id} className="task-row" style={{ alignItems: "flex-start" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", flex: 1 }}>
                        <ScamPatternIcon patternId={d.pattern_id} size={38} />
                        <div className="stack-xs">
                          <div style={{ fontWeight: 700 }}>
                            {d.member_name}: {pat?.title || d.pattern_id}
                          </div>
                          <div className="subtle-text" style={{ fontSize: "0.84rem" }}>
                            Room <span className="mono-tech">{d.session_code}</span> · {d.channel} · Level {d.difficulty_level}
                          </div>
                          {d.report_summary && <p style={{ margin: "4px 0 0", fontSize: "0.92rem" }}>{d.report_summary}</p>}
                        </div>
                      </div>
                      <div className="row-wrap">
                        <span
                          className={`clay-badge ${
                            d.outcome === "passed"
                              ? "badge-sage"
                              : d.outcome === "failed"
                              ? "badge-crimson"
                              : "badge-ochre"
                          }`}
                        >
                          {d.outcome === "passed" ? "Passed" : d.outcome === "failed" ? "Needs Refresher" : d.outcome}
                        </span>
                        {d.reveal_text && (
                          <button
                            type="button"
                            className="clay-btn clay-btn-soft clay-btn-sm"
                            onClick={() => {
                              playSoftClick();
                              speakText(d.reveal_text, d.language, "sakhi");
                            }}
                          >
                            <Volume2 size={14} /> Hear Advice
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* VIEW 5: GARUDA CERTIFICATE */}
        {activeTab === "certificate" && (
          <div role="tabpanel" aria-label="Garuda Certificate">
            <GarudaCertificateSection
              profile={profile}
              certificate={certificate}
              members={members}
              onUpdated={onRefresh}
              onJumpToFamily={() => onTabChange("shield")}
            />
          </div>
        )}
      </div>

      {/* RIGHT EDITORIAL CONTEXT RAIL (Grounded #F3ECE0 Surface — Zero Duplicate KPI Cards) */}
      <aside className="rail-container" aria-label="Family protection summary and quick actions">
        {/* 1. Family Protection Status */}
        <div className="rail-section stack-sm">
          <div style={{ fontWeight: 700, fontSize: "1.02rem" }}>Protection Status</div>
          <div>
            <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
              <span className="editorial-serif" style={{ fontSize: "1.95rem", fontWeight: 700, color: "#9E291D", lineHeight: 1.1 }}>
                {stats.consented_count} / {stats.family_count}
              </span>
              <span style={{ fontWeight: 600, fontSize: "0.92rem" }}>Members Consented</span>
            </div>
            <div className="progress-track" aria-label={`Consent ${consentPct}% complete`}>
              <div className="progress-fill" style={{ width: `${consentPct}%` }} />
            </div>
          </div>

          <div className="summary-row" style={{ gap: "16px", padding: "10px 0" }}>
            <div className="summary-item" style={{ minWidth: "100px" }}>
              <span className="summary-item-value" style={{ fontSize: "1.28rem" }}>
                {testedAvgScore !== null ? `${testedAvgScore}%` : "N/A"}
              </span>
              <span className="summary-item-label">Tested Drill Score</span>
            </div>
            <div className="summary-item" style={{ minWidth: "100px" }}>
              <span className="summary-item-value" style={{ fontSize: "1.28rem" }}>{stats.completed_drills}</span>
              <span className="summary-item-label">Drills Run</span>
            </div>
          </div>

          <div className="subtle-text" style={{ fontSize: "0.82rem" }}>
            Voice: {capabilities.twilio_configured ? "Twilio PSTN & Handset" : "Handset QR & Browser"}
          </div>
        </div>

        {/* 2. Actionable Pending Tasks */}
        <div className="rail-section stack-sm">
          <div style={{ fontWeight: 700, fontSize: "0.96rem" }}>Pending Actions</div>

          {pendingConsentMembers.length === 0 &&
          needsFollowupMembers.length === 0 &&
          certificate.level_1_unlocked ? (
            <p className="subtle-text" style={{ fontSize: "0.86rem", color: "#235839" }}>
              All family protection tasks are up to date.
            </p>
          ) : (
            <ul className="task-list">
              {pendingConsentMembers.map((m) => (
                <li key={`rail-c-${m.id}`} className="task-row" style={{ padding: "8px 0" }}>
                  <div style={{ fontSize: "0.86rem" }}>
                    <strong>{m.name}</strong> needs consent before practice calls start.
                  </div>
                  <div className="row-wrap" style={{ marginTop: "4px" }}>
                    <a
                      href={`/consent/${m.consent_token}`}
                      target="_blank"
                      rel="noreferrer"
                      className="clay-btn clay-btn-soft clay-btn-sm"
                    >
                      Send Invite
                    </a>
                    <button
                      type="button"
                      className="clay-btn clay-btn-sage clay-btn-sm"
                      disabled={busy}
                      onClick={() => void handleInPersonVoiceConsent(m)}
                    >
                      Voice Consent
                    </button>
                  </div>
                </li>
              ))}

              {needsFollowupMembers.map((m) => (
                <li key={`rail-f-${m.id}`} className="task-row" style={{ padding: "8px 0" }}>
                  <div style={{ fontSize: "0.86rem", display: "flex", gap: "6px", alignItems: "flex-start" }}>
                    <AlertCircle size={15} color="#9E291D" style={{ marginTop: "2px", flexShrink: 0 }} />
                    <span>
                      <strong>{m.name}</strong> needs a Level 1 refresher drill.
                    </span>
                  </div>
                  <div className="row-wrap" style={{ marginTop: "4px" }}>
                    <button
                      type="button"
                      className="clay-btn clay-btn-terracotta clay-btn-sm"
                      disabled={busy}
                      onClick={() => void handleLaunchDrill("handset", m)}
                    >
                      Ring Phone
                    </button>
                    <button
                      type="button"
                      className="clay-btn clay-btn-soft clay-btn-sm"
                      disabled={busy}
                      onClick={() => void handleLaunchDrill("browser", m)}
                    >
                      Screen Drill
                    </button>
                  </div>
                </li>
              ))}

              {!certificate.level_1_unlocked && (
                <li className="task-row" style={{ padding: "8px 0" }}>
                  <div style={{ fontSize: "0.86rem" }}>
                    Share SurakshaSakhi awareness for Level 1 Garuda Badge.
                  </div>
                  <button
                    type="button"
                    className="clay-btn clay-btn-soft clay-btn-sm"
                    onClick={() => onTabChange("certificate")}
                  >
                    Open Certificate
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>

        {/* 3. Convince Reluctant Elders CTA */}
        <div className="rail-section stack-xs">
          <div style={{ fontWeight: 700, fontSize: "0.94rem" }}>Doubtful Elder at Home?</div>
          <p className="subtle-text" style={{ fontSize: "0.84rem" }}>
            Show them real cases on the India State Map with Hindi voice alerts.
          </p>
          <button
            type="button"
            className="clay-btn clay-btn-soft clay-btn-sm"
            style={{ alignSelf: "flex-start" }}
            onClick={() => {
              playSoftClick();
              onTabChange("cases");
            }}
          >
            <MapPin size={14} /> Open Real Cases Map
          </button>
        </div>

        {/* 4. Catch the Scammer Interactive Play Card (Exact User Pixel Sprite) */}
        <div className="rail-section stack-sm">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="button"
              onClick={catchScammer}
              style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer", flexShrink: 0 }}
              aria-label="Catch the scammer"
              title="Click to catch the scammer!"
            >
              <img
                src={scammerCaught ? "/assets/scammer-shy.gif" : "/assets/scammer.gif"}
                alt={scammerCaught ? "Blushing caught scammer looking away" : "Pixel scammer typing on laptop"}
                style={{ width: "92px", height: "auto", imageRendering: "pixelated", display: "block" }}
              />
            </button>
            <div className="stack-xs">
              <div className="editorial-serif" style={{ fontWeight: 700, fontSize: "1.12rem", lineHeight: 1.2 }}>
                Catch the <span style={{ color: "#9E291D", fontStyle: "italic" }}>Scammer!</span>
              </div>
              <p className="subtle-text" style={{ fontSize: "0.82rem" }}>
                {scammerCaught ? scammerQuote : "Spot fake calls, links, and OTP tricks with a quick drill."}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="clay-btn clay-btn-terracotta"
            style={{ width: "100%" }}
            disabled={busy}
            onClick={() => void handleLaunchDrill("browser")}
          >
            <PhoneCall size={15} /> Play & Learn (Voice Drill)
          </button>
        </div>
      </aside>
    </div>
  );
};
