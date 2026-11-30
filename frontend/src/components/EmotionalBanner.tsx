import React, { useEffect, useState } from "react";

interface MessageItem {
  lead: string;
  accent: string;
  tail: string;
}

const MESSAGES: MessageItem[] = [
  { lead: "Your hard-earned money deserves ", accent: "protection.", tail: "" },
  { lead: "One careless OTP can cost you ", accent: "years of savings.", tail: "" },
  { lead: "Don’t let a stranger steal your ", accent: "family’s tomorrow.", tail: "" },
  { lead: "Scammers hunt for trust. We stand for ", accent: "safety.", tail: "" },
  { lead: "Be the ", accent: "Garuda", tail: " that protects your family." },
  { lead: "Think before you click. Stay ", accent: "one step ahead.", tail: "" },
];

export const EmotionalBanner: React.FC = () => {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"enter" | "exit">("enter");

  useEffect(() => {
    const interval = window.setInterval(() => {
      setPhase("exit");
      window.setTimeout(() => {
        setIndex((prev) => (prev + 1) % MESSAGES.length);
        setPhase("enter");
      }, 400);
    }, 3200);

    return () => window.clearInterval(interval);
  }, []);

  const current = MESSAGES[index];

  return (
    <div className="message-line no-print" aria-live="polite">
      <div className={`editorial-message ${phase}`}>
        {current.lead}
        <span className="accent">{current.accent}</span>
        {current.tail}
      </div>
    </div>
  );
};
