export type ExplanationStyle = "simple" | "step_by_step" | "real_world" | "visual" | "analogy";
export type TutorMode =
  | "eli10"
  | "step_by_step"
  | "real_world"
  | "visual"
  | "socratic"
  | "exam_prep"
  | "challenge_me"
  | "from_zero";
export type UnderstandingState =
  | "unassessed"
  | "understands"
  | "partial"
  | "guessing"
  | "memorised"
  | "misconception"
  | "needs_reexplanation";
export type ExplainMode = "written" | "voice" | "step_by_step" | "diagram";
export type Difficulty = "easy" | "medium" | "hard";
export type MasteryStatus = "not_started" | "learning" | "needs_improvement" | "almost_mastered" | "mastered";
export type SessionStatus =
  | "diagnosing"
  | "identifying"
  | "rebuilding"
  | "challenging"
  | "verifying"
  | "completed"
  | "abandoned";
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

export interface MaterialLabAnalysis {
  content_kind?: "diagram" | "handwritten_notes" | "textbook" | "study_guide" | "mixed";
  diagram?: {
    has_diagram: boolean;
    summary: string;
    labeled_components: Array<{ name: string; role: string }>;
    relationships: string[];
    potential_label_errors: string[];
    component_questions: Array<{ component: string; question: string }>;
  };
  handwritten?: {
    is_handwritten: boolean;
    important_concepts: string[];
    definitions: Array<{ term: string; definition: string }>;
    equations: string[];
    possible_errors: string[];
    missing_explanations: string[];
  };
  sections?: Array<{ label: string; excerpt: string }>;
  analyzed_at?: string;
}

export interface MaterialGeneratedKit {
  flashcards?: Array<{ front: string; back: string; concept: string }>;
  practice_questions?: Array<{
    prompt: string;
    type: "multiple_choice" | "short_answer" | "numeric";
    options: string[];
    hint: string;
    concept: string;
  }>;
  concept_map?: {
    nodes: Array<{ id: string; label: string; summary: string }>;
    edges: Array<{ from: string; to: string; relation: string }>;
  };
  revision_plan?: Array<{ concept: string; priority: number; reason: string }>;
  mock_exam_topics?: string[];
  lesson_outline?: Array<{ heading: string; takeaway: string }>;
  generated_at?: string;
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
  lab_analysis?: MaterialLabAnalysis;
  generated_kits?: MaterialGeneratedKit;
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
  mode?: TutorMode;
  check_question?: string;
  understanding_state?: UnderstandingState;
  understanding_confidence?: "low" | "moderate" | "high";
  understanding_evidence?: string;
  adaptation_note?: string;
  citations?: string[];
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
  mode?: ExplainMode;
  prompt: string;
  response: string;
  accuracy: number;
  reasoning: number;
  application: number;
  completeness?: number;
  clarity: number;
  overall: number;
  strengths: string[];
  correct_reasoning?: string[];
  gaps: string[];
  missing_reasoning: string[];
  incorrect_assumptions: string[];
  suggestions?: string[];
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
  halfLifeDays?: number;
  nextReviewInDays?: number;
  nextReviewDate?: string;
  forecast?: Array<{ day: number; label: string; retention: number }>;
  weakPrerequisites?: Array<{ name: string; mastery: number | null; studied: boolean }>;
}

export interface DailyMemoryMission {
  id: string;
  concept: string;
  subject: string;
  activity: "rebuild" | "explain" | "quick_check" | "verify";
  estimatedMinutes: number;
  retention: number;
  status: ForgettingStatus;
  rationale: string;
  recoveryPrerequisite: string | null;
}

export interface LearningInsight {
  id?: string;
  category:
    | "transfer_gap"
    | "prerequisite_bottleneck"
    | "retention_risk"
    | "reasoning_pattern"
    | "momentum"
    | "synthesis";
  severity: "high" | "medium" | "info";
  title: string;
  explanation: string;
  evidence: string[];
  recommended_action: {
    label: string;
    route: string;
    subject?: string;
    concept?: string;
  };
  related_concepts: string[];
}

