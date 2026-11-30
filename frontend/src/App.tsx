import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  RefreshCw,
  LogOut,
  ChevronDown,
  Check,
  User,
  Shield,
  MapPin,
  Radio,
  Award,
} from "lucide-react";
import { api, getStoredToken, setStoredToken } from "./api";
import type { AuthUser, DashboardData, DrillSession, HealthPayload, Profile, ScamPattern } from "./types";
import { SurakshaSakhiLogo } from "./components/BrandLogos";
import { EmotionalBanner } from "./components/EmotionalBanner";
import { AuthHomePage } from "./components/AuthHomePage";
import { VoiceOnboarding } from "./components/VoiceOnboarding";
import { GuardianDashboard, type GuardianTab } from "./components/GuardianDashboard";
import { SeniorDashboard } from "./components/SeniorDashboard";
import { BalancedDashboard } from "./components/BalancedDashboard";
import { DrillCallModal } from "./components/DrillCallModal";
import { ConsentPage } from "./components/ConsentPage";
import { HandsetPage } from "./components/HandsetPage";
import Scammer from "./components/Scammer";
import { playSoftClick } from "./utils/voice";

export const App: React.FC = () => {
  const path = window.location.pathname;
  if (path.startsWith("/consent/")) {
    const token = path.replace("/consent/", "").split("/")[0];
    return <ConsentPage token={token} />;
  }
  if (path.startsWith("/handset/")) {
    const code = path.replace("/handset/", "").split("/")[0];
    return <HandsetPage sessionCode={code} />;
  }

  return <MainApp />;
};

