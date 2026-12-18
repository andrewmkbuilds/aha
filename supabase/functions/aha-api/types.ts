export type ExplanationStyle = "simple" | "step_by_step" | "real_world" | "visual" | "analogy";
export type Difficulty = "easy" | "medium" | "hard";
export type MasteryStatus = "not_started" | "learning" | "needs_improvement" | "almost_mastered" | "mastered";
export type AgeBracket = "13_to_17" | "18_plus";
export type ConsentSource = "signup_email" | "signup_google" | "onboarding" | "settings";

export interface ProfileRow {
  id: string;
  first_name: string;
  grade_level: string;
  preferred_subjects: string[];
  explanation_style: ExplanationStyle;
  learning_goals: string;
  onboarded: boolean;
  age_bracket?: AgeBracket | null;
  parental_consent_attested?: boolean;
  parental_consent_attested_at?: string | null;
  guardian_email?: string;
  accepted_terms_version?: string | null;
  accepted_terms_at?: string | null;
  accepted_privacy_version?: string | null;
  accepted_privacy_at?: string | null;
}

export interface UploadedMaterialRow {
  id: string;
  user_id: string;
  file_name: string;
  file_type: string;
  storage_path: string;
  title: string;
  subject: string;
  summary: string;
  topics: Array<{ name: string; key_points: string[] }>;
  extracted_content: string;
  extraction_status: "processing" | "ready" | "failed";
  error_message: string;
  created_at: string;
  updated_at: string;
}

export interface ConceptRow {
  id: string;
  user_id: string;
  subject: string;
  topic: string;
  name: string;
  mastery_score: number;
  mastery_status: MasteryStatus;
  attempts: number;
  last_reviewed: string | null;
  prerequisites: string[];
  summary: string;
  created_at: string;
  updated_at: string;
}

export interface DiagnosisData {
  summary: string;
  understood: string[];
  gaps: string[];
  misconceptions: Array<{ concept: string; description: string; evidence: string }>;
  per_question: Array<{ index: number; correct: boolean; note: string }>;
}

export interface LessonData {
  title: string;
  why: string;
  steps: Array<{ heading: string; body: string }>;
  example: { prompt: string; walkthrough: string };
  analogy: string;
  check: { question: string; answer: string };
  key_points: string[];
}

export interface VerificationData {
  mastery_score: number;
  mastery_status: "learning" | "needs_improvement" | "almost_mastered" | "mastered";
  transfer_correct: boolean;
  evidence: string[];
  remaining_misconceptions: string[];
  next_steps: string[];
  prerequisites: string[];
  summary: string;
}

export interface TutorMessage {
  role: "student" | "aha";
  content: string;
  at: string;
}

export interface LearningSessionRow {
  id: string;
  user_id: string;
  subject: string;
  topic: string;
  concept: string;
  question: string;
  difficulty: Difficulty;
  explanation_style: ExplanationStyle;
  status: string;
  grade_level: string;
  material_id: string | null;
  started_at: string;
  completed_at: string | null;
  duration_seconds: number;
  mastery_score: number;
  mastery_status: string;
  question_count: number;
  correct_count: number;
  hint_count: number;
  diagnosis: DiagnosisData | null;
  lesson: LessonData | null;
  verification: VerificationData | null;
  tutor_messages: TutorMessage[];
  created_at: string;
  updated_at: string;
}

export interface QuestionRow {
  id: string;
  user_id: string;
  session_id: string;
  phase: "diagnostic" | "challenge" | "transfer";
  prompt: string;
  type: "multiple_choice" | "short_answer" | "numeric";
  options: string[];
  student_response: string;
  is_correct: boolean | null;
  feedback: string;
  hint: string;
  hints_used: number;
  difficulty: Difficulty;
  concept: string;
  tests: string;
  explanation: string;
  time_spent_seconds: number;
  order_index: number;
  created_at: string;
}

export interface MisconceptionRow {
  id: string;
  user_id: string;
  session_id: string | null;
  subject: string;
  concept: string;
  description: string;
  evidence: string;
  resolved: boolean;
  resolved_at: string | null;
  created_at: string;
}

export interface PatternEvidence {
  session_id: string;
  quote: string;
  observed_at: string;
}

export interface MisconceptionPatternRow {
  id: string;
  user_id: string;
  name: string;
  key: string;
  description: string;
  reasoning_error: string;
  correct_reasoning: string;
  subject: string;
  concept: string;
  related_concepts: string[];
  prerequisite_gaps: string[];
  frequency: number;
  first_identified: string;
  last_observed: string;
  resolved_at: string | null;
  origin: "diagnosis" | "ai";
  status: "active" | "recurring" | "resolved";
  evidence: PatternEvidence[];
  created_at: string;
  updated_at: string;
}

export interface ExplanationAttemptRow {
  id: string;
  user_id: string;
  subject: string;
  concept: string;
  prompt: string;
  response: string;
  accuracy: number;
  reasoning: number;
  application: number;
  clarity: number;
  overall: number;
  strengths: string[];
  gaps: string[];
  missing_reasoning: string[];
  incorrect_assumptions: string[];
  feedback: string;
  attempt_number: number;
  session_id: string | null;
  evaluated_at: string;
  created_at: string;
}

export interface GenomeSnapshotRow {
  id: string;
  user_id: string;
  captured_at: string;
  trigger: "session" | "explanation";
  conceptual: number | null;
  application: number | null;
  retention: number | null;
  reasoning: number | null;
  consistency: number | null;
  samples: Record<string, number>;
  created_at: string;
}

export interface AttachedFile {
  mimeType: string;
  bytes: Uint8Array;
  fileName: string;
}
