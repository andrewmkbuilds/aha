import { isDemoMode } from "@/lib/demoMode";
import { demoStore } from "@/lib/demoStore";
import { getSupabase } from "@/lib/supabase";
import { matchVisualTemplate, type VisualFeedbackResult, type VisualLessonSpec } from "@/lib/visualEngine";
import type {
  AgeBracket,
  ArenaRun,
  ArenaStatePayload,
  Classroom,
  ClassroomAssignment,
  ClassroomIntelligence,
  CognitiveTwinPayload,
  Concept,
  ConsentSource,
  DailyMemoryMission,
  Diagnosis,
  Difficulty,
  ExamAttempt,
  ExamQuestionType,
  ExplainMode,
  ExplanationAttempt,
  ExplanationStyle,
  GenomeSummary,
  GradeFeedback,
  IntelligencePayload,
  KnowledgeGap,
  LearningInsight,
  LearningSession,
  Lesson,
  MaterialGeneratedKit,
  MaterialLabAnalysis,
  Misconception,
  Question,
  RecommendationItem,
  RevisionPlanItem,
  StudyPlan,
  StudyPlanItem,
  TutorMode,
  TutorThread,
  UnderstandingState,
  UploadedMaterial,
  VerificationResult,
  WhatIfScenario,
} from "@/types/database";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const INTEL_ACTIONS = new Set([
  "getIntelligence",
  "getInsights",
  "discoverKnowledgeGaps",
  "getCognitiveTwin",
  "refreshCognitiveTwin",
  "askTutor",
  "liveTutorTurn",
  "evaluateExplanationAttempt",
  "analyzeMaterialLab",
  "convertMaterialKit",
  "askMaterialSource",
  "generateVisualLesson",
  "evaluateVisualActivity",
  "purgeV2Data",
]);

const STUDIO_ACTIONS = new Set([
  "generateExam",
  "submitExam",
  "getArenaState",
  "startArenaRun",
  "submitArenaAnswer",
  "runWhatIf",
  "generateStudyPlan",
  "adaptStudyPlan",
  "createClassroom",
  "joinClassroom",
  "leaveClassroom",
  "createAssignment",
  "getClassroomIntelligence",
]);