const MainApp: React.FC = () => {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>("");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [guardianTab, setGuardianTab] = useState<GuardianTab>("shield");
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);
  const [activeDrillModal, setActiveDrillModal] = useState<{
    drill: DrillSession;
    pattern: ScamPattern;
    twilioMsg?: string;
  } | null>(null);
  const [bootError, setBootError] = useState("");

  const menuRef = useRef<HTMLDivElement | null>(null);

  const loadDashboardForProfile = async (profileId: string) => {
    if (!profileId) {
      setDashboard(null);
      return;
    }
    setActiveProfileId(profileId);
    const dash = await api.getDashboard(profileId);
    setDashboard(dash);
  };

  const initializeSession = async () => {
    try {
      const h = await api.getHealth();
      setHealth(h);
      const token = getStoredToken();
      if (token) {
        try {
          const meRes = await api.me();
          setAuthUser(meRes.user);
          setProfiles(meRes.profiles);
          const defaultProf = meRes.user.active_profile_id || meRes.profiles[0]?.id || "";
          if (defaultProf) {
            await loadDashboardForProfile(defaultProf);
            setShowOnboarding(false);
          } else {
            setShowOnboarding(true);
          }
        } catch {
          setStoredToken("");
          setAuthUser(null);
        }
      }
    } catch (err) {
      setBootError(err instanceof Error ? err.message : "Could not connect to backend API.");
    } finally {
      setAuthChecked(true);
    }
  };

  useEffect(() => {
    void initializeSession();
  }, []);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onOutside = (ev: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(ev.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onEscape = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setProfileMenuOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEscape);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEscape);
    };
  }, [profileMenuOpen]);

  const refreshDashboard = () => {
    if (activeProfileId) {
      void api.getDashboard(activeProfileId).then(setDashboard);
    }
  };

  const handleSelectProfile = async (id: string) => {
    setProfileMenuOpen(false);
    setShowOnboarding(false);
    setGuardianTab("shield");
    await loadDashboardForProfile(id);
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await api.logout().catch(() => {});
    setStoredToken("");
    setAuthUser(null);
    setProfiles([]);
    setActiveProfileId("");
    setDashboard(null);
    setShowOnboarding(false);
  };

  const inGuardianWorkspace =
    Boolean(authUser) && !showOnboarding && dashboard?.profile.interface_mode === "guardian";

  const modeClass =
    authUser && !showOnboarding && dashboard?.profile.interface_mode === "senior"
      ? "mode-senior"
      : "";

  const selectTab = (t: GuardianTab) => {
    playSoftClick();
    setGuardianTab(t);
  };

  return (
    <div className={`app-shell ${modeClass}`}>
      <div className="app-container">
        {/* Unified Workspace Header */}
        <header className="top-nav no-print">
          <SurakshaSakhiLogo />

          {inGuardianWorkspace && dashboard && (
            <nav className="header-tabs" role="tablist" aria-label="Workspace navigation">
              <button
                type="button"
                role="tab"
                aria-selected={guardianTab === "shield"}
                className={`header-tab-btn ${guardianTab === "shield" ? "active" : ""}`}
                onClick={() => selectTab("shield")}
              >
                <Shield size={15} /> Family ({dashboard.members.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={guardianTab === "cases"}
                className={`header-tab-btn ${guardianTab === "cases" ? "active" : ""}`}
                onClick={() => selectTab("cases")}
              >
                <MapPin size={15} /> Real Cases
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={guardianTab === "scam_check"}
                className={`header-tab-btn ${guardianTab === "scam_check" ? "active" : ""}`}
                onClick={() => selectTab("scam_check")}
              >
                <Mic size={15} /> Scam Check
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={guardianTab === "reports"}
                className={`header-tab-btn ${guardianTab === "reports" ? "active" : ""}`}
                onClick={() => selectTab("reports")}
              >
                <Radio size={15} /> Reports ({dashboard.drills.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={guardianTab === "certificate"}
                className={`header-tab-btn ${guardianTab === "certificate" ? "active" : ""}`}
                onClick={() => selectTab("certificate")}
              >
                <Award size={15} /> Certificate ({dashboard.certificate.current_level}/3)
              </button>
            </nav>
          )}

          {authUser ? (
            <div className="row-wrap">
              <button
                type="button"
                className="clay-btn clay-btn-soft clay-btn-sm"
                onClick={() => {
                  playSoftClick();
                  setShowOnboarding((prev) => !prev);
                }}
              >
                <Mic size={15} />
                {showOnboarding && dashboard ? "Dashboard" : "Voice Setup"}
              </button>

              <div className="profile-menu-wrap" ref={menuRef}>
                <button
                  type="button"
                  className="clay-btn clay-btn-soft clay-btn-sm"
                  aria-haspopup="menu"
                  aria-expanded={profileMenuOpen}
                  onClick={() => {
                    playSoftClick();
                    setProfileMenuOpen((open) => !open);
                  }}
                >
                  <User size={15} />
                  <span>{dashboard?.profile.name || authUser.name}</span>
                  <ChevronDown size={14} />
                </button>

                {profileMenuOpen && (
                  <div className="profile-popover" role="menu" aria-label="Profile settings">
                    <div className="stack-xs" style={{ padding: "2px 4px" }}>
                      <div style={{ fontWeight: 700, fontSize: "0.94rem" }}>{authUser.name}</div>
                      <div className="subtle-text" style={{ fontSize: "0.80rem" }}>
                        {authUser.email || authUser.phone || authUser.identifier}
                      </div>
                    </div>

                    {profiles.length > 0 && (
                      <>
                        <hr className="divider-line" />
                        <div className="stack-xs">
                          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#786d66", padding: "0 6px" }}>
                            Switch View Mode
                          </div>
                          {profiles.map((p) => {
                            const isActive = p.id === activeProfileId && !showOnboarding;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                role="menuitem"
                                className={`profile-menu-item ${isActive ? "active" : ""}`}
                                onClick={() => void handleSelectProfile(p.id)}
                              >
                                <span>
                                  {p.name}{" "}
                                  <span style={{ color: "#786d66", fontSize: "0.80rem" }}>
                                    ({p.interface_mode === "senior" ? "Senior" : p.interface_mode === "guardian" ? "Guardian" : "Guided"})
                                  </span>
                                </span>
                                {isActive && <Check size={15} color="#235839" />}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}

                    <hr className="divider-line" />

                    <button
                      type="button"
                      role="menuitem"
                      className="profile-menu-item"
                      onClick={() => {
                        playSoftClick();
                        setProfileMenuOpen(false);
                        refreshDashboard();
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                        <RefreshCw size={15} /> Refresh family data
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="profile-menu-item"
                      style={{ color: "#9c2c20" }}
                      onClick={() => {
                        playSoftClick();
                        void handleLogout();
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                        <LogOut size={15} /> Log out
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="row-wrap">
              <span className="subtle-text" style={{ fontSize: "0.88rem", fontWeight: 500 }}>
                National Cybercrime Helpline: <strong style={{ color: "#9E291D" }}>1930</strong>
              </span>
            </div>
          )}
        </header>

        <EmotionalBanner />

        {bootError && (
          <div className="clay-card clay-tint-crimson" style={{ marginBottom: "20px" }} role="alert">
            <strong>Connection notice:</strong> {bootError}
          </div>
        )}

        <main>
          {!authChecked && (
            <div className="clay-card" role="status" aria-live="polite">
              <p className="subtle-text">Loading SurakshaSakhi...</p>
            </div>
          )}

          {authChecked && !authUser && (
            <AuthHomePage
              onAuthenticated={async ({ user, profiles: loadedProfiles, selectedProfileId, isNewSignup }) => {
                setAuthUser(user);
                setProfiles(loadedProfiles);
                if (isNewSignup || loadedProfiles.length === 0) {
                  setDashboard(null);
                  setShowOnboarding(true);
                } else {
                  const chosen = selectedProfileId || loadedProfiles[0].id;
                  setShowOnboarding(false);
                  await loadDashboardForProfile(chosen);
                }
              }}
            />
          )}

          {authUser && showOnboarding && (
            <div className="stack-lg">
              <div style={{ textAlign: "center", maxWidth: "700px", margin: "0 auto" }}>
                <h1 style={{ fontSize: "clamp(1.7rem, 3vw, 2.2rem)", margin: "6px 0 8px" }}>
                  Tailor Your Family Shield by Voice
                </h1>
                <p className="subtle-text" style={{ fontSize: "1rem" }}>
                  Answer in Hindi, English, or Hinglish. SurakshaSakhi adjusts into{" "}
                  <strong>Guardian View</strong> or <strong>Senior Voice Mode</strong> automatically.
                </p>
              </div>

              <VoiceOnboarding
                onCancel={dashboard ? () => setShowOnboarding(false) : undefined}
                onComplete={async (createdProfile) => {
                  setShowOnboarding(false);
                  const list = await api.listProfiles();
                  setProfiles(list.profiles);
                  await loadDashboardForProfile(createdProfile.id);
                }}
              />
            </div>
          )}

          {inGuardianWorkspace && dashboard && health && (
            <GuardianDashboard
              data={dashboard}
              capabilities={health.capabilities}
              patterns={health.scam_patterns}
              activeTab={guardianTab}
              onTabChange={setGuardianTab}
              onRefresh={refreshDashboard}
              onStartDrillModal={(drill, pattern, twilioMsg) =>
                setActiveDrillModal({ drill, pattern, twilioMsg })
              }
            />
          )}

          {authUser && !showOnboarding && dashboard && health && dashboard.profile.interface_mode === "senior" && (
            <SeniorDashboard
              data={dashboard}
              onRefresh={refreshDashboard}
              onStartDrillModal={(drill, pattern) =>
                setActiveDrillModal({ drill, pattern })
              }
            />
          )}

          {authUser && !showOnboarding && dashboard && health && dashboard.profile.interface_mode === "balanced" && (
            <BalancedDashboard
              data={dashboard}
              patterns={health.scam_patterns}
              onRefresh={refreshDashboard}
              onStartDrillModal={(drill, pattern) =>
                setActiveDrillModal({ drill, pattern })
              }
            />
          )}
        </main>

        {activeDrillModal && (
          <DrillCallModal
            initialDrill={activeDrillModal.drill}
            initialPattern={activeDrillModal.pattern}
            twilioMessage={activeDrillModal.twilioMsg}
            onClose={() => {
              setActiveDrillModal(null);
              refreshDashboard();
            }}
            onCompleted={refreshDashboard}
          />
        )}

        <footer className="no-print" style={{ marginTop: "32px", textAlign: "center" }}>
          <p className="subtle-text" style={{ fontSize: "0.80rem" }}>
            SurakshaSakhi · National Cybercrime Helpline 1930 · cybercrime.gov.in
          </p>
        </footer>
      </div>

      {/* Corner Scammer appears outside Guardian (Guardian embeds it cleanly in the right rail) */}
      {!inGuardianWorkspace && <Scammer />}
    </div>
  );
};

export default App;
