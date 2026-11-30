import React, { useEffect, useRef, useState } from "react";
import { Phone, PhoneOff, Mic, MicOff, Volume2, ShieldCheck } from "lucide-react";
import { api } from "../api";
import type { DrillSession, ScamPattern } from "../types";
import {
  isSpeechRecognitionSupported,
  playCalmChime,
  speakText,
  startListening,
  startRingtone,
  stopSpeaking,
} from "../utils/voice";
import { SurakshaSakhiLogo } from "./BrandLogos";

interface Props {
  sessionCode: string;
}

export const HandsetPage: React.FC<Props> = ({ sessionCode }) => {
  const [drill, setDrill] = useState<DrillSession | null>(null);
  const [pattern, setPattern] = useState<ScamPattern | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [typedReply, setTypedReply] = useState("");
  const [error, setError] = useState("");
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const stopRingRef = useRef<(() => void) | null>(null);
  const stopListenRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    api
      .getDrillByCode(sessionCode)
      .then((res) => {
        setDrill(res.drill);
        setPattern(res.pattern);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Room code not found"));

    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws/handset/${sessionCode}`);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.drill) setDrill(msg.drill);
        if (msg.pattern) setPattern(msg.pattern);
      } catch {
        // ignore
      }
    };

    // Serverless-safe HTTP polling fallback (keeps Companion Handset live on Vercel too)
    const pollId = window.setInterval(() => {
      api
        .getDrillByCode(sessionCode)
        .then((res) => {
          setDrill(res.drill);
          setPattern(res.pattern);
        })
        .catch(() => {});
    }, 2200);

    return () => {
      window.clearInterval(pollId);
      ws.close();
      stopRingRef.current?.();
      stopListenRef.current?.();
      stopSpeaking();
    };
  }, [sessionCode]);

  useEffect(() => {
    if (audioUnlocked && drill?.status === "ringing") {
      stopRingRef.current = startRingtone();
    } else {
      stopRingRef.current?.();
      stopRingRef.current = null;
    }
    return () => {
      stopRingRef.current?.();
      stopRingRef.current = null;
    };
  }, [audioUnlocked, drill?.status]);

  const handleAnswer = async () => {
    if (!drill) return;
    setAudioUnlocked(true);
    stopRingRef.current?.();
    const res = await api.answerDrill(drill.id);
    setDrill(res.drill);
    const opening = res.drill.transcript[0]?.text || "";
    speakText(opening, res.drill.language, "scammer");
  };

  const handleTurn = async (text: string, action: "speak" | "hangup" = "speak") => {
    if (!drill) return;
    stopSpeaking();
    const res = await api.submitDrillTurn(drill.id, text, action);
    setDrill(res.drill);
    setTypedReply("");
    setInterim("");
    if (res.drill.status === "completed") {
      playCalmChime();
      speakText(res.drill.reveal_text, res.drill.language, "sakhi");
    } else if (res.reply) {
      speakText(res.reply, res.drill.language, "scammer");
    }
  };

  const toggleMic = () => {
    if (!drill) return;
    if (listening) {
      stopListenRef.current?.();
      setListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setError("Speech recognition is unavailable on this browser. Use the buttons or type below.");
      return;
    }
    setListening(true);
    stopListenRef.current = startListening({
      language: drill.language,
      onInterim: setInterim,
      onFinal: (t) => {
        setListening(false);
        void handleTurn(t, "speak");
      },
      onError: () => setListening(false),
      onEnd: () => setListening(false),
    });
  };

  return (
    <div className="app-container" style={{ maxWidth: "540px" }}>
      <div className="stack-lg">
        <SurakshaSakhiLogo compact />

        {error && <div className="clay-card clay-tint-crimson">{error}</div>}

        {drill && pattern && (
          <div className="clay-card stack-md" style={{ textAlign: "center" }}>
            <div className="mono-tech" style={{ fontSize: "0.75rem", color: "#556173" }}>
              COMPANION HANDSET · ROOM {drill.session_code}
            </div>

            {!audioUnlocked && drill.status === "ringing" && (
              <button
                type="button"
                className="clay-btn clay-btn-soft"
                onClick={() => setAudioUnlocked(true)}
              >
                Enable Phone Ringtone Audio
              </button>
            )}

            {drill.status === "ringing" && (
              <div className="stack-md" style={{ padding: "18px 0" }}>
                <div className="mono-tech" style={{ color: "#A63434", fontWeight: 700 }}>
                  INCOMING CALL
                </div>
                <h1 style={{ margin: 0, fontSize: "1.6rem" }}>{pattern.caller_persona}</h1>
                <div className="subtle-text">Calling {drill.member_name}</div>
                <div style={{ display: "flex", justifyContent: "center", gap: "18px", marginTop: "12px" }}>
                  <button type="button" className="clay-btn clay-btn-sage clay-btn-lg" onClick={() => void handleAnswer()}>
                    <Phone size={22} /> Answer
                  </button>
                  <button
                    type="button"
                    className="clay-btn clay-btn-crimson clay-btn-lg"
                    onClick={() => void handleTurn("", "hangup")}
                  >
                    <PhoneOff size={22} /> Reject
                  </button>
                </div>
              </div>
            )}

            {drill.status === "in_progress" && (
              <div className="stack-md">
                <div className="clay-card-sm clay-tint-ochre">
                  <strong>{pattern.caller_persona}</strong>
                  <div className="subtle-text" style={{ marginTop: "6px" }}>
                    "{drill.transcript[drill.transcript.length - 1]?.text}"
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "center" }}>
                  <button
                    type="button"
                    className={`voice-orb-btn ${listening ? "listening" : ""}`}
                    onClick={toggleMic}
                  >
                    {listening ? <MicOff size={36} /> : <Mic size={36} />}
                  </button>
                </div>
                {interim && <div className="clay-inset">"{interim}"</div>}

                <div className="row-wrap" style={{ justifyContent: "center" }}>
                  <button
                    type="button"
                    className="clay-btn clay-btn-sage"
                    onClick={() => void handleTurn("Nahi main code nahi bataunga", "speak")}
                  >
                    Refuse
                  </button>
                  <button
                    type="button"
                    className="clay-btn clay-btn-crimson"
                    onClick={() => void handleTurn("", "hangup")}
                  >
                    <PhoneOff size={16} /> Hang Up
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (typedReply.trim()) void handleTurn(typedReply, "speak");
                  }}
                  style={{ display: "flex", gap: "8px" }}
                >
                  <input
                    className="clay-input"
                    value={typedReply}
                    onChange={(e) => setTypedReply(e.target.value)}
                    placeholder="Reply..."
                  />
                  <button type="submit" className="clay-btn clay-btn-primary">
                    Send
                  </button>
                </form>
              </div>
            )}

            {drill.status === "completed" && (
              <div className="clay-card-sm clay-tint-sage stack-sm" style={{ textAlign: "left" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
                  <ShieldCheck size={20} color="#2F6849" />
                  SurakshaSakhi Reveal ({drill.outcome.toUpperCase()})
                </div>
                <p style={{ margin: 0 }}>{drill.reveal_text}</p>
                <button
                  type="button"
                  className="clay-btn clay-btn-soft"
                  onClick={() => speakText(drill.reveal_text, drill.language, "sakhi")}
                >
                  <Volume2 size={16} /> Replay Advice
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
