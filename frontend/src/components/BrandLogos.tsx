import React from "react";

export const SurakshaSakhiLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
    <img
      src="/assets/garuda-logo.png"
      alt="Garuda SurakshaSakhi Emblem"
      width={compact ? 36 : 44}
      height={compact ? 36 : 44}
      style={{
        borderRadius: "10px",
        imageRendering: "pixelated",
        background: "#fffdf9",
        padding: "3px",
        border: "1px solid #e5d8c8",
        objectFit: "contain",
      }}
    />
    <div>
      <div
        className="editorial-serif"
        style={{
          fontSize: compact ? "1.18rem" : "1.42rem",
          fontWeight: 700,
          letterSpacing: "-0.02em",
          color: "#261E19",
          lineHeight: 1.1,
        }}
      >
        Suraksha<span style={{ color: "#9E291D" }}>Sakhi</span>
      </div>
      <div
        className="mono-tech"
        style={{
          fontSize: "0.66rem",
          color: "#67584E",
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          marginTop: "2px",
        }}
      >
        Garuda Family Voice Shield
      </div>
    </div>
  </div>
);

export const PersonaEmblem: React.FC<{ mode: "guardian" | "senior" | "balanced"; size?: number }> = ({
  mode,
  size = 44,
}) => {
  if (mode === "guardian") {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#E6ECF5" />
        <path
          d="M24 10L36 15V24C36 31.2 30.8 36.7 24 38.8C17.2 36.7 12 31.2 12 24V15L24 10Z"
          fill="#2B4162"
        />
        <circle cx="24" cy="22" r="3.2" fill="#F8EFE6" />
        <path d="M18.5 30.5C19.6 27.9 21.6 26.8 24 26.8C26.4 26.8 28.4 27.9 29.5 30.5" stroke="#E47E58" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (mode === "senior") {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="40" height="40" rx="14" fill="#E5F1EA" />
        <circle cx="24" cy="24" r="13" fill="#3B7A57" />
        <path
          d="M24 17V31M19 20.5V27.5M29 20.5V27.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="14" fill="#F9EBE4" />
      <circle cx="24" cy="24" r="12.5" fill="#CC5F37" />
      <path d="M18 24.5L22.2 28.5L30.5 19.5" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const ScamPatternIcon: React.FC<{ patternId: string; size?: number }> = ({
  patternId,
  size = 42,
}) => {
  const palette: Record<string, { bg: string; fg: string }> = {
    OTP_KYC_BLOCK: { bg: "#F9EBE4", fg: "#CC5F37" },
    UPI_COLLECT_TRAP: { bg: "#E6ECF5", fg: "#2B4162" },
    FAKE_COURIER_CUSTOMS: { bg: "#FBF0DA", fg: "#9F671A" },
    DIGITAL_ARREST: { bg: "#FAE8E8", fg: "#A63434" },
  };
  const colors = palette[patternId] || palette.OTP_KYC_BLOCK;

  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="40" height="40" rx="14" fill={colors.bg} />
      {patternId === "OTP_KYC_BLOCK" && (
        <>
          <rect x="12" y="19" width="20" height="14" rx="4" stroke={colors.fg} strokeWidth="2.4" />
          <path d="M16 19V15.5C16 12.2 18.7 10 22 10C25.3 10 28 12.2 28 15.5V19" stroke={colors.fg} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="22" cy="26" r="2.2" fill={colors.fg} />
        </>
      )}
      {patternId === "UPI_COLLECT_TRAP" && (
        <>
          <rect x="11" y="13" width="22" height="18" rx="4" stroke={colors.fg} strokeWidth="2.4" />
          <path d="M17 22H27M23.5 18.5L27 22L23.5 25.5" stroke={colors.fg} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {patternId === "FAKE_COURIER_CUSTOMS" && (
        <>
          <path d="M12 16L22 11L32 16V28L22 33L12 28V16Z" stroke={colors.fg} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M12 16L22 21L32 16M22 21V33" stroke={colors.fg} strokeWidth="2.2" />
        </>
      )}
      {patternId === "DIGITAL_ARREST" && (
        <>
          <circle cx="22" cy="22" r="11" stroke={colors.fg} strokeWidth="2.4" />
          <path d="M22 16V23M22 27.5H22.01" stroke={colors.fg} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

export const Helpline1930Badge: React.FC<{ large?: boolean }> = ({ large = false }) => (
  <div
    className="clay-card-sm clay-tint-crimson"
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "16px",
      flexWrap: "wrap",
      padding: large ? "22px 26px" : "16px 20px",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="40" height="40" rx="10" fill="#9E291D" />
        <path
          d="M15.5 14C16.2 13.3 17.3 13.4 17.9 14.2L19.8 16.9C20.3 17.6 20.1 18.6 19.4 19.2L18.2 20.2C19.1 22.2 20.8 23.9 22.8 24.8L23.8 23.6C24.4 22.9 25.4 22.7 26.1 23.2L28.8 25.1C29.6 25.7 29.7 26.8 29 27.5L27.4 29.1C26.3 30.2 24.6 30.6 23.1 29.9C18.5 27.9 15.1 24.5 13.1 19.9C12.4 18.4 12.8 16.7 13.9 15.6L15.5 14Z"
          fill="#FFFFFF"
        />
      </svg>
      <div>
        <div className="mono-tech" style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9E291D" }}>
          National Cybercrime Helpline · India
        </div>
        <div style={{ fontWeight: 700, fontSize: large ? "1.2rem" : "1.02rem", color: "#261E19" }}>
          Real Scam Emergency? Call <span className="mono-tech" style={{ color: "#9E291D" }}>1930</span> Immediately
        </div>
        <div style={{ fontSize: "0.86rem", color: "#67584E" }}>
          Or report at cybercrime.gov.in · Call bank using the number printed on your card back.
        </div>
      </div>
    </div>
    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
      <a href="tel:1930" className="clay-btn clay-btn-crimson">
        Call 1930
      </a>
      <a
        href="https://cybercrime.gov.in"
        target="_blank"
        rel="noreferrer"
        className="clay-btn clay-btn-soft"
      >
        cybercrime.gov.in
      </a>
    </div>
  </div>
);
