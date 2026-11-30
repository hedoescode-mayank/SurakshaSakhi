import React, { useEffect, useMemo, useState } from "react";
import { Volume2, MapPin, ShieldAlert, Search, ExternalLink } from "lucide-react";
import { api } from "../api";
import type { FraudTypeMeta, RealCasesPayload, StateMapEntry } from "../types";
import { playSoftClick, speakText } from "../utils/voice";

interface Props {
  language?: string;
}

export const RealCasesSection: React.FC<Props> = ({ language = "hinglish" }) => {
  const [data, setData] = useState<RealCasesPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [selectedState, setSelectedState] = useState<string>("ALL");
  const [selectedFraudType, setSelectedFraudType] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAllCases, setShowAllCases] = useState<boolean>(false);

  useEffect(() => {
    setLoading(true);
    api
      .getRealCases()
      .then((res) => {
        setData(res);
        setError("");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load real cases"))
      .finally(() => setLoading(false));
  }, []);

  const fraudById = useMemo(() => {
    const map: Record<string, FraudTypeMeta> = {};
    (data?.fraud_types || []).forEach((ft) => {
      map[ft.id] = ft;
    });
    return map;
  }, [data]);

  const activeStateInfo: StateMapEntry | null = useMemo(() => {
    if (!data || selectedState === "ALL") return null;
    return data.states.find((s) => s.code === selectedState) || null;
  }, [data, selectedState]);

  const filteredCases = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.cases.filter((c) => {
      if (selectedState !== "ALL" && c.state !== selectedState) return false;
      if (selectedFraudType !== "ALL" && c.fraud_type !== selectedFraudType) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.amount.toLowerCase().includes(q)
      );
    });
  }, [data, selectedState, selectedFraudType, searchQuery]);

  const visibleCases = showAllCases ? filteredCases : filteredCases.slice(0, 12);

  if (loading) {
    return (
      <section className="clay-card" aria-live="polite">
        <p className="subtle-text">Loading real Indian scam cases and state map...</p>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="clay-card clay-tint-crimson" role="alert">
        <strong>Notice:</strong> {error || "Real cases archive unavailable."}
      </section>
    );
  }

  return (
    <div className="stack-lg">
      {/* 1. National I4C / NCRB Reality Summary */}
      <section className="clay-card stack-md" aria-labelledby="real-cases-heading">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
          <div className="stack-xs" style={{ maxWidth: "740px" }}>
            <h2 id="real-cases-heading" className="section-title" style={{ fontSize: "1.48rem" }}>
              Real Indian Scam Cases & State Map
            </h2>
            <p className="subtle-text">
              If an elder feels “this only happens to careless strangers,” share real reported cases from their own state.
              Tap any state on the map or click <strong>Suniye (Hear in Hindi)</strong> so they can listen directly.
            </p>
          </div>
          <button
            type="button"
            className="clay-btn clay-btn-terracotta clay-btn-sm"
            onClick={() => {
              playSoftClick();
              speakText(
                "Bharat mein 2025 mein 28 lakh se zyada cyber scam complaints darj hui. Aaiye dekhte hain aapke state mein kaun se naye scams chal rahe hain aur unse kaise bachein.",
                language,
                "sakhi"
              );
            }}
          >
            <Volume2 size={15} /> Suniye (Explain to Elders)
          </button>
        </div>

        {/* Official NCRB / I4C Figures (Inline summary row, not 4 boxed cards) */}
        <div className="summary-row">
          {data.national_stats.highlights.map((h) => (
            <div key={h.label} className="summary-item" style={{ flex: 1, minWidth: "170px" }}>
              <span className="summary-item-value">{h.value}</span>
              <span className="summary-item-label">{h.label}</span>
              <span className="subtle-text" style={{ fontSize: "0.78rem" }}>{h.detail}</span>
            </div>
          ))}
        </div>
        <div className="subtle-text" style={{ fontSize: "0.78rem" }}>
          Source: {data.national_stats.source}
        </div>
      </section>

      {/* 2. Color-Coded India State Map + Fraud Type Legend */}
      <section className="clay-card stack-md" aria-label="India State Scam Map">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.22rem" }}>India State-Wise Threat Map</h3>
            <p className="subtle-text">
              Colors show each state’s dominant reported scam typology. Select any state to filter its cases and listen to local warnings.
            </p>
          </div>
          {selectedState !== "ALL" && (
            <button
              type="button"
              className="clay-btn clay-btn-soft clay-btn-sm"
              onClick={() => {
                playSoftClick();
                setSelectedState("ALL");
              }}
            >
              Show All India ({data.cases.length} cases)
            </button>
          )}
        </div>

        {/* Fraud Color Legend (Interactive Filter) */}
        <div className="row-wrap" role="group" aria-label="Filter by fraud color type">
          <button
            type="button"
            className={`clay-btn clay-btn-sm ${selectedFraudType === "ALL" ? "clay-btn-primary" : "clay-btn-soft"}`}
            onClick={() => {
              playSoftClick();
              setSelectedFraudType("ALL");
            }}
          >
            All Fraud Types ({data.cases.length})
          </button>
          {data.fraud_types.map((ft) => {
            const active = selectedFraudType === ft.id;
            return (
              <button
                key={ft.id}
                type="button"
                className="clay-btn clay-btn-sm"
                style={{
                  background: active ? ft.color : ft.bg,
                  color: active ? "#FFFDF9" : ft.color,
                  border: `1px solid ${ft.color}`,
                }}
                onClick={() => {
                  playSoftClick();
                  setSelectedFraudType(active ? "ALL" : ft.id);
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: "9px",
                    height: "9px",
                    borderRadius: "50%",
                    background: active ? "#FFFDF9" : ft.color,
                  }}
                />
                {ft.label}
              </button>
            );
          })}
        </div>

        {/* Split: India Geographic Tile Map (Left) + Selected State Inspector (Right) */}
        <div className="grid-2" style={{ alignItems: "start" }}>
          {/* Geographic India Map Grid */}
          <div className="clay-inset" style={{ overflowX: "auto" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(8, minmax(42px, 1fr))",
                gap: "6px",
                minWidth: "360px",
              }}
              role="grid"
              aria-label="Interactive India state grid map"
            >
              {data.states.map((st) => {
                const ft = fraudById[st.dominant_fraud] || data.fraud_types[0];
                const isSelected = selectedState === st.code;
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setSelectedState(isSelected ? "ALL" : st.code);
                    }}
                    title={`${st.name}: ${st.official_metric}`}
                    style={{
                      gridRow: st.row + 1,
                      gridColumn: st.col + 1,
                      background: isSelected ? ft.color : ft.bg,
                      color: isSelected ? "#FFFDF9" : ft.color,
                      border: `1.5px solid ${ft.color}`,
                      borderRadius: "8px",
                      padding: "7px 4px",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: "0.78rem",
                      lineHeight: 1.1,
                      boxShadow: isSelected ? "0 3px 8px rgba(38,30,25,0.22)" : "none",
                    }}
                  >
                    <span>{st.code}</span>
                    <span style={{ fontSize: "0.66rem", fontWeight: 500, opacity: 0.9 }}>
                      {st.documented_case_count}c
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="subtle-text" style={{ fontSize: "0.76rem", marginTop: "10px" }}>
              Tap any state tile (e.g., MH, DL, KA, TS, UP, PB, TN, GJ) to inspect verified state reports & cases.
            </div>
          </div>

          {/* State Detail & Elder Audio Warning Panel */}
          <div className="clay-card-sm stack-sm">
            {activeStateInfo ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <MapPin size={18} color={fraudById[activeStateInfo.dominant_fraud]?.color || "#9E291D"} />
                    <h4 style={{ margin: 0, fontSize: "1.18rem", fontFamily: "var(--font-serif)" }}>
                      {activeStateInfo.name}
                    </h4>
                  </div>
                  <span
                    className="clay-badge"
                    style={{
                      background: fraudById[activeStateInfo.dominant_fraud]?.bg,
                      color: fraudById[activeStateInfo.dominant_fraud]?.color,
                    }}
                  >
                    {fraudById[activeStateInfo.dominant_fraud]?.label}
                  </span>
                </div>

                <div style={{ fontWeight: 600, fontSize: "0.94rem" }}>{activeStateInfo.official_metric}</div>
                <div className="subtle-text" style={{ fontSize: "0.82rem" }}>
                  Source: {activeStateInfo.source} · {activeStateInfo.documented_case_count} curated major cases below
                </div>

                <div className="clay-inset stack-xs">
                  <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#9E291D" }}>
                    Suniye (Voice Warning for Elders in {activeStateInfo.name}):
                  </div>
                  <div style={{ fontSize: "0.92rem" }}>{activeStateInfo.hindi_note}</div>
                  <div>
                    <button
                      type="button"
                      className="clay-btn clay-btn-terracotta clay-btn-sm"
                      onClick={() => {
                        playSoftClick();
                        speakText(activeStateInfo.hindi_note, "hinglish", "sakhi");
                      }}
                    >
                      <Volume2 size={14} /> Play State Warning
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="stack-sm">
                <h4 style={{ margin: 0, fontSize: "1.14rem", fontFamily: "var(--font-serif)" }}>
                  Select a State on the Map
                </h4>
                <p className="subtle-text">
                  Click any state tile on the left to inspect NCRB 2024 / I4C cybercrime figures, dominant scam color,
                  and a spoken Hindi alert tailored for your parents.
                </p>
                <div className="stack-xs" style={{ fontSize: "0.88rem" }}>
                  <div>• <strong>Telangana:</strong> 27,230 registered cases (NCRB 2024 #1)</div>
                  <div>• <strong>Karnataka:</strong> 21,993 cases (Bengaluru 17,561)</div>
                  <div>• <strong>Uttar Pradesh:</strong> 11,073 cases (Lucknow/Noida/Kanpur)</div>
                  <div>• <strong>Maharashtra:</strong> 9,922 cases (Mumbai & Pune Rs. 100Cr+ seniors)</div>
                  <div>• <strong>Tamil Nadu:</strong> Rs. 1,897 Crore lost in 2025 (I4C)</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Recent 40 Big Documented Scams & News Feed */}
      <section className="clay-card stack-md" aria-label="40 Documented Indian Scam Cases">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.22rem" }}>
              Recent {data.cases.length} Major Documented Indian Scams & News ({filteredCases.length} matching)
            </h3>
            <p className="subtle-text">
              Real reported incidents across India showing how victims were pressured and how to stop each trick.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", minWidth: "220px" }}>
              <Search
                size={15}
                style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#76675c" }}
              />
              <input
                aria-label="Search real scam cases"
                className="clay-input"
                style={{ paddingLeft: "34px" }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city, Oswal, FedEx..."
              />
            </div>
            <select
              aria-label="Filter cases by state"
              className="clay-select"
              style={{ width: "auto", minWidth: "160px" }}
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
            >
              <option value="ALL">All States (22)</option>
              {data.states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredCases.length === 0 ? (
          <p className="subtle-text">No cases matched your filter. Try clearing the search box or switching state.</p>
        ) : (
          <ul className="roster-list" style={{ borderTop: "1px solid var(--border-subtle)" }}>
            {visibleCases.map((c) => {
              const ft = fraudById[c.fraud_type] || data.fraud_types[0];
              return (
                <li key={c.id} className="task-row" style={{ alignItems: "flex-start" }}>
                  <div className="stack-xs" style={{ flex: 1, minWidth: "260px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <span className="mono-tech" style={{ fontSize: "0.74rem", fontWeight: 700, color: "#67584e" }}>
                        #{String(c.id).padStart(2, "0")}
                      </span>
                      <span
                        className="clay-badge"
                        style={{ background: ft.bg, color: ft.color, border: `1px solid ${ft.color}` }}
                      >
                        {ft.label}
                      </span>
                      <span className="mono-tech" style={{ fontSize: "0.78rem", fontWeight: 700, color: "#9E291D" }}>
                        {c.amount}
                      </span>
                      <span className="subtle-text" style={{ fontSize: "0.82rem" }}>
                        {c.city} ({c.state}) · {c.year}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: "1.02rem", color: "#261E19" }}>{c.title}</div>
                    <p style={{ margin: 0, fontSize: "0.90rem", color: "#4a4039" }}>{c.summary}</p>
                    <div style={{ fontSize: "0.86rem", color: "#235839", fontWeight: 600 }}>
                      Bachav / Upaay: {c.prevention}
                    </div>
                    <div className="subtle-text" style={{ fontSize: "0.76rem" }}>
                      Reported source: {c.source}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="clay-btn clay-btn-soft clay-btn-sm"
                    onClick={() => {
                      playSoftClick();
                      speakText(`${c.title}. ${c.summary} Bachne ka upaay: ${c.prevention}`, language, "sakhi");
                    }}
                  >
                    <Volume2 size={14} /> Hear Case
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {filteredCases.length > 12 && (
          <div style={{ display: "flex", justifyContent: "center" }}>
            <button
              type="button"
              className="clay-btn clay-btn-primary"
              onClick={() => {
                playSoftClick();
                setShowAllCases((prev) => !prev);
              }}
            >
              {showAllCases ? "Show Fewer Cases" : `Show All ${filteredCases.length} Cases`}
            </button>
          </div>
        )}
      </section>

      {/* 4. Unse Bachne Ke 5 Golden Upaay + Official Portals */}
      <section className="clay-card stack-md" aria-label="Prevention Rules">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <ShieldAlert size={21} color="#9E291D" />
          <h3 style={{ margin: 0, fontSize: "1.22rem" }}>Inse Bachne Ke 5 Pakke Upaay (Golden Family Rules)</h3>
        </div>

        <ul className="roster-list" style={{ borderTop: "1px solid var(--border-subtle)" }}>
          {data.prevention_guide.map((rule, idx) => (
            <li key={idx} className="task-row" style={{ alignItems: "flex-start" }}>
              <div className="stack-xs" style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: "0.98rem", color: "#261E19" }}>
                  {idx + 1}. {rule.title} · <span style={{ color: "#9E291D" }}>{rule.title_hi}</span>
                </div>
                <div className="subtle-text" style={{ fontSize: "0.90rem" }}>{rule.detail}</div>
              </div>
              <button
                type="button"
                className="clay-btn clay-btn-soft clay-btn-sm"
                onClick={() => {
                  playSoftClick();
                  speakText(`${rule.title_hi}. ${rule.detail}`, language, "sakhi");
                }}
              >
                <Volume2 size={14} /> Suniye
              </button>
            </li>
          ))}
        </ul>

        <div className="row-wrap">
          <a href="tel:1930" className="clay-btn clay-btn-terracotta">
            Call 1930 Cyber Helpline
          </a>
          <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer" className="clay-btn clay-btn-soft">
            <ExternalLink size={15} /> Report on cybercrime.gov.in
          </a>
          <a href="https://sancharsaathi.gov.in/sfc/" target="_blank" rel="noreferrer" className="clay-btn clay-btn-soft">
            <ExternalLink size={15} /> Sanchar Saathi (Chakshu)
          </a>
        </div>
      </section>
    </div>
  );
};
