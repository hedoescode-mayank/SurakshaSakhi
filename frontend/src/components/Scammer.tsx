import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { playSoftClick } from "../utils/voice";
import "./Scammer.css";

const DISMISS_KEY = "surakshasakhi_scammer_hidden_v2";

const QUOTES = [
  "Arre! Pakad liya?! 😳",
  "Main toh bas OTP maang raha tha...",
  "Aapko itna smart kisne banaya? 🥲",
  "Please police ko mat batana!",
  "Link mat kholo... meri galti thi!",
  "Garuda ne dekh liya! Bhaago! 🦅",
];

export default function Scammer() {
  const [dismissed, setDismissed] = useState<boolean>(
    () => localStorage.getItem(DISMISS_KEY) === "1"
  );
  const [caught, setCaught] = useState(false);
  const [quote, setQuote] = useState("");

  useEffect(() => {
    if (!caught) return;
    const timer = window.setTimeout(() => setCaught(false), 6200);
    return () => window.clearTimeout(timer);
  }, [caught, quote]);

  if (dismissed) {
    return (
      <button
        type="button"
        className="clay-btn clay-btn-soft clay-btn-sm no-print"
        style={{ position: "fixed", bottom: "12px", right: "14px", zIndex: 50 }}
        onClick={() => {
          playSoftClick();
          localStorage.removeItem(DISMISS_KEY);
          setDismissed(false);
        }}
      >
        Show Scammer
      </button>
    );
  }

  function catchScammer() {
    playSoftClick();
    setCaught(true);
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  }

  function handleDismiss() {
    playSoftClick();
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  }

  return (
    <aside className="scammer-widget no-print" aria-label="Interactive Catch the Scammer mascot">
      {caught && (
        <div className="scammer-bubble" role="status">
          {quote}
        </div>
      )}
      <div className="scammer-stage">
        <button
          type="button"
          className="scammer-dismiss"
          onClick={handleDismiss}
          aria-label="Hide corner mascot"
          title="Hide mascot"
        >
          <X size={12} />
        </button>
        <button
          type="button"
          className="scammer-button"
          onClick={catchScammer}
          aria-label="Catch the scammer"
          title="Click to catch the scammer!"
        >
          <img
            src={caught ? "/assets/scammer-shy.gif" : "/assets/scammer.gif"}
            alt={caught ? "Blushing caught scammer looking away" : "Pixel scammer typing on laptop"}
          />
        </button>
      </div>
      <span className="scammer-hint">
        {caught ? "Scammer caught!" : "Catch me if you can!"}
      </span>
    </aside>
  );
}
