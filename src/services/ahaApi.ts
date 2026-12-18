import { getSupabase } from "@/lib/supabase";
import type {
  AgeBracket,
  Concept,
  ConsentSource,
  Diagnosis,
  Difficulty,
  ExplanationAttempt,
  ExplanationStyle,
  GenomeSummary,
  GradeFeedback,
  IntelligencePayload,
  LearningSession,
  Lesson,
  Misconception,
  Question,
  RecommendationItem,
  RevisionPlanItem,
  UploadedMaterial,
  VerificationResult,
} from "@/types/database";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function callEdge<TResponse>(action: string, data: Record<string, unknown> = {}): Promise<TResponse> {
  const supabase = getSupabase();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new ApiError("Please sign in to continue.", 401);
  }

  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string).trim().replace(/\/+$/, "");
  const publishableKey = (
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
    ""
  ).trim();

  const response = await fetch(`${supabaseUrl}/functions/v1/aha-api`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      apikey: publishableKey,
    },
    body: JSON.stringify({ action, data }),
  });

  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    const message =
      (typeof payload?.error === "string" && payload.error) ||
      (typeof payload?.message === "string" && payload.message) ||
      "Request failed. Please try again.";
    throw new ApiError(message, response.status);
  }

  return payload as TResponse;
}

export const ahaApi = {
  startSession(input: {
    subject: string;
    topic?: string;
    concept: string;
    question?: string;
    difficulty?: Difficulty;
    explanation_style?: ExplanationStyle;
    material_id?: string;
  }) {
    return callEdge<{ session: LearningSession; questions: Question[] }>("startSession", input);
  },

  saveDiagnosticDraft(input: {
    sessionId: string;
    questionId: string;
    response: string;
    timeSpent?: number;
  }) {
    return callEdge<{ ok: boolean }>("saveDiagnosticDraft", input);
  },

  submitDiagnostics(input: {
    sessionId: string;
    answers: Array<{ questionId: string; response: string; timeSpent: number }>;
  }) {
    return callEdge<{ session: LearningSession; diagnosis: Diagnosis; lesson: Lesson }>(
      "submitDiagnostics",
      input,
    );
  },

  askTutor(input: { sessionId: string; message: string }) {
    return callEdge<{ reply: string; check_question: string }>("askTutor", input);
  },

  startChallenges(input: { sessionId: string }) {
    return callEdge<{ ok: boolean }>("startChallenges", input);
  },

  nextChallenge(input: { sessionId: string }) {
    return callEdge<{ question: Question; index: number; total: number }>("nextChallenge", input);
  },

  submitAnswer(input: { questionId: string; response: string; timeSpent?: number }) {
    return callEdge<GradeFeedback>("submitAnswer", input);
  },

  requestHint(input: { questionId: string }) {
    return callEdge<{ hint: string }>("requestHint", input);
  },

  startVerification(input: { sessionId: string }) {
    return callEdge<{ question: Question }>("startVerification", input);
  },

  finishSession(input: { sessionId: string }) {
    return callEdge<{
      session: LearningSession;
      verification: VerificationResult;
      concept?: Concept;
      alreadyComplete?: boolean;
    }>("finishSession", input);
  },

  getSessionState(input: { sessionId: string }) {
    return callEdge<{
      session: LearningSession;
      questions: Question[];
      misconceptions: Misconception[];
    }>("getSessionState", input);
  },

  recommendNext() {
    return callEdge<{
      recommendations: RecommendationItem[];
      empty: boolean;
      subjects?: string[];
    }>("recommendNext");
  },

  buildRevisionPlan() {
    return callEdge<{
      items: RevisionPlanItem[];
      summary: string;
      empty: boolean;
    }>("buildRevisionPlan");
  },

  processMaterial(input: { storage_path: string; file_name: string; file_type?: string; subject?: string }) {
    return callEdge<{ material: UploadedMaterial }>("processMaterial", input);
  },

  getIntelligence() {
    return callEdge<IntelligencePayload>("getIntelligence");
  },

  syncSessionIntelligence(input: { sessionId: string }) {
    return callEdge<{
      synced: boolean;
      created: number;
      updated: number;
      aiError: string | null;
      genome: GenomeSummary;
    }>("syncSessionIntelligence", input);
  },

  evaluateExplanationAttempt(input: {
    subject: string;
    concept: string;
    response: string;
    session_id?: string;
  }) {
    return callEdge<{ attempt: ExplanationAttempt; genome: GenomeSummary }>(
      "evaluateExplanationAttempt",
      input,
    );
  },

  recordConsent(input: {
    terms_version: string;
    privacy_version: string;
    age_bracket: AgeBracket;
    parental_consent_attested?: boolean;
    guardian_email?: string;
    source?: ConsentSource;
  }) {
    return callEdge<{ ok: boolean; accepted_at: string }>("recordConsent", input);
  },

  deleteAllUserData() {
    return callEdge<{ ok: boolean; deletedStorageFiles?: number }>("deleteAllUserData");
  },

  deleteAccount() {
    return callEdge<{ ok: boolean; deletedStorageFiles?: number }>("deleteAccount");
  },
};
