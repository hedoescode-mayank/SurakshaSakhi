import { Mic, MicOff, Volume2, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { Profile } from "../types";
import { isSpeechRecognitionSupported, playSoftClick, speakText, startListening, stopSpeaking } from "../utils/voice";

interface Props {
  onComplete: (profile: Profile) => void;
  onCancel?: () => void;
}

type StepKey = "language" | "age" | "literacy" | "elderly_count" | "identity";

interface StepConfig {
  key: StepKey;
  titleHi: string;
  titleEn: string;
  questionHi: string;
  questionEn: string;
  quickReplies: Array<{ label: string; utterance: string }>;
}

const STEPS: StepConfig[] = [
  {
    key: "language",
    titleHi: "Step 1 · Bhasha Chunein",
    titleEn: "Step 1 · Choose Language",
    questionHi: "Namaste! Main SurakshaSakhi hoon. Aap Hindi mein baat karna chahenge, English mein, ya Hinglish mein?",
    questionEn: "Namaste! I am SurakshaSakhi. Would you prefer speaking in Hindi, English, or Hinglish?",
    quickReplies: [
      { label: "Hinglish (Dono)", utterance: "Hinglish dono chalega" },
      { label: "हिन्दी (Hindi)", utterance: "Hindi mein baat karenge" },
      { label: "English", utterance: "English please" },
    ],
  },
  {
    key: "age",
    titleHi: "Step 2 · Aapki Umr",
    titleEn: "Step 2 · Your Age Group",
    questionHi: "Kya aapki umr 55 saal se zyada hai, ya aap apne mata-pita ke liye yeh kavach bana rahe hain?",
    questionEn: "Are you 55+ years old, or setting this shield up for your parents and family?",
    quickReplies: [
      { label: "Haan, umr 55+ hai", utterance: "Haan meri umr 62 saal hai" },
      { label: "Nahi, main young adult hoon", utterance: "Nahi main 26 saal ka hoon, parents ke liye set kar raha hoon" },
      { label: "35-54 (Working Parent)", utterance: "Meri umr 42 hai" },
    ],
  },
  {
    key: "literacy",
    titleHi: "Step 3 · Digital Comfort & Padhai",
    titleEn: "Step 3 · Digital Comfort",
    questionHi: "Kya aap padhe-likhe hain aur English ya smartphone apps aasaani se chala lete hain, ya aapko saral bolkar chalane wala screen chahiye?",
    questionEn: "Are you comfortable using English apps, or do you prefer a super simple voice-first layout?",
    quickReplies: [
      { label: "Haan, padha-likha & app comfortable", utterance: "Haan main padha likha hoon aur English apps chala leta hoon" },
      { label: "Thoda bahut aata hai", utterance: "Thoda bahut samajh aata hai" },
      { label: "Saral bolkar chalane wala chahiye", utterance: "Mujhe simple bolkar chalane wala screen chahiye" },
    ],
  },
  {
    key: "elderly_count",
    titleHi: "Step 4 · Parivaar Mein Bujurg",
    titleEn: "Step 4 · Elderly Family Members",
    questionHi: "Aapke parivaar mein kitne bujurg hain (jaise mummy, papa, dada ya dadi) jinko aap scam se bachana chahte hain?",
    questionEn: "How many elderly family members (parents or grandparents) would you like to protect?",
    quickReplies: [
      { label: "2 Bujurg (Mummy & Papa)", utterance: "Mere parivaar mein do bujurg hain mummy aur papa" },
      { label: "1 Bujurg", utterance: "Ek bujurg hain" },
      { label: "3+ Bujurg", utterance: "Teen bujurg hain" },
      { label: "Sirf apne liye (0)", utterance: "Koi nahi, sirf apne liye" },
    ],
  },
  {
    key: "identity",
    titleHi: "Step 5 · Naam aur Phone Number",
    titleEn: "Step 5 · Name & Phone Number",
    questionHi: "Apna naam aur agar aap chahein toh 10-digit mobile number bolkar batayein.",
    questionEn: "Please speak your name and optionally your 10-digit phone number.",
    quickReplies: [
      { label: "Rohan Sharma (No Phone)", utterance: "Mera naam Rohan Sharma hai" },
      { label: "Meera Patel · 9876543210", utterance: "Mera naam Meera Patel hai number 9876543210" },
    ],
  },
];

export const VoiceOnboarding: React.FC<Props> = ({ onComplete, onCancel }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [manualText, setManualText] = useState("");
  const [errorPrompt, setErrorPrompt] = useState("");
  const [busy, setBusy] = useState(false);

  const [answers, setAnswers] = useState({
    preferred_language: "hinglish",
    age_group: "young_adult_18_34",
    literacy_level: "high_digital",
    elderly_count: 2,
    name: "",
    phone: "",
  });

  const stopListenRef = useRef<(() => void) | null>(null);
  const step = STEPS[stepIdx];
  const isEn = answers.preferred_language === "en";
  const promptText = isEn ? step.questionEn : step.questionHi;

  useEffect(() => {
    speakText(promptText, answers.preferred_language, "sakhi");
    return () => {
      stopSpeaking();
      stopListenRef.current?.();
    };
  }, [stepIdx]);

  const submitUtterance = async (rawUtterance: string) => {
    const cleaned = rawUtterance.trim();
    if (!cleaned) {
      const msg = isEn
        ? "Sorry, I did not catch that. Please tap the mic and speak again, or use a quick option."
        : "Maaf kijiye, main aapki baat samajh nahi paayi. Kripya dobara bolein ya neeche likhein.";
      setErrorPrompt(msg);
      speakText(msg, answers.preferred_language, "sakhi");
      return;
    }

    setBusy(true);
    setErrorPrompt("");
    try {
      const parsed = await api.parseOnboardingStep(step.key, cleaned, answers.preferred_language);
      if (!parsed.understood) {
        const msg = isEn ? parsed.retry_prompt_en || "" : parsed.retry_prompt_hi || "";
        setErrorPrompt(msg);
        speakText(msg, answers.preferred_language, "sakhi");
        return;
      }

      const nextAnswers = { ...answers };
      if (parsed.field === "preferred_language") {
        nextAnswers.preferred_language = String(parsed.value);
      } else if (parsed.field === "age_group") {
        nextAnswers.age_group = String(parsed.value);
      } else if (parsed.field === "literacy_level") {
        nextAnswers.literacy_level = String(parsed.value);
      } else if (parsed.field === "elderly_count") {
        nextAnswers.elderly_count = Number(parsed.value) || 0;
      } else if (parsed.field === "identity") {
        const val = parsed.value as { name: string; phone: string };
        nextAnswers.name = val.name || "Suraksha User";
        nextAnswers.phone = val.phone || "";
      }

      setAnswers(nextAnswers);
      setInterimText("");
      setManualText("");

      if (stepIdx < STEPS.length - 1) {
        setStepIdx((prev) => prev + 1);
      } else {
        const created = await api.createProfile({
          name: nextAnswers.name || "Suraksha User",
          phone: nextAnswers.phone,
          age_group: nextAnswers.age_group,
          literacy_level: nextAnswers.literacy_level,
          elderly_count: nextAnswers.elderly_count,
          preferred_language: nextAnswers.preferred_language,
        });
        speakText(created.profile.onboarding_summary, created.profile.preferred_language, "sakhi");
        onComplete(created.profile);
      }
    } catch (err) {
      setErrorPrompt(err instanceof Error ? err.message : "Could not process voice step.");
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
    setErrorPrompt("");
    setInterimText("");

    if (!isSpeechRecognitionSupported()) {
      setErrorPrompt(
        "Live browser mic recognition requires Chrome/Edge. You can tap any option or type below!"
      );
      return;
    }

    setListening(true);
    stopListenRef.current = startListening({
      language: answers.preferred_language,
      onInterim: (txt) => setInterimText(txt),
      onFinal: (txt) => {
        setListening(false);
        setInterimText(txt);
        void submitUtterance(txt);
      },
      onError: () => {
        setListening(false);
        const msg = isEn
          ? "Sorry, I couldn't hear clearly. Please speak again or choose an option below."
          : "Maaf kijiye, aawaz saaf sunai nahi di. Kya aap dobara bol sakte hain ya neeche select kar sakte hain?";
        setErrorPrompt(msg);
        speakText(msg, answers.preferred_language, "sakhi");
      },
      onEnd: () => setListening(false),
    });
  };

  return (
    <div className="clay-card stack-lg" style={{ maxWidth: "780px", margin: "0 auto" }}>
      {/* Progress Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <span className="clay-badge badge-indigo">
          <Sparkles size={15} />
          Duolingo-Style Adaptive Voice Setup · {stepIdx + 1}/{STEPS.length}
        </span>
        {onCancel && (
          <button type="button" className="clay-btn clay-btn-soft" onClick={onCancel}>
            Skip to Demo Profiles
          </button>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: `repeat(${STEPS.length}, 1fr)`, gap: "8px" }}>
        {STEPS.map((s, idx) => (
          <div
            key={s.key}
            style={{
              height: "10px",
              borderRadius: "999px",
              background: idx <= stepIdx ? "#CC5F37" : "#E2DDD2",
              transition: "background 0.25s ease",
            }}
          />
        ))}
      </div>

      {/* Question Card */}
      <div className="clay-card-sm clay-tint-indigo stack-sm">
        <div className="mono-tech" style={{ fontSize: "0.78rem", color: "#415E8A", fontWeight: 600 }}>
          {isEn ? step.titleEn : step.titleHi}
        </div>
        <h2 style={{ margin: 0, fontSize: "1.42rem", lineHeight: 1.38 }}>{promptText}</h2>
        <div>
          <button
            type="button"
            className="clay-btn clay-btn-soft"
            onClick={() => speakText(promptText, answers.preferred_language, "sakhi")}
          >
            <Volume2 size={18} />
            {isEn ? "Hear Question Again" : "Sawaal Dubara Sunein"}
          </button>
        </div>
      </div>

      {/* Central Mic Orb */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "14px", padding: "8px 0" }}>
        <button
          type="button"
          className={`voice-orb-btn ${listening ? "listening" : ""}`}
          onClick={toggleMic}
          disabled={busy}
          aria-label={listening ? "Stop listening" : "Tap and speak"}
        >
          {listening ? <MicOff size={42} /> : <Mic size={42} />}
        </button>
        <div style={{ fontWeight: 600, color: listening ? "#243754" : "#4E5968" }}>
          {busy
            ? "Samajh rahi hoon..."
            : listening
            ? "Sun rahi hoon, ab boliye..."
            : isEn
            ? "Tap Mic and Speak Naturally"
            : "Mic Dabakar Bolkar Jawab Dein"}
        </div>

        {interimText && (
          <div className="clay-inset" style={{ width: "100%", textAlign: "center" }}>
            <span className="mono-tech" style={{ fontSize: "0.75rem", color: "#556173" }}>
              LIVE VOICE TRANSCRIPT:
            </span>
            <div style={{ fontWeight: 600, marginTop: "4px" }}>"{interimText}"</div>
          </div>
        )}

        {errorPrompt && (
          <div className="clay-card-sm clay-tint-ochre" style={{ width: "100%" }}>
            <strong>Sakhi:</strong> {errorPrompt}
          </div>
        )}
      </div>

      {/* Quick Spoken Chips + Text Fallback */}
      <div className="stack-sm">
        <div className="mono-tech" style={{ fontSize: "0.75rem", color: "#6C7684" }}>
          QUIET ROOM? TAP A SPOKEN PRESET OR TYPE BELOW:
        </div>
        <div className="row-wrap">
          {step.quickReplies.map((qr) => (
            <button
              key={qr.label}
              type="button"
              className="clay-btn clay-btn-soft"
              disabled={busy}
              onClick={() => void submitUtterance(qr.utterance)}
            >
              <CheckCircle2 size={16} color="#3B7A57" />
              {qr.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitUtterance(manualText);
          }}
          style={{ display: "flex", gap: "10px", marginTop: "4px" }}
        >
          <input
            className="clay-input"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder={
              isEn
                ? "Or type your response here..."
                : "Ya yahan likhkar batayein (e.g. 'Meri umr 64 hai')..."
            }
          />
          <button type="submit" className="clay-btn clay-btn-primary" disabled={busy || !manualText.trim()}>
            Next <ArrowRight size={17} />
          </button>
        </form>
      </div>
    </div>
  );
};
