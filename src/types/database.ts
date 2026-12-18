export type ExplanationStyle = "simple" | "step_by_step" | "real_world" | "visual" | "analogy";
export type Difficulty = "easy" | "medium" | "hard";
export type MasteryStatus = "not_started" | "learning" | "needs_improvement" | "almost_mastered" | "mastered";
export type SessionStatus =
  "diagnosing" | "identifying" | "rebuilding" | "challenging" | "verifying" | "completed" | "abandoned";
export type QuestionPhase = "diagnostic" | "challenge" | "transfer";
export type QuestionType = "multiple_choice" | "short_answer" | "numeric";
export type PatternStatus = "active" | "recurring" | "resolved";
export type ForgettingStatus = "strong" | "reinforce" | "at_risk" | "needs_review";
export type GenomeDimensionKey = "conceptual" | "application" | "retention" | "reasoning" | "consistency";
export type AgeBracket = "13_to_17" | "18_plus";
export type ConsentSource = "signup_email" | "signup_google" | "onboarding" | "settings";

export interface Profile {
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
  created_at: string;
  updated_at: string;
}

export interface MaterialTopic {
  name: string;
  key_points: string[];
}

export interface UploadedMaterial {
  id: string;
  user_id: string;
  file_name: string;
  file_type: string;
  storage_path: string;
  title: string;
  subject: string;
  summary: string;
  topics: MaterialTopic[];
  extracted_content: string;
  extraction_status: "processing" | "ready" | "failed";
  error_message: string;
  created_at: string;
  updated_at: string;
}

export interface Concept {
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

export interface DiagnosisMisconception {
  concept: string;
  description: string;
  evidence: string;
}

export interface DiagnosisPerQuestion {
  index: number;
  correct: boolean;
  note: string;
}

export interface Diagnosis {
  summary: string;
  understood: string[];
  gaps: string[];
  misconceptions: DiagnosisMisconception[];
  per_question: DiagnosisPerQuestion[];
}

export interface LessonStep {
  heading: string;
  body: string;
}

export interface Lesson {
  title: string;
  why: string;
  steps: LessonStep[];
  example: { prompt: string; walkthrough: string };
  analogy: string;
  check: { question: string; answer: string };
  key_points: string[];
}

export interface VerificationResult {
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
  at?: string;
  check?: boolean;
}

export interface LearningSession {
  id: string;
  user_id: string;
  subject: string;
  topic: string;
  concept: string;
  question: string;
  difficulty: Difficulty;
  explanation_style: ExplanationStyle;
  status: SessionStatus;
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
  diagnosis: Diagnosis | null;
  lesson: Lesson | null;
  verification: VerificationResult | null;
  tutor_messages: TutorMessage[];
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  user_id?: string;
  session_id: string;
  phase: QuestionPhase;
  prompt: string;
  type: QuestionType;
  options: string[];
  student_response: string;
  is_correct: boolean | null;
  feedback: string;
  hint: string;
  hints_used: number;
  difficulty: Difficulty;
  concept: string;
  tests?: string;
  explanation?: string;
  time_spent_seconds?: number;
  order_index: number;
  created_at?: string;
}

export interface Misconception {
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

export interface MisconceptionPattern {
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
  status: PatternStatus;
  evidence: PatternEvidence[];
  created_at: string;
  updated_at: string;
}

export interface ExplanationAttempt {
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

export interface GenomeDimension {
  key: GenomeDimensionKey;
  label: string;
  explanation: string;
  basis: string;
  value: number | null;
  sample: number;
  insufficient: boolean;
}

export interface GenomeSummary {
  dimensions: GenomeDimension[];
  evidence: {
    concepts: number;
    sessions: number;
    completedSessions: number;
    answers: number;
    explanations: number;
  };
}

export interface GenomeHistoryPoint {
  at: string;
  label: string;
  conceptual: number | null;
  application: number | null;
  retention: number | null;
  reasoning: number | null;
  consistency: number | null;
}

export interface ForgettingItem {
  id: string;
  name: string;
  subject: string;
  topic: string;
  mastery: number;
  retention: number;
  daysSince: number;
  status: ForgettingStatus;
  verified: boolean;
  attempts: number;
  factors: string[];
}

export interface IntelligencePayload {
  genome: GenomeSummary;
  history: GenomeHistoryPoint[];
  forgetting: ForgettingItem[];
  patterns: MisconceptionPattern[];
  explanations: Array<{
    id: string;
    subject: string;
    concept: string;
    overall: number;
    attempt_number: number;
    created_at: string;
    words: number;
  }>;
  verified: Array<{
    id: string;
    name: string;
    subject: string;
    mastery_score: number;
    attempts: number;
    last_reviewed: string | null;
  }>;
  counts: {
    active: number;
    recurring: number;
    resolved: number;
    verified: number;
    atRisk: number;
    explanations: number;
  };
}

export interface RecommendationItem {
  subject: string;
  concept: string;
  reason: string;
  focus: "weak" | "review" | "extend";
}

export interface RevisionPlanItem {
  subject: string;
  concept: string;
  reason: string;
  priority: number;
}

export interface GradeFeedback {
  correct: boolean;
  feedback: string;
  correct_answer: string;
  explanation: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  full_name: string;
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
