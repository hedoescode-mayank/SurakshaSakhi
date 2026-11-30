export type InterfaceMode = "guardian" | "senior" | "balanced";
export type AgeGroup = "young_adult_18_34" | "adult_35_54" | "senior_55_plus";
export type LiteracyLevel = "high_digital" | "moderate" | "voice_first_simple";

export interface AuthUser {
  id: string;
  name: string;
  identifier: string;
  email: string;
  phone: string;
  active_profile_id: string;
  is_demo: boolean;
  created_at: string;
}

export interface Capabilities {
  voice_browser_engine: boolean;
  handset_websocket_calls: boolean;
  gemini_configured: boolean;
  gemini_model: string;
  gemini_status_label: string;
  twilio_configured: boolean;
  twilio_status_label: string;
}

export interface ScamPattern {
  id: string;
  code: string;
  difficulty_level: number;
  title: string;
  title_hi: string;
  category: string;
  caller_persona: string;
  tactics: string[];
  action_steps_hi: string[];
  action_steps_en: string[];
}

export interface HealthPayload {
  status: string;
  service: string;
  capabilities: Capabilities;
  supported_languages: Array<{
    code: string;
    label: string;
    speech_locale: string;
    status: string;
  }>;
  scam_patterns: ScamPattern[];
}

export interface Profile {
  id: string;
  user_id?: string;
  name: string;
  phone: string;
  age_group: AgeGroup;
  literacy_level: LiteracyLevel;
  elderly_count: number;
  preferred_language: string;
  interface_mode: InterfaceMode;
  ui_scale: string;
  voice_guidance: boolean;
  onboarding_summary: string;
  awareness_shared: boolean;
  garuda_cert_code: string;
  is_demo: boolean;
  created_at: string;
}

export interface GarudaCertificate {
  current_level: 0 | 1 | 2 | 3;
  rank_title: string;
  cert_code: string;
  level_1_unlocked: boolean;
  level_2_unlocked: boolean;
  level_3_unlocked: boolean;
  progress: {
    awareness_shared: boolean;
    phones_added: number;
    target_phones: number;
    consented_phones: number;
    total_members: number;
    all_phones_have_sakhi: boolean;
    completed_drills: number;
  };
}

export interface FamilyMember {
  id: string;
  profile_id: string;
  name: string;
  relation: string;
  age: number;
  phone: string;
  preferred_language: string;
  consent_status: "pending" | "granted" | "declined";
  consent_token: string;
  consent_method: string;
  consent_note: string;
  consented_at: string;
  difficulty_level: number;
  immunity_score: number;
  streak: number;
  last_outcome: string;
  next_drill_at: string;
  created_at: string;
}

export interface TranscriptLine {
  speaker: "scammer" | "user" | "sakhi";
  text: string;
  ts: string;
}

export interface DrillSession {
  id: string;
  session_code: string;
  profile_id: string;
  member_id: string | null;
  member_name: string;
  phone: string;
  language: string;
  pattern_id: string;
  difficulty_level: number;
  dummy_code: string;
  channel: "browser" | "handset" | "twilio";
  status: "ringing" | "in_progress" | "completed";
  outcome: "pending" | "passed" | "hesitant" | "failed";
  turn_count: number;
  redaction_triggered: boolean;
  transcript: TranscriptLine[];
  reveal_text: string;
  report_summary: string;
  twilio_call_sid: string;
  started_at: string;
  ended_at: string;
}

export interface MatchedPattern {
  id: string;
  code: string;
  title: string;
  hits: number;
}

export interface ScamAssessment {
  id: string;
  profile_id?: string;
  language: string;
  user_text?: string;
  risk_level: "high" | "medium" | "low" | "uncertain";
  status: "completed" | "needs_clarification" | "speech_not_understood" | "quiet_noise";
  confidence: number;
  matched_patterns: MatchedPattern[];
  clarifying_question: string;
  explanation: string;
  action_steps: string[];
  redaction_triggered: boolean;
  ai_disclaimer: string;
  created_at?: string;
}

export interface DashboardData {
  profile: Profile;
  members: FamilyMember[];
  drills: DrillSession[];
  assessments: ScamAssessment[];
  certificate: GarudaCertificate;
  stats: {
    family_count: number;
    consented_count: number;
    avg_immunity: number;
    completed_drills: number;
    scam_checks_count: number;
  };
}

export interface FraudTypeMeta {
  id: string;
  label: string;
  label_hi: string;
  color: string;
  bg: string;
  prevention: string;
}

export interface StateMapEntry {
  code: string;
  name: string;
  row: number;
  col: number;
  dominant_fraud: string;
  official_metric: string;
  source: string;
  hindi_note: string;
  documented_case_count: number;
}

export interface RealCaseItem {
  id: number;
  title: string;
  city: string;
  state: string;
  fraud_type: string;
  amount: string;
  year: string;
  source: string;
  summary: string;
  prevention: string;
}

export interface RealCasesPayload {
  national_stats: {
    source: string;
    highlights: Array<{ label: string; value: string; detail: string }>;
  };
  fraud_types: FraudTypeMeta[];
  states: StateMapEntry[];
  cases: RealCaseItem[];
  prevention_guide: Array<{ title: string; title_hi: string; detail: string }>;
}
