import React, { useState } from "react";
import { LogIn, UserPlus, Volume2, ShieldCheck, Mic, Award, ArrowRight } from "lucide-react";
import { api, setStoredToken } from "../api";
import type { AuthUser, Profile } from "../types";
import { playSoftClick, speakText } from "../utils/voice";

interface Props {
  onAuthenticated: (payload: {
    user: AuthUser;
    profiles: Profile[];
    selectedProfileId?: string;
    isNewSignup?: boolean;
  }) => void;
}

export const AuthHomePage: React.FC<Props> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mascotSpeech, setMascotSpeech] = useState(
    "Namaste! Main Garuda hoon, aapke maa-baap aur dada-dadi ka digital saathi. Chaliye unhe ek call se safe banate hain."
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setBusy(true);
    setError("");
    try {
      if (mode === "signup") {
        const res = await api.signup({ name, identifier, password });
        setStoredToken(res.token);
        onAuthenticated({
          user: res.user,
          profiles: res.profiles,
          isNewSignup: true,
        });
      } else {
        const res = await api.login({ identifier, password });
        setStoredToken(res.token);
        onAuthenticated({
          user: res.user,
          profiles: res.profiles,
          selectedProfileId: res.profiles[0]?.id,
          isNewSignup: res.profiles.length === 0,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (profileId: string) => {
    playSoftClick();
    setBusy(true);
    setError("");
    try {
      const res = await api.demoLogin(profileId);
      setStoredToken(res.token);
      onAuthenticated({
        user: res.user,
        profiles: res.profiles,
        selectedProfileId: res.selected_profile_id,
        isNewSignup: false,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack-lg">
      {/* Main Hero Grid: Emotional Story + Duolingo-Style Garuda + Auth Card */}
      <div className="grid-2" style={{ alignItems: "stretch" }}>
        {/* Left: Emotional Family Mission + Garuda Mascot */}
        <div className="clay-card stack-md" style={{ justifyContent: "space-between" }}>
          <div className="stack-md">
            <h1 style={{ margin: 0, fontSize: "clamp(1.75rem, 2.8vw, 2.25rem)", lineHeight: 1.24 }}>
              They taught you how to walk safely. Now stand beside them when an unknown phone rings.
            </h1>

            <p className="subtle-text" style={{ fontSize: "1rem", lineHeight: 1.6 }}>
              Scammers don’t attack technology; they attack love, urgency, and fear when elders are alone at home.
              SurakshaSakhi trains your parents with gentle, consented voice fire-drills before a real fraudster calls.
            </p>

            {/* Duolingo-Style Garuda Character Stage */}
            <div
              className="clay-card-sm clay-tint-indigo"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "18px",
                flexWrap: "wrap",
                padding: "18px 20px",
              }}
            >
              <div className="garuda-stage">
                <img
                  src="/assets/garuda-fly.gif"
                  alt="Garuda SurakshaSakhi mascot"
                  className="garuda-hero-sprite"
                  onClick={() => {
                    playSoftClick();
                    const line = "Hamesha yaad rakhein: asli bank kabhi phone par OTP ya UPI PIN nahi maangta!";
                    setMascotSpeech(line);
                    speakText(line, "hinglish", "sakhi");
                  }}
                  style={{ cursor: "pointer", width: "142px" }}
                />
              </div>

              <div style={{ flex: 1, minWidth: "210px" }} className="stack-sm">
                <div className="mascot-speech">
                  <div style={{ fontSize: "0.75rem", color: "#bd392b", fontWeight: 700, marginBottom: "4px" }}>
                    Garuda Saathi
                  </div>
                  <div style={{ fontWeight: 500, fontSize: "0.96rem", color: "#292421" }}>
                    “{mascotSpeech}”
                  </div>
                </div>
                <div className="row-wrap">
                  <button
                    type="button"
                    className="clay-btn clay-btn-soft"
                    onClick={() => {
                      playSoftClick();
                      speakText(mascotSpeech, "hinglish", "sakhi");
                    }}
                  >
                    <Volume2 size={16} /> Hear Garuda
                  </button>
                  <span style={{ fontSize: "0.82rem", color: "#6a5f5a" }}>
                    Tap Garuda anytime
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ gap: "14px" }}>
            <div className="clay-inset" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <Mic size={19} color="#bd392b" />
              <div style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                Voice-first setup in Hindi & English
              </div>
            </div>
            <div className="clay-inset" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <Award size={19} color="#2e6b4b" />
              <div style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                3-Level Garuda Family Certificate
              </div>
            </div>
          </div>
        </div>

        {/* Right: Real New User Sign Up / Login Clay Card */}
        <div className="clay-card stack-md">
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              className={`clay-btn ${mode === "signup" ? "clay-btn-terracotta" : "clay-btn-soft"}`}
              style={{ flex: 1 }}
              onClick={() => {
                playSoftClick();
                setMode("signup");
                setError("");
              }}
            >
              <UserPlus size={17} /> New User
            </button>
            <button
              type="button"
              className={`clay-btn ${mode === "login" ? "clay-btn-primary" : "clay-btn-soft"}`}
              style={{ flex: 1 }}
              onClick={() => {
                playSoftClick();
                setMode("login");
                setError("");
              }}
            >
              <LogIn size={17} /> Login
            </button>
          </div>

          <div>
            <h2 className="section-title">
              {mode === "signup" ? "Create Your Family Shield" : "Welcome Back"}
            </h2>
            <p className="subtle-text">
              {mode === "signup"
                ? "Sign up in seconds, then answer 5 gentle voice questions so Garuda adapts to your family."
                : "Sign in with your email or 10-digit mobile number."}
            </p>
          </div>

          {error && <div className="clay-card-sm clay-tint-crimson" style={{ fontWeight: 600 }}>{error}</div>}

          <form onSubmit={handleSubmit} className="stack-sm">
            {mode === "signup" && (
              <div className="stack-xs">
                <label style={{ fontWeight: 600, fontSize: "0.88rem" }}>Your Full Name</label>
                <input
                  className="clay-input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rohan Sharma"
                />
              </div>
            )}

            <div className="stack-xs">
              <label style={{ fontWeight: 600, fontSize: "0.88rem" }}>Email or 10-Digit Mobile Number</label>
              <input
                className="clay-input"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. rohan@example.com or 9876543210"
              />
            </div>

            <div className="stack-xs">
              <label style={{ fontWeight: 600, fontSize: "0.88rem" }}>Password</label>
              <input
                className="clay-input"
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
              />
            </div>

            <button
              type="submit"
              className="clay-btn clay-btn-primary clay-btn-lg"
              style={{ width: "100%", marginTop: "6px" }}
              disabled={busy}
            >
              {mode === "signup" ? "Create Account & Begin by Voice" : "Sign In"}
              <ArrowRight size={18} />
            </button>
          </form>

          <div className="clay-inset stack-xs">
            <div style={{ fontSize: "0.82rem", color: "#5c534e", fontWeight: 600 }}>
              Quick Demo Access (1-click preview):
            </div>
            <div className="row-wrap">
              <button
                type="button"
                className="clay-btn clay-btn-soft"
                disabled={busy}
                onClick={() => void handleDemoLogin("prof_guardian_demo")}
              >
                <ShieldCheck size={16} color="#2c3a47" /> Aarav Verma (Guardian)
              </button>
              <button
                type="button"
                className="clay-btn clay-btn-soft"
                disabled={busy}
                onClick={() => void handleDemoLogin("prof_senior_demo")}
              >
                <ShieldCheck size={16} color="#2e6b4b" /> Kamla Devi (Senior Mode)
              </button>
            </div>
            <div style={{ fontSize: "0.78rem", color: "#7c716b" }}>
              Demo credentials: <span className="mono-tech">aarav@surakshasakhi.in</span> /{" "}
              <span className="mono-tech">sakhi123</span>
            </div>
          </div>
        </div>
      </div>

      {/* Emotional Story Strip */}
      <div className="grid-3">
        <div className="clay-card-sm stack-sm">
          <img
            src="/assets/hero-shield.png"
            alt="SurakshaSakhi protecting phone from lurking scammer"
            style={{ width: "100%", height: "152px", objectFit: "cover", borderRadius: "14px" }}
          />
          <div className="editorial-serif" style={{ fontWeight: 700, fontSize: "1.12rem" }}>
            Fear shuts down calm thinking
          </div>
          <p className="subtle-text" style={{ fontSize: "0.88rem" }}>
            When someone yells “account blocked” or “digital arrest”, warnings read months ago disappear in seconds.
          </p>
        </div>

        <div className="clay-card-sm stack-sm">
          <img
            src="/assets/scam-sms-alert.png"
            alt="Fake bank block SMS alert example"
            style={{ width: "100%", height: "152px", objectFit: "cover", borderRadius: "14px" }}
          />
          <div className="editorial-serif" style={{ fontWeight: 700, fontSize: "1.12rem" }}>
            Confidence comes from practice
          </div>
          <p className="subtle-text" style={{ fontSize: "0.88rem" }}>
            Gentle consented fire drills in their mother tongue build the muscle memory to hang up safely.
          </p>
        </div>

        <div className="clay-card-sm stack-sm">
          <img
            src="/assets/unknown-number.jpg"
            alt="Confused user receiving unknown caller threat"
            style={{ width: "100%", height: "152px", objectFit: "cover", borderRadius: "14px" }}
          />
          <div className="editorial-serif" style={{ fontWeight: 700, fontSize: "1.12rem" }}>
            A shield for the whole home
          </div>
          <p className="subtle-text" style={{ fontSize: "0.88rem" }}>
            Warn friends, protect every elder’s phone with Garuda Saathi, and earn your Family Shield Certificate.
          </p>
        </div>
      </div>
    </div>
  );
};
