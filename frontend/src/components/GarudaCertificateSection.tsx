import React, { useState } from "react";
import { Award, Share2, CheckCircle2, Lock, Download, Printer, PhoneCall, Users } from "lucide-react";
import { api } from "../api";
import type { FamilyMember, GarudaCertificate, Profile } from "../types";
import { speakText, playSoftClick } from "../utils/voice";

interface Props {
  profile: Profile;
  certificate: GarudaCertificate;
  members: FamilyMember[];
  onUpdated: () => void;
  onJumpToFamily?: () => void;
}

export const GarudaCertificateSection: React.FC<Props> = ({
  profile,
  certificate,
  members,
  onUpdated,
  onJumpToFamily,
}) => {
  const [busy, setBusy] = useState(false);
  const [shareNote, setShareNote] = useState("");
  const isEn = profile.preferred_language === "en";

  const { progress } = certificate;

  const handleShareAwareness = async () => {
    playSoftClick();
    setBusy(true);
    const shareText =
      `Savdhaan! Fake bank KYC, UPI cashback aur Digital Arrest scam se parivaar ko bachane ke liye SurakshaSakhi try karein: mahine mein ek safe voice fire drill call jo parents ko scam pehchanna sikhata hai. Emergency helpline: 1930 | ${window.location.origin}`;

    try {
      if (navigator.share) {
        await navigator
          .share({
            title: "SurakshaSakhi | Family Voice Scam Shield",
            text: shareText,
            url: window.location.origin,
          })
          .catch(() => {});
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText).catch(() => {});
      }

      await api.shareAwareness(profile.id);
      setShareNote(
        isEn
          ? "Awareness message shared & copied! Level 1 Garuda Sachet Badge unlocked."
          : "Suraksha sandesh share & copy ho gaya! Level 1 Garuda Sachet Certificate unlock ho gaya."
      );
      speakText(
        isEn
          ? "Congratulations! Level 1 Garuda Awareness Badge unlocked."
          : "Badhai ho! Aapko Level 1 Garuda Sachet Certificate mil gaya hai.",
        profile.preferred_language,
        "sakhi"
      );
      onUpdated();
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadCertificate = () => {
    if (certificate.current_level === 0) return;
    playSoftClick();

    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#fffefa";
    ctx.fillRect(0, 0, 1200, 800);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#2c3a47";
    ctx.lineWidth = 8;
    ctx.fillRect(42, 42, 1116, 716);
    ctx.strokeRect(42, 42, 1116, 716);

    ctx.strokeStyle = "#bd392b";
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 62, 1076, 676);

    ctx.fillStyle = "#bd392b";
    ctx.font = "bold 24px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("SURAKSHASAKHI · GARUDA FAMILY SHIELD CERTIFICATE", 600, 130);

    ctx.fillStyle = "#24211f";
    ctx.font = "bold 42px Georgia, serif";
    ctx.fillText(certificate.rank_title, 600, 200);

    ctx.fillStyle = "#5a514b";
    ctx.font = "22px sans-serif";
    ctx.fillText("PROUDLY AWARDED TO", 600, 265);

    ctx.fillStyle = "#24211f";
    ctx.font = "bold 54px Georgia, serif";
    ctx.fillText(profile.name, 600, 335);

    ctx.fillStyle = "#2d6247";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(
      `Consented Family Phones: ${progress.consented_phones}/${Math.max(1, progress.total_members)} Active · Drills Completed: ${progress.completed_drills}`,
      600,
      400
    );

    ctx.fillStyle = "#5a514b";
    ctx.font = "20px sans-serif";
    ctx.fillText(
      "Recognized for building digital fraud immunity via Voice-First Fire Drills & 1930 Awareness.",
      600,
      455
    );

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      ctx.drawImage(img, 515, 485, 170, 140);
      ctx.fillStyle = "#2c3a47";
      ctx.font = "bold 18px monospace";
      ctx.fillText(
        `CERT ID: ${certificate.cert_code || "GARUDA-SS"}  ·  LEVEL ${certificate.current_level}/3`,
        600,
        675
      );
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `Garuda_Certificate_${profile.name.replace(/\s+/g, "_")}.png`;
      a.click();
    };
    img.src = "/assets/garuda-mascot.png";
  };

  return (
    <section className="clay-card stack-lg" aria-labelledby="garuda-cert-heading">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flex: 1, minWidth: "260px" }}>
          <img
            src="/assets/garuda-mascot.png"
            alt="Garuda Shield Mascot"
            style={{ width: "76px", height: "auto", imageRendering: "pixelated" }}
          />
          <div className="stack-xs">
            <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#bd392b" }}>
              Garuda Certificate · Level {certificate.current_level} of 3
            </div>
            <h2 id="garuda-cert-heading" style={{ margin: 0, fontSize: "1.38rem" }}>
              {certificate.rank_title}
            </h2>
            <p className="subtle-text">
              {isEn
                ? "Complete all 3 milestones to protect every phone in your family with Garuda Saathi."
                : "Teeno levels poore karein: pehle sabko sachet karein, phir sabke numbers jodein, aur final Garuda Rakshak Certificate paayein."}
            </p>
          </div>
        </div>

        {certificate.current_level > 0 && (
          <div className="row-wrap">
            <button type="button" className="clay-btn clay-btn-primary clay-btn-sm" onClick={handleDownloadCertificate}>
              <Download size={15} /> Download PNG
            </button>
            <button type="button" className="clay-btn clay-btn-soft clay-btn-sm no-print" onClick={() => window.print()}>
              <Printer size={15} /> Print / PDF
            </button>
          </div>
        )}
      </div>

      {shareNote && (
        <div className="clay-card-sm clay-tint-sage" role="status" style={{ fontWeight: 600 }}>
          {shareNote}
        </div>
      )}

      {/* Divider-Separated 3-Level Milestone List */}
      <ul className="roster-list" style={{ borderTop: "1px solid var(--border-subtle)" }}>
        {/* LEVEL 1 */}
        <li className="task-row">
          <div className="stack-xs" style={{ flex: 1, minWidth: "240px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <span style={{ fontWeight: 700 }}>Level 1: Sabko Sachet Karein (Share Awareness)</span>
              <span className={`clay-badge ${certificate.level_1_unlocked ? "badge-sage" : "badge-ochre"}`}>
                {certificate.level_1_unlocked ? <CheckCircle2 size={13} /> : <Lock size={13} />}
                {certificate.level_1_unlocked ? "Unlocked" : "Pending"}
              </span>
            </div>
            <p className="subtle-text" style={{ fontSize: "0.88rem" }}>
              Share about SurakshaSakhi with friends and relatives to warn them against OTP and Digital Arrest scams.
            </p>
          </div>
          <button
            type="button"
            className={`clay-btn clay-btn-sm ${certificate.level_1_unlocked ? "clay-btn-soft" : "clay-btn-terracotta"}`}
            disabled={busy}
            onClick={() => void handleShareAwareness()}
          >
            <Share2 size={15} />
            {certificate.level_1_unlocked ? "Share Again" : "Share About SurakshaSakhi"}
          </button>
        </li>

        {/* LEVEL 2 */}
        <li className="task-row">
          <div className="stack-xs" style={{ flex: 1, minWidth: "240px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <span style={{ fontWeight: 700 }}>Level 2: Sabke Phone Numbers Jodein</span>
              <span className={`clay-badge ${certificate.level_2_unlocked ? "badge-sage" : "badge-indigo"}`}>
                {certificate.level_2_unlocked
                  ? "Unlocked"
                  : `${progress.phones_added} of ${progress.target_phones} phones added`}
              </span>
            </div>
            <p className="subtle-text" style={{ fontSize: "0.88rem" }}>
              Add your parents’ and grandparents’ phone numbers to the Family Roster.
            </p>
          </div>
          {onJumpToFamily && !certificate.level_2_unlocked && (
            <button type="button" className="clay-btn clay-btn-primary clay-btn-sm" onClick={onJumpToFamily}>
              <Users size={15} /> Add Numbers
            </button>
          )}
        </li>

        {/* LEVEL 3 */}
        <li className="task-row">
          <div className="stack-xs" style={{ flex: 1, minWidth: "240px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <span style={{ fontWeight: 700 }}>Level 3: Drill Call + Har Phone Par Garuda Saathi</span>
              <span className={`clay-badge ${certificate.level_3_unlocked ? "badge-sage" : "badge-ochre"}`}>
                {certificate.level_3_unlocked ? <Award size={13} /> : <Lock size={13} />}
                {certificate.level_3_unlocked ? "Certified" : "In Progress"}
              </span>
            </div>
            <div className="subtle-text" style={{ fontSize: "0.88rem" }}>
              {progress.completed_drills >= 1 ? "✓" : "○"} Practice drill call completed ({progress.completed_drills}) ·{" "}
              {progress.all_phones_have_sakhi ? "✓" : "○"} Garuda Saathi consent active on all phones (
              {progress.consented_phones}/{Math.max(1, progress.total_members)})
            </div>
            {members.length > 0 && !progress.all_phones_have_sakhi && (
              <div style={{ fontSize: "0.82rem", color: "#915c1b" }}>
                Waiting for consent from:{" "}
                {members
                  .filter((m) => m.consent_status !== "granted")
                  .map((m) => m.name)
                  .join(", ")}
              </div>
            )}
          </div>
        </li>
      </ul>

      {certificate.current_level > 0 && (
        <div
          className="clay-inset"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <img
              src="/assets/garuda-logo.png"
              alt="Garuda Seal"
              width={42}
              height={42}
              style={{ imageRendering: "pixelated", borderRadius: "8px" }}
            />
            <div>
              <div className="mono-tech" style={{ fontSize: "0.74rem", color: "#bd392b", fontWeight: 600 }}>
                CERTIFICATE ID: {certificate.cert_code}
              </div>
              <div style={{ fontWeight: 700, fontSize: "1rem" }}>
                {profile.name}: {certificate.rank_title}
              </div>
            </div>
          </div>
          <span className="subtle-text" style={{ fontSize: "0.84rem" }}>
            <PhoneCall size={14} style={{ verticalAlign: "middle", marginRight: "4px" }} />
            {progress.completed_drills} drills · {progress.consented_phones} active phones
          </span>
        </div>
      )}
    </section>
  );
};
