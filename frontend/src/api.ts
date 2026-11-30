import type {
  AuthUser,
  DashboardData,
  DrillSession,
  FamilyMember,
  GarudaCertificate,
  HealthPayload,
  Profile,
  RealCasesPayload,
  ScamAssessment,
  ScamPattern,
} from "./types";

const TOKEN_KEY = "surakshasakhi_auth_token";

export function getStoredToken(): string {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setStoredToken(token: string): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.detail || err.message || message;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getHealth: () => request<HealthPayload>("/api/health"),

  getRealCases: () => request<RealCasesPayload>("/api/real-cases"),

  signup: (payload: { name: string; identifier: string; password: string }) =>
    request<{ token: string; user: AuthUser; profiles: Profile[] }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier: string; password: string }) =>
    request<{ token: string; user: AuthUser; profiles: Profile[] }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  demoLogin: (profile_id: string) =>
    request<{ token: string; user: AuthUser; profiles: Profile[]; selected_profile_id: string }>(
      "/api/auth/demo-login",
      {
        method: "POST",
        body: JSON.stringify({ profile_id }),
      }
    ),

  me: () => request<{ user: AuthUser; profiles: Profile[] }>("/api/auth/me"),

  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  listProfiles: () => request<{ profiles: Profile[] }>("/api/profiles"),

  parseOnboardingStep: (step: string, utterance: string, current_language: string) =>
    request<{
      understood: boolean;
      field?: string;
      value?: unknown;
      next_prompt?: string;
      retry_prompt_hi?: string;
      retry_prompt_en?: string;
    }>("/api/onboarding/parse-step", {
      method: "POST",
      body: JSON.stringify({ step, utterance, current_language }),
    }),

  createProfile: (payload: {
    name: string;
    phone: string;
    age_group: string;
    literacy_level: string;
    elderly_count: number;
    preferred_language: string;
  }) =>
    request<{ profile: Profile; adaptation: Record<string, unknown> }>("/api/profiles", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  shareAwareness: (profileId: string) =>
    request<{ profile: Profile; certificate: GarudaCertificate }>(
      `/api/profiles/${encodeURIComponent(profileId)}/share-awareness`,
      { method: "POST" }
    ),

  getDashboard: (profileId: string) =>
    request<DashboardData>(`/api/profiles/${encodeURIComponent(profileId)}/dashboard`),

  parseFamilyVoice: (profile_id: string, utterance: string) =>
    request<{
      parsed: {
        name: string;
        relation: string;
        age: number;
        phone: string;
        preferred_language: string;
      };
    }>("/api/family/parse-voice", {
      method: "POST",
      body: JSON.stringify({ profile_id, utterance }),
    }),

  addFamilyMember: (payload: {
    profile_id: string;
    name: string;
    relation: string;
    age: number;
    phone: string;
    preferred_language: string;
  }) =>
    request<{ member: FamilyMember }>("/api/family/members", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getConsentDetails: (token: string) =>
    request<{ consent: FamilyMember & { guardian_name: string } }>(
      `/api/consent/${encodeURIComponent(token)}`
    ),

  confirmConsent: (
    token: string,
    method: "tap_confirm" | "voice_consent" | "whatsapp_link",
    note = ""
  ) =>
    request<{ member: FamilyMember }>(`/api/consent/${encodeURIComponent(token)}/confirm`, {
      method: "POST",
      body: JSON.stringify({ method, note }),
    }),

  startDrill: (payload: {
    profile_id: string;
    member_id?: string | null;
    member_name?: string;
    phone?: string;
    language?: string;
    pattern_id?: string;
    channel: "browser" | "handset" | "twilio";
    bypass_consent_for_self_practice?: boolean;
  }) =>
    request<{
      drill: DrillSession;
      pattern: ScamPattern;
      opening_line: string;
      twilio_result: {
        placed: boolean;
        configured: boolean;
        call_sid?: string;
        message: string;
      } | null;
    }>("/api/drills/start", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getDrillByCode: (code: string) =>
    request<{
      drill: DrillSession;
      pattern: ScamPattern;
      connected_peers: number;
    }>(`/api/drills/by-code/${encodeURIComponent(code)}`),

  answerDrill: (drillId: string) =>
    request<{ drill: DrillSession }>(`/api/drills/${encodeURIComponent(drillId)}/answer`, {
      method: "POST",
    }),

  submitDrillTurn: (
    drillId: string,
    utterance: string,
    action: "speak" | "hangup" | "timeout" = "speak"
  ) =>
    request<{
      drill: DrillSession;
      pattern: ScamPattern;
      reply?: string;
      speaker?: "scammer" | "sakhi";
      schedule_update?: {
        interval_days: number;
        next_level: number;
        new_score: number;
        rationale_en: string;
        rationale_hi: string;
      } | null;
    }>(`/api/drills/${encodeURIComponent(drillId)}/turn`, {
      method: "POST",
      body: JSON.stringify({ utterance, action }),
    }),

  analyzeScam: (payload: {
    profile_id: string;
    utterance: string;
    language: string;
    audio_confidence?: number;
    clarification_answer?: string;
  }) =>
    request<ScamAssessment>("/api/scam-check/analyze", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  transcribeAudio: async (blob: Blob, language: string) => {
    const form = new FormData();
    form.append("file", blob, "voice.webm");
    form.append("language", language);
    const res = await fetch("/api/voice/transcribe", { method: "POST", body: form });
    if (!res.ok) throw new Error("Transcription failed");
    return res.json() as Promise<{ configured: boolean; transcript: string; message: string }>;
  },
};
