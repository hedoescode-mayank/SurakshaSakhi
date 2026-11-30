/**
 * Browser Voice Engine for SurakshaSakhi:
 * - Bilingual Speech-to-Text via Web Speech API (hi-IN / en-IN)
 * - Optional MediaRecorder fallback -> /api/voice/transcribe
 * - Natural TTS with distinct Scammer vs Sakhi calm tone
 * - Synthesized Indian telephone ringtone & reveal chime via Web Audio API
 */

export type VoiceTone = "sakhi" | "scammer";

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence: number };
  }>;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitAudioContext?: typeof AudioContext;
  }
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function getSpeechLocale(lang: string): string {
  if (lang === "hi") return "hi-IN";
  if (lang === "ta") return "ta-IN";
  if (lang === "bn") return "bn-IN";
  if (lang === "te") return "te-IN";
  return "en-IN";
}

export function stopSpeaking(): void {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  language = "hinglish",
  tone: VoiceTone = "sakhi",
  onEnd?: () => void
): void {
  if (!("speechSynthesis" in window) || !text.trim()) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const targetLocale = language === "hi" ? "hi-IN" : "en-IN";
  utterance.lang = targetLocale;

  const voices = window.speechSynthesis.getVoices();
  const preferredVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith(targetLocale.toLowerCase())) ||
    voices.find((v) => v.lang.toLowerCase().includes("in")) ||
    voices[0];

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  if (tone === "scammer") {
    utterance.rate = 1.07;
    utterance.pitch = 0.94;
  } else {
    utterance.rate = 0.96;
    utterance.pitch = 1.03;
  }

  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utterance);
}

export function startListening(opts: {
  language: string;
  onInterim: (text: string) => void;
  onFinal: (text: string, confidence: number) => void;
  onError: (reason: string) => void;
  onEnd?: () => void;
}): () => void {
  const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!RecognitionCtor) {
    opts.onError("speech_api_unavailable");
    return () => {};
  }

  const recognition = new RecognitionCtor();
  recognition.lang = getSpeechLocale(opts.language);
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finished = false;
  let finalText = "";
  let finalConfidence = 0.92;

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcript = result[0]?.transcript || "";
      if (result.isFinal) {
        finalText = `${finalText} ${transcript}`.trim();
        finalConfidence = result[0]?.confidence > 0 ? result[0].confidence : 0.9;
      } else {
        interim = `${interim} ${transcript}`.trim();
      }
    }
    if (interim || finalText) {
      opts.onInterim((finalText || interim).trim());
    }
  };

  recognition.onerror = (ev) => {
    if (!finished) {
      finished = true;
      opts.onError(ev.error || "no-speech");
    }
  };

  recognition.onend = () => {
    if (!finished) {
      finished = true;
      if (finalText) {
        opts.onFinal(finalText, finalConfidence);
      } else {
        opts.onError("no-speech");
      }
    }
    opts.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    opts.onError("mic_start_failed");
  }

  return () => {
    finished = true;
    try {
      recognition.stop();
    } catch {
      // ignore stop errors
    }
  };
}

/** Synthesize a realistic Indian landline/mobile double-ring tone using Web Audio API. */
export function startRingtone(): () => void {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return () => {};

  const ctx = new AudioCtx();
  let stopped = false;

  const playBurst = (delaySec: number, durationSec: number) => {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = "sine";
    osc2.type = "sine";
    osc1.frequency.value = 440;
    osc2.frequency.value = 480;
    gain.gain.value = 0.08;

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    const start = ctx.currentTime + delaySec;
    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + durationSec);
    osc2.stop(start + durationSec);
  };

  const ringPattern = () => {
    if (stopped) return;
    playBurst(0, 0.42);
    playBurst(0.62, 0.42);
    if ("vibrate" in navigator) {
      navigator.vibrate([220, 140, 220]);
    }
  };

  ringPattern();
  const intervalId = window.setInterval(ringPattern, 2400);

  return () => {
    stopped = true;
    window.clearInterval(intervalId);
    if ("vibrate" in navigator) {
      navigator.vibrate(0);
    }
    ctx.close().catch(() => {});
  };
}

/** Play a soft, minimal 18ms tactile click sound on primary actions. */
let sharedClickCtx: AudioContext | null = null;

export function playSoftClick(): void {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    if (!sharedClickCtx || sharedClickCtx.state === "closed") {
      sharedClickCtx = new AudioCtx();
    }
    if (sharedClickCtx.state === "suspended") {
      void sharedClickCtx.resume();
    }
    const ctx = sharedClickCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(190, ctx.currentTime + 0.022);

    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.024);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.025);
  } catch {
    // ignore audio block
  }
}

/** Play a soft reassuring two-note chime when Sakhi reveals the practice drill. */
export function playCalmChime(): void {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const notes = [523.25, 659.25];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + idx * 0.14);
    osc.stop(ctx.currentTime + idx * 0.14 + 0.46);
  });
  window.setTimeout(() => {
    ctx.close().catch(() => {});
  }, 900);
}
