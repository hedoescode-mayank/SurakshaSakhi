import React, { useRef, useState } from "react";
import { Mic, MicOff, Volume2, AlertCircle, ShieldAlert, ShieldCheck, Send, RotateCcw } from "lucide-react";
import { api } from "../api";
import type { ScamAssessment } from "../types";
import { isSpeechRecognitionSupported, playSoftClick, speakText, startListening, stopSpeaking } from "../utils/voice";
import { Helpline1930Badge } from "./BrandLogos";

interface Props {
  profileId: string;
  language: string;
  seniorMode?: boolean;
  pastAssessments: ScamAssessment[];
  onAssessmentSaved: () => void;
}

export const LiveScamChecker: React.FC<Props> = ({
  profileId,
  language,
  seniorMode = false,
  pastAssessments,
  onAssessmentSaved,
}) => {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [clarifyInput, setClarifyInput] = useState("");
  const [result, setResult] = useState<ScamAssessment | null>(null);
  const [busy, setBusy] = useState(false);
  const [micNote, setMicNote] = useState("");

  const stopListenRef = useRef<(() => void) | null>(null);
  const isEn = language === "en";

  const runAnalysis = async (textToAnalyze: string, confidence = 0.95, clarification = "") => {
    setBusy(true);
    setMicNote("");
    try {
      const res = await api.analyzeScam({
        profile_id: profileId,
        utterance: textToAnalyze,
        language,
        audio_confidence: confidence,
        clarification_answer: clarification,
      });
      setResult(res);
      speakText(res.explanation, language, "sakhi");
      if (res.status === "completed") {
        onAssessmentSaved();
      }
    } catch (err) {
      setMicNote(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () => {
    playSoftClick();
    if (listening) {
      stopListenRef.current?.();
      setListening(false);
      return;
    }
    stopSpeaking();
    setMicNote("");

    if (!isSpeechRecognitionSupported()) {
      setMicNote(
        isEn
          ? "Live speech recognition needs Chrome/Edge. Please type or tap an example below."
          : "Live mic ke liye Chrome/Edge chahiye. Aap neeche likh kar ya sample chun kar check kar sakte hain."
      );
      return;
    }

    setListening(true);
    stopListenRef.current = startListening({
      language,
      onInterim: (t) => setTranscript(t),
      onFinal: (t, conf) => {
        setListening(false);
        setTranscript(t);
        if (result?.status === "needs_clarification") {
          void runAnalysis(transcript || t, conf, t);
        } else {
          void runAnalysis(t, conf);
        }
      },
      onError: () => {
        setListening(false);
        const retryMsg = isEn
          ? "Sorry, I couldn't hear that clearly. Please speak again or type below."
          : "Maaf kijiye, main aapki baat samajh nahi paayi. Kya aap dobara bol sakte hain?";
        setMicNote(retryMsg);
        speakText(retryMsg, language, "sakhi");
      },
      onEnd: () => setListening(false),
    });
  };

  const riskBadgeClass = (risk: string) => {
    if (risk === "high") return "clay-tint-crimson";
    if (risk === "medium") return "clay-tint-ochre";
    return "clay-tint-sage";
  };

  return (
    <div className="clay-card stack-md">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 className="section-title" style={{ fontSize: seniorMode ? "1.55rem" : "1.34rem" }}>
            {isEn
              ? "Got a suspicious call or message? Tell Sakhi by voice."
              : "Koi suspicious call ya message aaya? Humein bolkar batayein."}
          </h2>
          <p className="subtle-text">
            {isEn
              ? "Speak naturally in Hindi, English, or Hinglish. Edit transcript anytime."
              : "Apni bhasha mein bolkar batayein (jaise 'Bank se call aaya tha OTP maang rahe the')."}
          </p>
        </div>
        {result && (
          <button
            type="button"
            className="clay-btn clay-btn-soft"
            onClick={() => {
              setResult(null);
              setTranscript("");
              setClarifyInput("");
            }}
          >
            <RotateCcw size={16} /> New Check
          </button>
        )}
      </div>

      {/* Big Mic Button */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", padding: "8px 0" }}>
        <button
          type="button"
          className={`voice-orb-btn ${listening ? "listening" : ""}`}
          style={{ width: seniorMode ? "140px" : "112px", height: seniorMode ? "140px" : "112px" }}
          onClick={toggleMic}
          disabled={busy}
        >
          {listening ? <MicOff size={40} /> : <Mic size={40} />}
        </button>
        <div style={{ fontWeight: 600 }}>
          {busy
            ? "Analysing scam patterns..."
            : listening
            ? "Sun rahi hoon, bolte rahiye..."
            : isEn
            ? "Tap Mic & Describe Call / SMS"
            : "Mic Dabayein aur Batayein Kya Hua"}
        </div>
      </div>

      {micNote && (
        <div className="clay-card-sm clay-tint-ochre" style={{ fontSize: "0.92rem" }}>
          <AlertCircle size={16} style={{ verticalAlign: "middle", marginRight: "6px" }} />
          {micNote}
        </div>
      )}

      {/* Editable Transcript Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runAnalysis(transcript);
        }}
        className="stack-sm"
      >
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input
            className="clay-input"
            style={{ flex: 1, minWidth: "230px" }}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={
              isEn
                ? "Transcript appears here (you can also type or edit)..."
                : "Yahan aapki aawaz likhi aayegi (aap badal ya likh bhi sakte hain)..."
            }
          />
          <button type="submit" className="clay-btn clay-btn-primary" disabled={busy}>
            <Send size={17} /> Check Risk
          </button>
        </div>

        {/* Realistic Sample Demos (Work immediately if mic unavailable) */}
        <div className="row-wrap">
          <span className="mono-tech" style={{ fontSize: "0.74rem", color: "#6C7684" }}>
            TRY REAL SCAM EXAMPLES:
          </span>
          <button
            type="button"
            className="clay-btn clay-btn-soft"
            onClick={() => {
              const txt = "Mujhe bank se call aaya tha, bol rahe the khata block ho jayega aur OTP maang rahe the";
              setTranscript(txt);
              void runAnalysis(txt);
            }}
          >
            Bank OTP Call
          </button>
          <button
            type="button"
            className="clay-btn clay-btn-soft"
            onClick={() => {
              const txt = "CBI inspector bol kar video call pe digital arrest ki dhamki de rahe hain aur paise maang rahe hain";
              setTranscript(txt);
              void runAnalysis(txt);
            }}
          >
            Digital Arrest Threat
          </button>
          <button
            type="button"
            className="clay-btn clay-btn-soft"
            onClick={() => {
              const txt = "Bank se call aaya tha";
              setTranscript(txt);
              void runAnalysis(txt);
            }}
          >
            Partial Clue (Test Clarify)
          </button>
          <button
            type="button"
            className="clay-btn clay-btn-soft"
            onClick={() => {
              const txt = "Someone spoke quietly on the phone";
              setTranscript(txt);
              void runAnalysis(txt, 0.25);
            }}
          >
            Quiet Audio Recovery
          </button>
        </div>
      </form>

      {/* Clarifying Question or Verdict Card */}
      {result && (
        <div className={`clay-card-sm ${riskBadgeClass(result.risk_level)} stack-sm`}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 700, fontSize: "1.12rem" }}>
              {result.risk_level === "high" ? <ShieldAlert size={22} /> : <ShieldCheck size={22} />}
              {result.status === "needs_clarification"
                ? "Clarifying Question Needed"
                : result.status === "speech_not_understood" || result.status === "quiet_noise"
                ? "Please Repeat Clearly"
                : `Risk Level: ${result.risk_level.toUpperCase()}`}
            </div>
            <button
              type="button"
              className="clay-btn clay-btn-soft"
              onClick={() => speakText(result.explanation, language, "sakhi")}
            >
              <Volume2 size={16} /> Read Aloud
            </button>
          </div>

          <p style={{ margin: 0, fontSize: "1.02rem", fontWeight: 500 }}>{result.explanation}</p>

          {result.redaction_triggered && (
            <div className="clay-badge badge-indigo">
              Privacy Guard: Sensitive digits were automatically redacted and never stored.
            </div>
          )}

          {result.status === "needs_clarification" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (clarifyInput.trim()) void runAnalysis(transcript, 0.95, clarifyInput);
              }}
              style={{ display: "flex", gap: "10px", marginTop: "6px" }}
            >
              <input
                className="clay-input"
                value={clarifyInput}
                onChange={(e) => setClarifyInput(e.target.value)}
                placeholder="Answer Sakhi's question (e.g. 'Haan OTP maang rahe the')..."
              />
              <button type="submit" className="clay-btn clay-btn-primary">
                Answer
              </button>
            </form>
          )}

          {result.matched_patterns.length > 0 && (
            <div className="row-wrap">
              {result.matched_patterns.map((mp) => (
                <span key={mp.id} className="clay-badge badge-indigo mono-tech">
                  {mp.code}: {mp.title}
                </span>
              ))}
            </div>
          )}

          {result.action_steps.length > 0 && (
            <ul style={{ margin: "6px 0 0 18px", padding: 0 }}>
              {result.action_steps.map((step, i) => (
                <li key={i} style={{ marginBottom: "4px", fontWeight: 500 }}>
                  {step}
                </li>
              ))}
            </ul>
          )}

          <div className="mono-tech" style={{ fontSize: "0.74rem", color: "#4E5968", marginTop: "6px" }}>
            {result.ai_disclaimer}
          </div>
        </div>
      )}

      <Helpline1930Badge large={seniorMode} />

      {/* Past Assessments */}
      {!seniorMode && pastAssessments.length > 0 && (
        <div className="stack-xs">
          <div className="mono-tech" style={{ fontSize: "0.75rem", color: "#6C7684" }}>
            RECENT VOICE SCAM CHECKS
          </div>
          {pastAssessments.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="clay-inset"
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}
            >
              <div>
                <span
                  className={`clay-badge ${
                    item.risk_level === "high"
                      ? "badge-crimson"
                      : item.risk_level === "medium"
                      ? "badge-ochre"
                      : "badge-sage"
                  }`}
                >
                  {item.risk_level.toUpperCase()}
                </span>{" "}
                <strong style={{ marginLeft: "6px" }}>{item.user_text}</strong>
                <div className="subtle-text" style={{ fontSize: "0.86rem", marginTop: "4px" }}>
                  {item.explanation}
                </div>
              </div>
              <button
                type="button"
                className="clay-btn clay-btn-soft"
                onClick={() => speakText(item.explanation, item.language, "sakhi")}
              >
                <Volume2 size={15} /> Replay
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
