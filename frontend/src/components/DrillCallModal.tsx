import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  ShieldCheck,
  AlertTriangle,
  Smartphone,
  Copy,
  Check,
  X,
} from "lucide-react";
import { api } from "../api";
import type { DrillSession, ScamPattern } from "../types";
import {
  isSpeechRecognitionSupported,
  playCalmChime,
  playSoftClick,
  speakText,
  startListening,
  startRingtone,
  stopSpeaking,
} from "../utils/voice";
import { Helpline1930Badge, ScamPatternIcon } from "./BrandLogos";

interface Props {
  initialDrill: DrillSession;
  initialPattern: ScamPattern;
  twilioMessage?: string;
  onClose: () => void;
  onCompleted: () => void;
}

export const DrillCallModal: React.FC<Props> = ({
  initialDrill,
  initialPattern,
  twilioMessage,
  onClose,
  onCompleted,
}) => {
  const [drill, setDrill] = useState<DrillSession>(initialDrill);
  const [pattern, setPattern] = useState<ScamPattern>(initialPattern);
  const [seconds, setSeconds] = useState(0);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [typedReply, setTypedReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [connectedPeers, setConnectedPeers] = useState(0);
  const [scheduleNote, setScheduleNote] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>(twilioMessage || "");

  const stopRingRef = useRef<(() => void) | null>(null);
  const stopListenRef = useRef<(() => void) | null>(null);

  const handsetUrl = `${window.location.origin}/handset/${drill.session_code}`;

  // Generate real QR code for Companion Smartphone Handset
  useEffect(() => {
    QRCode.toDataURL(handsetUrl, {
      width: 184,
      margin: 2,
      color: { dark: "#243754", light: "#FAF7F2" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [handsetUrl]);

  // WebSocket live sync (used especially in Companion Handset mode)
  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws/handset/${drill.session_code}`);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (typeof msg.connected_peers === "number") {
          setConnectedPeers(msg.connected_peers);
        }
        if (msg.drill) {
          setDrill(msg.drill);
        }
        if (msg.pattern) {
          setPattern(msg.pattern);
        }
        if (msg.event === "drill_completed") {
          playCalmChime();
          onCompleted();
        }
      } catch {
        // ignore malformed frames
      }
    };

    // Serverless-safe sync fallback when Companion Handset runs over Vercel HTTPS
    const pollId =
      drill.channel === "handset" && drill.status !== "completed"
        ? window.setInterval(() => {
            api
              .getDrillByCode(drill.session_code)
              .then((res) => {
                setDrill(res.drill);
                setPattern(res.pattern);
                if (res.drill.status === "completed") {
                  playCalmChime();
                  onCompleted();
                }
              })
              .catch(() => {});
          }, 2200)
        : null;

    return () => {
      if (pollId) window.clearInterval(pollId);
      ws.close();
    };
  }, [drill.session_code]);

  // Ringtone when browser call is ringing
  useEffect(() => {
    if (drill.channel === "browser" && drill.status === "ringing") {
      stopRingRef.current = startRingtone();
    } else {
      stopRingRef.current?.();
      stopRingRef.current = null;
    }
    return () => {
      stopRingRef.current?.();
      stopRingRef.current = null;
    };
  }, [drill.channel, drill.status]);

  // Call duration timer
  useEffect(() => {
    if (drill.status !== "in_progress") return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [drill.status]);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      stopRingRef.current?.();
      stopListenRef.current?.();
      stopSpeaking();
    };
  }, [onClose]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleAnswer = async () => {
    playSoftClick();
    stopRingRef.current?.();
    setBusy(true);
    try {
      const res = await api.answerDrill(drill.id);
      setDrill(res.drill);
      const opening = res.drill.transcript[0]?.text || "";
      speakText(opening, res.drill.language, "scammer");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not answer drill");
    } finally {
      setBusy(false);
    }
  };

  const handleTurn = async (utterance: string, action: "speak" | "hangup" | "timeout" = "speak") => {
    playSoftClick();
    stopSpeaking();
    stopRingRef.current?.();
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await api.submitDrillTurn(drill.id, utterance, action);
      setDrill(res.drill);
      setTypedReply("");
      setInterimText("");

      if (res.drill.status === "completed") {
        playCalmChime();
        speakText(res.drill.reveal_text, res.drill.language, "sakhi");
        if (res.schedule_update) {
          setScheduleNote(
            res.drill.language === "en" ? res.schedule_update.rationale_en : res.schedule_update.rationale_hi
          );
        }
        onCompleted();
      } else if (res.reply) {
        speakText(res.reply, res.drill.language, "scammer");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to send response");
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      stopListenRef.current?.();
      setListening(false);
      return;
    }
    stopSpeaking();
    if (!isSpeechRecognitionSupported()) {
      setErrorMsg("Live browser speech recognition works best in Chrome/Edge. Type or tap a response below.");
      return;
    }
    setListening(true);
    setInterimText("");
    stopListenRef.current = startListening({
      language: drill.language,
      onInterim: (t) => setInterimText(t),
      onFinal: (t) => {
        setListening(false);
        void handleTurn(t, "speak");
      },
      onError: () => {
        setListening(false);
        setErrorMsg("Could not hear clearly. Try speaking again or type your reply.");
      },
      onEnd: () => setListening(false),
    });
  };

  const copyHandsetLink = () => {
    navigator.clipboard.writeText(handsetUrl).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="clay-card modal-panel stack-md">
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <ScamPatternIcon patternId={pattern.id} size={46} />
            <div>
              <div className="mono-tech" style={{ fontSize: "0.74rem", color: "#556173" }}>
                FIRE DRILL ROOM · {drill.session_code} · LEVEL {drill.difficulty_level}
              </div>
              <h2 style={{ margin: "2px 0 0", fontSize: "1.2rem" }}>
                {drill.member_name}: {pattern.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="clay-btn clay-btn-soft"
            style={{ padding: "8px 12px" }}
            onClick={onClose}
            aria-label="Close drill modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Safety Banner */}
        <div className="clay-card-sm clay-tint-indigo" style={{ padding: "12px 16px" }}>
          <span className="mono-tech" style={{ fontSize: "0.76rem", fontWeight: 600 }}>
            SAFE PRACTICE TOKEN: {drill.dummy_code}
          </span>{" "}
          · <span style={{ fontSize: "0.86rem" }}>Never share real OTPs, UPI PINs, or Aadhaar numbers.</span>
        </div>

        {errorMsg && (
          <div className="clay-card-sm clay-tint-ochre" style={{ fontSize: "0.9rem" }}>
            <strong>Notice:</strong> {errorMsg}
          </div>
        )}

        {/* Companion Handset Panel when channel === 'handset' or 'twilio' fallback */}
        {(drill.channel === "handset" || drill.channel === "twilio") && drill.status !== "completed" && (
          <div className="clay-card-sm clay-tint-terracotta stack-sm">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px" }}>
              <div className="stack-xs" style={{ flex: 1, minWidth: "220px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
                  <Smartphone size={18} />
                  Live Companion Phone Handset
                </div>
                <p className="subtle-text">
                  Open this link on your smartphone (or a 2nd tab) so your phone actually rings and receives the live
                  voice drill call with zero Twilio fees!
                </p>
                <div className="row-wrap">
                  <span className={`clay-badge ${connectedPeers > 1 ? "badge-sage" : "badge-ochre"}`}>
                    {connectedPeers > 1 ? `Phone Connected (${connectedPeers} peers)` : "Waiting for phone to open link..."}
                  </span>
                </div>
                <div className="row-wrap" style={{ marginTop: "6px" }}>
                  <button type="button" className="clay-btn clay-btn-soft" onClick={copyHandsetLink}>
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? "Copied Link" : "Copy Phone Link"}
                  </button>
                  <a href={handsetUrl} target="_blank" rel="noreferrer" className="clay-btn clay-btn-primary">
                    Open Handset Tab
                  </a>
                </div>
              </div>
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="QR code for phone handset"
                  style={{ width: "138px", height: "138px", borderRadius: "16px", padding: "6px", background: "#FAF7F2" }}
                />
              )}
            </div>
          </div>
        )}

        {/* RINGING PHASE */}
        {drill.status === "ringing" && (
          <div className="clay-card-sm stack-md" style={{ textAlign: "center", padding: "28px 20px" }}>
            <div className="mono-tech" style={{ color: "#A63434", fontWeight: 600 }}>
              INCOMING SIMULATED CALL...
            </div>
            <div style={{ fontSize: "1.45rem", fontWeight: 700 }}>{pattern.caller_persona}</div>
            <div className="subtle-text">Target: {drill.member_name} ({drill.phone || "Practice Mode"})</div>
            <div style={{ display: "flex", justifyContent: "center", gap: "18px", flexWrap: "wrap", marginTop: "8px" }}>
              <button type="button" className="clay-btn clay-btn-sage clay-btn-lg" onClick={handleAnswer} disabled={busy}>
                <Phone size={20} /> Answer Call (Uthayein)
              </button>
              <button
                type="button"
                className="clay-btn clay-btn-crimson clay-btn-lg"
                onClick={() => void handleTurn("", "hangup")}
                disabled={busy}
              >
                <PhoneOff size={20} /> Reject / Hang Up
              </button>
            </div>
          </div>
        )}

        {/* IN PROGRESS CALL PHASE */}
        {drill.status === "in_progress" && (
          <div className="stack-md">
            <div
              className="clay-card-sm clay-tint-ochre"
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}
            >
              <div>
                <div className="mono-tech" style={{ fontSize: "0.75rem", fontWeight: 600 }}>
                  ACTIVE SCAM SIMULATION · {formatTimer(seconds)}
                </div>
                <div style={{ fontWeight: 700 }}>{pattern.caller_persona}</div>
              </div>
              <button
                type="button"
                className="clay-btn clay-btn-crimson"
                onClick={() => void handleTurn("", "hangup")}
                disabled={busy}
              >
                <PhoneOff size={18} /> Hang Up (Phone Kaat Do)
              </button>
            </div>

            {/* Live Transcript */}
            <div className="clay-inset stack-sm" style={{ maxHeight: "230px", overflowY: "auto" }}>
              {drill.transcript.map((line, i) => (
                <div
                  key={i}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "14px",
                    background: line.speaker === "user" ? "#E6ECF5" : "#FAF7F2",
                    alignSelf: line.speaker === "user" ? "flex-end" : "flex-start",
                    maxWidth: "90%",
                  }}
                >
                  <div className="mono-tech" style={{ fontSize: "0.70rem", color: "#556173", marginBottom: "2px" }}>
                    {line.speaker === "scammer" ? "CALLER (DRILL)" : line.speaker === "user" ? "YOU" : "SURAKSHA SAKHI"}
                  </div>
                  <div style={{ fontSize: "0.95rem" }}>{line.text}</div>
                </div>
              ))}
            </div>

            {/* Voice Response Controls */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
              <button
                type="button"
                className={`voice-orb-btn ${listening ? "listening" : ""}`}
                style={{ width: "92px", height: "92px" }}
                onClick={toggleMic}
                disabled={busy}
              >
                {listening ? <MicOff size={32} /> : <Mic size={32} />}
              </button>
              <div style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                {listening ? `Listening: "${interimText || "..."}"` : "Tap Mic to Reply by Voice"}
              </div>
            </div>

            {/* Quick Voice-Test Chips + Typed Fallback */}
            <div className="row-wrap" style={{ justifyContent: "center" }}>
              <button
                type="button"
                className="clay-btn clay-btn-sage"
                disabled={busy}
                onClick={() => void handleTurn("Nahi main koi code nahi dunga, main khud bank jaunga", "speak")}
              >
                Refuse ("Code nahi dunga")
              </button>
              <button
                type="button"
                className="clay-btn clay-btn-soft"
                disabled={busy}
                onClick={() => void handleTurn("Kaun bol raha hai? Pehle apna ID batao", "speak")}
              >
                Question Caller
              </button>
              <button
                type="button"
                className="clay-btn clay-btn-terracotta"
                disabled={busy}
                onClick={() => void handleTurn(`Accha likho code hai ${drill.dummy_code}`, "speak")}
              >
                Test Mistake (Share {drill.dummy_code})
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (typedReply.trim()) void handleTurn(typedReply, "speak");
              }}
              style={{ display: "flex", gap: "10px" }}
            >
              <input
                className="clay-input"
                value={typedReply}
                onChange={(e) => setTypedReply(e.target.value)}
                placeholder="Or type what you would say on this call..."
              />
              <button type="submit" className="clay-btn clay-btn-primary" disabled={busy || !typedReply.trim()}>
                Send
              </button>
            </form>
          </div>
        )}

        {/* COMPLETED REVEAL PHASE */}
        {drill.status === "completed" && (
          <div className="stack-md">
            <div
              className={`clay-card-sm ${drill.outcome === "failed" ? "clay-tint-crimson" : "clay-tint-sage"} stack-sm`}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 700, fontSize: "1.12rem" }}>
                  {drill.outcome === "failed" ? <AlertTriangle size={22} /> : <ShieldCheck size={22} />}
                  {drill.outcome === "passed"
                    ? "Practice Drill Passed: Safe Reflex!"
                    : drill.outcome === "hesitant"
                    ? "Practice Completed: Mild Hesitation Detected"
                    : "Calm Reveal: Caught by Pressure Tactic"}
                </div>
                <button
                  type="button"
                  className="clay-btn clay-btn-soft"
                  onClick={() => speakText(drill.reveal_text, drill.language, "sakhi")}
                >
                  <Volume2 size={16} /> Replay Advice
                </button>
              </div>
              <p style={{ margin: 0, fontSize: "1.02rem" }}>{drill.reveal_text}</p>
              {scheduleNote && (
                <div className="mono-tech" style={{ fontSize: "0.80rem", color: "#243754", marginTop: "6px" }}>
                  EBBINGHAUS UPDATE: {scheduleNote}
                </div>
              )}
            </div>

            <div className="clay-inset stack-xs">
              <div className="mono-tech" style={{ fontSize: "0.74rem", color: "#556173" }}>
                FAMILY REPORT SUMMARY
              </div>
              <div style={{ fontWeight: 500 }}>{drill.report_summary}</div>
            </div>

            <Helpline1930Badge />

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="clay-btn clay-btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