export interface IntelligencePayload {
  genome: GenomeSummary;
  history: GenomeHistoryPoint[];
  forgetting: ForgettingItem[];
  missions?: DailyMemoryMission[];
  insights?: LearningInsight[];
  patterns: MisconceptionPattern[];
  explanations: Array<{
    id: string;
    subject: string;
    concept: string;
    mode?: ExplainMode;
    overall: number;
    accuracy?: number;
    reasoning?: number;
    application?: number;
    completeness?: number;
    clarity?: number;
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

export interface KnowledgeGap {
  id: string;
  user_id?: string;
  subject: string;
  concept: string;
  severity: "high" | "medium" | "low";
  confidence: "high" | "moderate" | "exploratory";
  why_identified: string;
  evidence: string[];
  weak_prerequisites: string[];
  blocked_concepts: string[];
  recommended_action: string;
  status: "open" | "addressed" | "dismissed";
  created_at: string;
}

export interface CognitiveObservedMetrics {
  genome: GenomeSummary;
  avgResponseSeconds: number | null;
  rushingRate: number | null;
  guessingSignals: number;
  hintRelianceRate: number | null;
  avgSessionDurationMin: number | null;
  diagnosticAccuracy: number | null;
  transferAccuracy: number | null;
  transferGap: number | null;
  byDifficulty: Array<{ difficulty: Difficulty; attempts: number; accuracy: number | null }>;
  subjectBreakdown: Array<{ subject: string; averageMastery: number; concepts: number }>;
  explanationQuality: {
    count: number;
    avgOverall: number;
    avgAccuracy: number;
    avgReasoning: number;
    avgApplication: number;
    avgClarity: number;
  } | null;
  examAverage: number | null;
  examCount: number;
  tutorSignals: Record<string, number>;
  openPatternsCount: number;
  resolvedPatternsCount: number;
  observedBehaviours: Array<{
    signal: string;
    severity: "watch" | "positive" | "neutral";
    evidence: string;
  }>;
}

export interface CognitiveSynthesis {
  thinking_profile: {
    headline: string;
    observed_summary: string;
    ai_hypotheses: string[];
  };
  strengths: Array<{ title: string; detail: string; evidence: string }>;
  weaknesses: Array<{ title: string; detail: string; evidence: string }>;
  learning_behaviours: Array<{
    pattern: string;
    basis: "observed" | "hypothesis";
    explanation: string;
  }>;
  recommendations: Array<{
    action: string;
    why: string;
    target_concept?: string;
    target_subject?: string;
  }>;
}

export interface CognitiveTwinPayload {
  observed: CognitiveObservedMetrics;
  history: GenomeHistoryPoint[];
  synthesis: CognitiveSynthesis | null;
  generated_at: string | null;
  empty?: boolean;
  disclaimer: string;
}

export interface TutorThread {
  id: string;
  user_id?: string;
  subject: string;
  concept: string;
  mode: TutorMode;
  material_id: string | null;
  latest_understanding: UnderstandingState;
  messages: TutorMessage[];
  created_at: string;
  updated_at: string;
}

export type ExamQuestionType =
  | "mcq"
  | "short_answer"
  | "long_answer"
  | "numerical"
  | "structured"
  | "application";

export interface ExamQuestion {
  id: string;
  number: number;
  topic: string;
  type: ExamQuestionType;
  difficulty: Difficulty;
  marks: number;
  prompt: string;
  options: string[];
  sub_parts?: string[];
}

export interface ExamQuestionResult {
  question_id: string;
  number: number;
  topic: string;
  type: ExamQuestionType;
  difficulty: Difficulty;
  max_marks: number;
  earned_marks: number;
  status: "full" | "partial" | "incorrect" | "unanswered";
  student_response: string;
  time_spent_seconds: number;
  model_answer: string;
  rubric_key_points: string[];
  marking_decision: string;
  reasoning_evaluation: string;
  missing_concepts: string[];
  misconception_detected?: string;
}

export interface ExamReport {
  question_results: ExamQuestionResult[];
  topic_breakdown: Array<{ topic: string; earned: number; max: number; percentage: number; questions: number }>;
  difficulty_breakdown: Array<{
    difficulty: Difficulty;
    earned: number;
    max: number;
    percentage: number;
    questions: number;
  }>;
  knowledge_gaps: string[];
  common_mistakes: string[];
  misconception_patterns: string[];
  time_management_analysis: string;
  revision_priorities: Array<{ topic: string; priority: "high" | "medium" | "low"; reason: string }>;
  readiness_summary: string;
  readiness_band: "early_foundation" | "developing" | "exam_competitive" | "strong_readiness";
  readiness_disclaimer: string;
}

export interface ExamAttempt {
  id: string;
  user_id?: string;
  title: string;
  subject: string;
  topics: string[];
  difficulty: Difficulty;
  duration_minutes: number;
  question_types: ExamQuestionType[];
  status: "in_progress" | "completed";
  questions: ExamQuestion[];
  answers: Record<string, { response: string; time_spent_seconds?: number }>;
  report: ExamReport | null;
  overall_score: number | null;
  total_marks: number;
  earned_marks: number;
  time_spent_seconds: number;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}

export interface ArenaStage {
  index: number;
  title: string;
  concept: string;
  prompt: string;
  type: "multiple_choice" | "short_answer" | "numeric";
  options: string[];
  difficulty: Difficulty;
  student_response?: string;
  is_correct?: boolean | null;
  feedback?: string;
  explanation?: string;
}

export interface ArenaRun {
  id: string;
  run_type: "daily_challenge" | "boss_battle" | "subject_mission" | "weekly_challenge";
  title: string;
  subject: string;
  concepts: string[];
  difficulty: Difficulty;
  stages: ArenaStage[];
  current_stage: number;
  status: "active" | "won" | "failed";
  score: number;
  completed_at: string | null;
  created_at: string;
}

export interface ArenaAchievement {
  key: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlocked_at: string | null;
  evidence: string;
}

export interface ArenaStatePayload {
  progress: {
    verified_streak: number;
    longest_streak: number;
    last_verified_date: string | null;
    difficulty_tier: "beginner" | "intermediate" | "advanced" | "mastery";
    bosses_defeated: number;
    daily_completed: number;
    weekly_completed: number;
  };
  achievements: ArenaAchievement[];
  subjectMissions: Array<{
    subject: string;
    mastered: number;
    target: number;
    percent: number;
    nextConcept: string;
  }>;
  runs: ArenaRun[];
}

export interface WhatIfScenario {
  id: string;
  scenario_prompt: string;
  scenario_summary: string;
  assumptions: string[];
  outcomes: Array<{
    label: string;
    metric: string;
    baseline: string;
    projected: string;
    rationale: string;
  }>;
  recommended_actions: Array<{
    title: string;
    detail: string;
    route?: string;
    subject?: string;
    concept?: string;
  }>;
  confidence_level: "low" | "moderate" | "high";
  uncertainty_note: string;
  baseline_snapshot: Record<string, unknown>;
  created_at: string;
}

export interface StudyPlan {
  id: string;
  title: string;
  exam_date: string | null;
  subjects: string[];
  topics: string[];
  daily_minutes: number;
  goals: string;
  strategy_summary: string;
  adaptation_log: Array<{ at: string; trigger: string; summary: string }>;
  active: boolean;
  created_at: string;
}

export interface StudyPlanItem {
  id: string;
  plan_id: string;
  scheduled_date: string;
  subject: string;
  topic: string;
  concept: string;
  activity_type: "learn" | "revise" | "explain" | "exam" | "arena" | "tutor";
  duration_minutes: number;
  priority: number;
  status: "pending" | "completed" | "missed";
  rationale: string;
  sort_order: number;
}

export interface Classroom {
  id: string;
  teacher_id: string;
  name: string;
  subject: string;
  grade_level: string;
  description: string;
  join_code: string;
  created_at: string;
}

export interface ClassroomAssignment {
  id: string;
  classroom_id: string;
  teacher_id: string;
  title: string;
  subject: string;
  topic: string;
  concept: string;
  description: string;
  activity_type: "learn" | "explain" | "exam";
  due_date: string | null;
  created_at: string;
}

export interface ClassroomIntelligence {
  enrolledStudents: number;
  activeStudents: number;
  averageMastery: number | null;
  privacyMode: "anonymized_aggregate";
  smallCohortNotice: string | null;
  masteryDistribution: Array<{ bucket: string; count: number }>;
  misunderstoodConcepts: Array<{
    concept: string;
    averageMastery: number;
    affectedStudents: number;
    strugglingCount: number;
  }>;
  commonMisconceptions: Array<{
    name: string;
    concept: string;
    occurrences: number;
    affectedStudents: number;
  }>;
  conceptsNeedingTeaching: Array<{
    concept: string;
    averageMastery: number;
    affectedStudents: number;
    strugglingCount: number;
  }>;
  progressTrend: Array<{ label: string; averageMastery: number; sessions: number }>;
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
  isDemo?: boolean;
  age_bracket?: AgeBracket | null;
  parental_consent_attested?: boolean;
  parental_consent_attested_at?: string | null;
  guardian_email?: string;
  accepted_terms_version?: string | null;
  accepted_terms_at?: string | null;
  accepted_privacy_version?: string | null;
  accepted_privacy_at?: string | null;
}