function edgeFnFor(action: string): "aha-api" | "aha-intel" | "aha-studio" {
  if (INTEL_ACTIONS.has(action)) return "aha-intel";
  if (STUDIO_ACTIONS.has(action)) return "aha-studio";
  return "aha-api";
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

  const fnName = edgeFnFor(action);
  const response = await fetch(`${supabaseUrl}/functions/v1/${fnName}`, {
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
    if (isDemoMode()) {
      const id = `ds-demo-${Date.now()}`;
      const now = new Date().toISOString();
      const session: LearningSession = {
        id,
        user_id: "demo-student-maya",
        subject: input.subject,
        topic: input.topic || input.subject,
        concept: input.concept,
        question: input.question || "",
        difficulty: input.difficulty || "medium",
        explanation_style: input.explanation_style || "real_world",
        status: "diagnosing",
        grade_level: "Grade 11",
        material_id: null,
        started_at: now,
        completed_at: null,
        duration_seconds: 0,
        mastery_score: 0,
        mastery_status: "",
        question_count: 0,
        correct_count: 0,
        hint_count: 0,
        diagnosis: null,
        lesson: null,
        verification: null,
        tutor_messages: [],
        created_at: now,
        updated_at: now,
      };
      const questions: Question[] = [
        {
          id: `${id}-q1`,
          session_id: id,
          phase: "diagnostic",
          prompt: `[Demo Sample] Which statement best describes the core mechanism behind ${input.concept}?`,
          type: "multiple_choice",
          options: [
            "It connects an invariant rule to predictable cause-and-effect outcomes",
            "It only applies to memorised textbook numbers",
            "It changes randomly with problem wording",
            "It ignores prerequisite relationships",
          ],
          student_response: "",
          is_correct: null,
          feedback: "",
          hint: "Focus on what stays true even when the scenario changes.",
          hints_used: 0,
          difficulty: "easy",
          concept: input.concept,
          order_index: 0,
        },
        {
          id: `${id}-q2`,
          session_id: id,
          phase: "diagnostic",
          prompt: `[Demo Sample] In one or two sentences, what mistake do learners commonly make when applying ${input.concept}?`,
          type: "short_answer",
          options: [],
          student_response: "",
          is_correct: null,
          feedback: "",
          hint: "Think about which assumption or sign is easy to overlook.",
          hints_used: 0,
          difficulty: "medium",
          concept: input.concept,
          order_index: 1,
        },
      ];
      return Promise.resolve({ session, questions });
    }
    return callEdge<{ session: LearningSession; questions: Question[] }>("startSession", input);
  },

  saveDiagnosticDraft(input: {
    sessionId: string;
    questionId: string;
    response: string;
    timeSpent?: number;
  }) {
    if (isDemoMode()) return Promise.resolve({ ok: true });
    return callEdge<{ ok: boolean }>("saveDiagnosticDraft", input);
  },

  submitDiagnostics(input: {
    sessionId: string;
    answers: Array<{ questionId: string; response: string; timeSpent: number }>;
  }) {
    if (isDemoMode()) {
      const base = demoStore.listSessions()[0];
      const diagnosis: Diagnosis = {
        summary:
          "[Demo Sandbox Diagnosis] You identified the surface pattern, but AHA spotted a subtle gap in justifying why the mechanism holds under edge cases. Sign in for live AI diagnosis.",
        understood: ["Recognises the core relationship in standard setups"],
        gaps: ["Explicit justification under unfamiliar boundary conditions"],
        misconceptions: [
          {
            concept: base.concept,
            description: "Relied on a surface shortcut instead of checking the underlying causal step.",
            evidence: input.answers[0]?.response || "(demo response)",
          },
        ],
        per_question: input.answers.map((_, i) => ({
          index: i,
          correct: i === 0,
          note: i === 0 ? "Good foundation choice." : "Worth tightening the causal 'why' step.",
        })),
      };
      const lesson: Lesson = {
        title: "[Demo Sample] Rebuilding the Core Mechanism",
        why: "Surface shortcuts break the moment a problem changes perspective — let's rebuild from first principles.",
        steps: [
          { heading: "1. Identify what is invariant", body: "Check which physical or mathematical rule stays constant regardless of phrasing." },
          { heading: "2. Separate independent variables", body: "Track each quantity explicitly before substituting numbers." },
          { heading: "3. Test an extreme edge case", body: "Plug in zero or double a parameter to see whether your formula behaves sensibly." },
        ],
        example: {
          prompt: "Worked demo check: verify why checking sign/direction before computing prevents cascading errors.",
          walkthrough: "Write every term with explicit signs first, apply the core principle, then sanity-check magnitude and direction.",
        },
        analogy: "Think of checking assumptions first like verifying which units a map uses before measuring distance.",
        check: {
          question: "Why does checking the underlying rule beat memorising a one-case shortcut?",
          answer: "Because the rule still holds when the context, axis, or wording changes.",
        },
        key_points: ["Verify assumptions before computing", "Test transfer with an unfamiliar twist"],
      };
      return Promise.resolve({
        session: { ...base, id: input.sessionId, status: "rebuilding" as const, diagnosis, lesson },
        diagnosis,
        lesson,
      });
    }
    return callEdge<{ session: LearningSession; diagnosis: Diagnosis; lesson: Lesson }>(
      "submitDiagnostics",
      input,
    );
  },

  askTutor(input: { sessionId: string; message: string; mode?: TutorMode }) {
    if (isDemoMode()) {
      const res = demoStore.liveTutorTurn({ message: input.message, mode: input.mode || "socratic" });
      return Promise.resolve(res.turn);
    }
    return callEdge<{
      reply: string;
      check_question: string;
      understanding_state?: UnderstandingState;
      understanding_confidence?: "low" | "moderate" | "high";
      understanding_evidence?: string;
      adaptation_note?: string;
    }>("askTutor", input);
  },

  startChallenges(input: { sessionId: string }) {
    if (isDemoMode()) return Promise.resolve({ ok: true });
    return callEdge<{ ok: boolean }>("startChallenges", input);
  },

  nextChallenge(input: { sessionId: string }) {
    if (isDemoMode()) {
      return Promise.resolve({
        question: {
          id: `demo-ch-${Date.now()}`,
          session_id: input.sessionId,
          phase: "challenge" as const,
          prompt: "[Demo Sample Challenge] Apply the core principle to solve: if -2(x - 4) = 10, what is x?",
          type: "numeric" as const,
          options: [],
          student_response: "",
          is_correct: null,
          feedback: "",
          hint: "Divide both sides by -2 first, or distribute -2 to BOTH terms inside parentheses.",
          hints_used: 0,
          difficulty: "medium" as const,
          concept: "Linear Equations",
          order_index: 10,
        },
        index: 1,
        total: 1,
      });
    }
    return callEdge<{ question: Question; index: number; total: number }>("nextChallenge", input);
  },

  submitAnswer(input: { questionId: string; response: string; timeSpent?: number }) {
    if (isDemoMode()) {
      const correct = input.response.trim() === "-1" || input.response.trim().length > 15;
      return Promise.resolve({
        correct,
        feedback: correct
          ? "[Demo Sample] Correct reasoning! Sign in for live AI grading on any concept."
          : "[Demo Sample] Double-check the negative sign: -2(x - 4) = 10 gives x - 4 = -5, so x = -1.",
        correct_answer: "-1",
        explanation: "Dividing both sides by -2 keeps the sign clean: x - 4 = -5 ⇒ x = -1.",
      });
    }
    return callEdge<GradeFeedback>("submitAnswer", input);
  },

  requestHint(input: { questionId: string }) {
    if (isDemoMode()) {
      return Promise.resolve({
        hint: "[Demo Hint] Check the sign on every term before isolating the variable.",
      });
    }
    return callEdge<{ hint: string }>("requestHint", input);
  },

  startVerification(input: { sessionId: string }) {
    if (isDemoMode()) {
      return Promise.resolve({
        question: {
          id: `demo-tr-${Date.now()}`,
          session_id: input.sessionId,
          phase: "transfer" as const,
          prompt:
            "[Demo Transfer Check] A temperature drops by 2°C every hour starting from 8°C. Explain or compute after how many hours it reaches -2°C.",
          type: "short_answer" as const,
          options: [],
          student_response: "",
          is_correct: null,
          feedback: "",
          hint: "Set 8 - 2t = -2 and solve for t.",
          hints_used: 0,
          difficulty: "medium" as const,
          concept: "Linear Equations",
          order_index: 90,
        },
      });
    }
    return callEdge<{ question: Question }>("startVerification", input);
  },

  finishSession(input: { sessionId: string }) {
    if (isDemoMode()) {
      const base = demoStore.listSessions()[0];
      const verification: VerificationResult = {
        mastery_score: 86,
        mastery_status: "mastered",
        transfer_correct: true,
        evidence: ["[Demo Sandbox] Completed sample transfer check cleanly. Sign in to persist real mastery."],
        remaining_misconceptions: [],
        next_steps: ["Explore Maya's Neural Map & Cognitive Twin", "Try the timed Exam Simulator"],
        prerequisites: ["Negative Number Operations"],
        summary: "Demo session complete! Sign in to run live AI sessions saved to your private account.",
      };
      return Promise.resolve({
        session: { ...base, id: input.sessionId, status: "completed" as const, mastery_score: 86, mastery_status: "mastered", verification },
        verification,
      });
    }
    return callEdge<{
      session: LearningSession;
      verification: VerificationResult;
      concept?: Concept;
      alreadyComplete?: boolean;
    }>("finishSession", input);
  },

  getSessionState(input: { sessionId: string }) {
    if (isDemoMode()) {
      const session = demoStore.listSessions().find((s) => s.id === input.sessionId) ?? demoStore.listSessions()[0];
      return Promise.resolve({
        session,
        questions: demoStore.listQuestions().filter((q) => q.session_id === session.id),
        misconceptions: demoStore.listMisconceptions().filter((m) => m.session_id === session.id),
      });
    }
    return callEdge<{
      session: LearningSession;
      questions: Question[];
      misconceptions: Misconception[];
    }>("getSessionState", input);
  },

  recommendNext() {
    if (isDemoMode()) return Promise.resolve(demoStore.recommendNext());
    return callEdge<{
      recommendations: RecommendationItem[];
      empty: boolean;
      subjects?: string[];
    }>("recommendNext");
  },

  buildRevisionPlan() {
    if (isDemoMode()) return Promise.resolve(demoStore.buildRevisionPlan());
    return callEdge<{
      items: RevisionPlanItem[];
      summary: string;
      empty: boolean;
    }>("buildRevisionPlan");
  },

  processMaterial(input: { storage_path: string; file_name: string; file_type?: string; subject?: string }) {
    if (isDemoMode()) {
      return Promise.reject(new ApiError("Uploads are disabled in Demo Sandbox. Explore the pre-loaded materials or sign in.", 400));
    }
    return callEdge<{ material: UploadedMaterial }>("processMaterial", input);
  },

  getIntelligence() {
    if (isDemoMode()) return Promise.resolve(demoStore.getIntelligence());
    return callEdge<IntelligencePayload>("getIntelligence");
  },

  syncSessionIntelligence(input: { sessionId: string }) {
    if (isDemoMode()) {
      return Promise.resolve({
        synced: true,
        created: 0,
        updated: 0,
        aiError: null,
        genome: demoStore.getIntelligence().genome,
      });
    }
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
    mode?: ExplainMode;
    session_id?: string;
  }) {
    if (isDemoMode()) return Promise.resolve(demoStore.evaluateExplanation(input));
    return callEdge<{ attempt: ExplanationAttempt; genome: GenomeSummary }>(
      "evaluateExplanationAttempt",
      input,
    );
  },

  /* ---------------- AHA 2.0 Endpoints ---------------- */

  discoverKnowledgeGaps() {
    if (isDemoMode()) return Promise.resolve(demoStore.discoverKnowledgeGaps());
    return callEdge<{ gaps: KnowledgeGap[]; empty: boolean; message?: string }>("discoverKnowledgeGaps");
  },

  getCognitiveTwin() {
    if (isDemoMode()) return Promise.resolve(demoStore.getCognitiveTwin());
    return callEdge<CognitiveTwinPayload>("getCognitiveTwin");
  },

  refreshCognitiveTwin() {
    if (isDemoMode()) return Promise.resolve(demoStore.getCognitiveTwin());
    return callEdge<CognitiveTwinPayload>("refreshCognitiveTwin");
  },

  liveTutorTurn(input: {
    threadId?: string;
    subject?: string;
    concept?: string;
    mode?: TutorMode;
    materialId?: string | null;
    message: string;
  }) {
    if (isDemoMode()) return Promise.resolve(demoStore.liveTutorTurn(input));
    return callEdge<{
      thread: TutorThread;
      turn: {
        understanding_state: UnderstandingState;
        understanding_confidence: "low" | "moderate" | "high";
        understanding_evidence: string;
        adaptation_note: string;
        reply: string;
        check_question: string;
        citations?: string[];
      };
    }>("liveTutorTurn", input);
  },

  analyzeMaterialLab(input: { materialId: string }) {
    if (isDemoMode()) {
      const mat = demoStore.listMaterials().find((m) => m.id === input.materialId) ?? demoStore.listMaterials()[0];
      return Promise.resolve({ material: mat, lab_analysis: mat.lab_analysis ?? {} });
    }
    return callEdge<{ material: UploadedMaterial; lab_analysis: MaterialLabAnalysis }>("analyzeMaterialLab", input);
  },

  convertMaterialKit(input: { materialId: string }) {
    if (isDemoMode()) {
      const mat = demoStore.listMaterials().find((m) => m.id === input.materialId) ?? demoStore.listMaterials()[0];
      const fallbackKit = demoStore.listMaterials()[0].generated_kits ?? {};
      const kit = mat.generated_kits?.flashcards?.length ? mat.generated_kits : fallbackKit;
      return Promise.resolve({ material: { ...mat, generated_kits: kit }, kit });
    }
    return callEdge<{ material: UploadedMaterial; kit: MaterialGeneratedKit }>("convertMaterialKit", input);
  },

  askMaterialSource(input: { materialId: string; question: string }) {
    if (isDemoMode()) return Promise.resolve(demoStore.askMaterialSource(input.materialId, input.question));
    return callEdge<{
      answer: string;
      covered_in_source: boolean;
      citations: Array<{ section: string; quote: string }>;
      follow_up_question: string;
    }>("askMaterialSource", input);
  },

  generateExam(input: {
    subject: string;
    topics: string[];
    difficulty: Difficulty;
    questionCount: number;
    durationMinutes: number;
    questionTypes: ExamQuestionType[];
    materialId?: string | null;
  }) {
    if (isDemoMode()) return Promise.resolve(demoStore.generateExam(input));
    return callEdge<{ exam: ExamAttempt }>("generateExam", input);
  },

  submitExam(input: {
    examId: string;
    timeSpentSeconds: number;
    answers: Record<string, { response: string; time_spent_seconds?: number }>;
  }) {
    if (isDemoMode()) return Promise.resolve(demoStore.submitExam(input));
    return callEdge<{ exam: ExamAttempt; alreadyCompleted?: boolean }>("submitExam", input);
  },

  getArenaState() {
    if (isDemoMode()) return Promise.resolve(demoStore.getArenaState());
    return callEdge<ArenaStatePayload>("getArenaState");
  },

  startArenaRun(input: {
    runType: ArenaRun["run_type"];
    subject?: string;
    concepts?: string[];
    difficulty?: Difficulty;
  }) {
    if (isDemoMode()) return Promise.resolve(demoStore.startArenaRun(input));
    return callEdge<{ run: ArenaRun }>("startArenaRun", input);
  },

  submitArenaAnswer(input: { runId: string; stageIndex: number; response: string }) {
    if (isDemoMode()) return Promise.resolve(demoStore.submitArenaAnswer(input.runId, input.stageIndex, input.response));
    return callEdge<{ run: ArenaRun; grade: GradeFeedback }>("submitArenaAnswer", input);
  },

  runWhatIf(input: { scenarioPrompt: string }) {
    if (isDemoMode()) return Promise.resolve(demoStore.runWhatIf(input.scenarioPrompt));
    return callEdge<{ scenario: WhatIfScenario }>("runWhatIf", input);
  },

  generateStudyPlan(input: {
    subjects: string[];
    topics?: string[];
    examDate?: string | null;
    dailyMinutes: number;
    goals?: string;
  }) {
    if (isDemoMode()) {
      return Promise.resolve(demoStore.adaptStudyPlan(`Generated plan for ${input.subjects.join(", ")}`));
    }
    return callEdge<{ plan: StudyPlan; items: StudyPlanItem[] }>("generateStudyPlan", input);
  },

  adaptStudyPlan(input: { planId: string; trigger: string }) {
    if (isDemoMode()) return Promise.resolve(demoStore.adaptStudyPlan(input.trigger));
    return callEdge<{ plan: StudyPlan; items: StudyPlanItem[] }>("adaptStudyPlan", input);
  },

  getInsights() {
    if (isDemoMode()) {
      const intel = demoStore.getIntelligence();
      return Promise.resolve({
        insights: intel.insights ?? [],
        missions: intel.missions ?? [],
        evidenceSummary: { concepts: 12, sessions: 10, exams: 1, explanations: 3, tutorThreads: 1 },
      });
    }
    return callEdge<{
      insights: LearningInsight[];
      missions: DailyMemoryMission[];
      evidenceSummary: {
        concepts: number;
        sessions: number;
        exams: number;
        explanations: number;
        tutorThreads: number;
      };
    }>("getInsights");
  },

  createClassroom(input: { name: string; subject: string; grade_level?: string; description?: string }) {
    if (isDemoMode()) return Promise.resolve(demoStore.createClassroom(input));
    return callEdge<{ classroom: Classroom }>("createClassroom", input);
  },

  joinClassroom(input: { joinCode: string }) {
    if (isDemoMode()) {
      return Promise.reject(new ApiError("Sign in to join a real teacher's classroom.", 400));
    }
    return callEdge<{ joined: boolean; classroom: Pick<Classroom, "id" | "name" | "subject" | "grade_level"> }>(
      "joinClassroom",
      input,
    );
  },

  leaveClassroom(input: { classroomId: string }) {
    if (isDemoMode()) return Promise.resolve({ ok: true });
    return callEdge<{ ok: boolean }>("leaveClassroom", input);
  },

  createAssignment(input: {
    classroomId: string;
    title: string;
    subject: string;
    topic?: string;
    concept: string;
    description?: string;
    activityType?: "learn" | "explain" | "exam";
    dueDate?: string | null;
  }) {
    if (isDemoMode()) return Promise.resolve(demoStore.createAssignment(input));
    return callEdge<{ assignment: ClassroomAssignment }>("createAssignment", input);
  },

  getClassroomIntelligence(input: { classroomId: string }) {
    if (isDemoMode()) return Promise.resolve(demoStore.getClassroomIntelligence(input.classroomId));
    return callEdge<{
      classroom: Classroom;
      assignments: ClassroomAssignment[];
      intelligence: ClassroomIntelligence;
    }>("getClassroomIntelligence", input);
  },

  /* ---------------- Visual Learning Engine ---------------- */

  generateVisualLesson(input: { subject: string; concept: string; question?: string }) {
    if (isDemoMode()) {
      const hit = matchVisualTemplate(input.subject, `${input.concept} ${input.question || ""}`);
      if (hit) return Promise.resolve({ spec: { ...hit, source: "sample" as const } });
      const fallback: VisualLessonSpec = {
        id: `demo-vis-${Date.now()}`,
        templateId: "structured_visual",
        category: "physics",
        subject: input.subject || "Science",
        concept: input.concept,
        title: `[Demo Visual] ${input.concept}`,
        format: "flowchart",
        oneLineHook: "Step through the core mechanism interactively (sign in for custom Live AI visuals).",
        modelNote: "Demo sandbox structured visual — sign in to generate custom live AI visual specifications.",
        source: "sample",
        hotspots: [],
        flowSteps: [
          { id: "d1", badge: "Input", title: "Initial Conditions", caption: `Identify what variables govern ${input.concept} before plugging in values.` },
          { id: "d2", badge: "Mechanism", title: "Causal Interaction", caption: "Trace how changing one variable directly alters the linked outcome." },
          { id: "d3", badge: "Verify", title: "Transfer Test", caption: "Predict an extreme or reversed case to confirm true understanding." },
        ],
        realWorldApps: [`Observed wherever ${input.concept} governs real physical or analytical systems.`],
        guidedPrompts: ["Click each stage card in order, then answer the quick check."],
        miniChallenge: {
          prompt: `What is the best first step when analyzing ${input.concept} visually?`,
          options: [
            "Identify the active variables and causal links before memorizing formulas",
            "Memorize a single worked number example",
            "Ignore boundary conditions",
          ],
          correctIndex: 0,
          explanation: "Visualizing causal links lets you transfer understanding to unfamiliar problems.",
          hint: "Review Stage 1 on the interactive board.",
        },
      };
      return Promise.resolve({ spec: fallback });
    }
    return callEdge<{ spec: VisualLessonSpec }>("generateVisualLesson", input).catch((err) => {
      const hit = matchVisualTemplate(input.subject, `${input.concept} ${input.question || ""}`);
      if (hit) return { spec: { ...hit, source: "sample" as const } };
      throw err;
    });
  },

  evaluateVisualActivity(input: {
    activityType: "whiteboard_sketch" | "drag_drop" | "visual_exam";
    subject: string;
    concept: string;
    studentNotes: string;
    interactionSummary: string;
    sketchDataUrl?: string;
  }) {
    if (isDemoMode()) {
      const hasNotes = input.studentNotes.trim().length >= 18;
      const fb: VisualFeedbackResult = {
        score: hasNotes ? 86 : 68,
        verdict: hasNotes ? "almost" : "needs_review",
        headline: `[Demo Sample Feedback] Visual explanation evaluated for ${input.concept}.`,
        shortTakeaway: hasNotes
          ? "Strong visual model — tighten one causal arrow label to reach 100% transfer readiness."
          : "Good start on the canvas! Add a crisp 1-sentence caption linking your visual arrows to the underlying cause.",
        stepDiffs: [
          {
            stepLabel: "Canvas representation",
            studentValue: input.interactionSummary,
            correctValue: `Clear visual components + directional cause-effect for ${input.concept}`,
            status: "correct",
            note: "Sketching actively engages spatial memory much better than passive rereading.",
          },
          {
            stepLabel: "Causal reasoning caption",
            studentValue: input.studentNotes || "(no caption supplied)",
            correctValue: "Explicit 'because' link explaining why changing an input shifts the output",
            status: hasNotes ? "correct" : "missing",
            note: "Sign in for live multimodal AI vision grading of your exact whiteboard strokes.",
          },
        ],
        source: "sample",
      };
      return Promise.resolve({ feedback: fb });
    }
    return callEdge<{ feedback: VisualFeedbackResult }>("evaluateVisualActivity", input);
  },

  /* ---------------- Consent & Account Deletion ---------------- */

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

  async deleteAllUserData() {
    if (isDemoMode()) return Promise.reject(new ApiError("Demo sandbox data is temporary and resets on exit.", 400));
    await callEdge<{ ok: boolean }>("purgeV2Data").catch(() => {});
    return callEdge<{ ok: boolean; deletedStorageFiles?: number }>("deleteAllUserData");
  },

  deleteAccount() {
    if (isDemoMode()) return Promise.reject(new ApiError("Use Exit Demo to leave Judge Demo mode.", 400));
    return callEdge<{ ok: boolean; deletedStorageFiles?: number }>("deleteAccount");
  },
};
