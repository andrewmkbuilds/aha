import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { z } from "zod";
import { AiServiceError } from "./ai.ts";
import { corsHeaders, jsonResponse } from "./cors.ts";
import {
  analyseAndTeach,
  consolidateMisconceptions,
  evaluateExplanation,
  evaluateUnderstanding,
  extractMaterial,
  generateDiagnosticQuestions,
  generateHint,
  generateQuestion,
  generateRecommendations,
  generateRevisionPlan,
  gradeAnswer,
  tutorReply,
} from "./engine.ts";
import {
  computeForgetting,
  computeGenome,
  genomeHistory,
  labelFromDescription,
  slugify,
} from "./intelligence.ts";
import type {
  ConceptRow,
  Difficulty,
  ExplanationAttemptRow,
  ExplanationStyle,
  GenomeSnapshotRow,
  LearningSessionRow,
  MisconceptionPatternRow,
  MisconceptionRow,
  ProfileRow,
  QuestionRow,
  UploadedMaterialRow,
} from "./types.ts";

const STYLES = ["simple", "step_by_step", "real_world", "visual", "analogy"] as const;
const LEVELS = ["easy", "medium", "hard"] as const;
const MAX_CHALLENGES = 3;

class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const norm = (s?: string | null): string => (s || "").trim().toLowerCase();

function nextDifficulty(current: Difficulty, acc: number, count: number): Difficulty {
  const idx = LEVELS.indexOf(current);
  if (count === 0) return current;
  if (acc >= 0.8 && idx < 2) return LEVELS[idx + 1];
  if (acc <= 0.35 && idx > 0) return LEVELS[idx - 1];
  return current;
}

function publicQuestion(q: QuestionRow) {
  return {
    id: q.id,
    session_id: q.session_id,
    phase: q.phase,
    prompt: q.prompt,
    type: q.type,
    options: q.options || [],
    difficulty: q.difficulty,
    concept: q.concept,
    hint: q.hint || "",
    hints_used: q.hints_used || 0,
    student_response: q.student_response || "",
    is_correct: q.is_correct,
    feedback: q.feedback || "",
    tests: q.tests || "",
    explanation: q.explanation || "",
    order_index: q.order_index || 0,
  };
}

function tokens(value: string): Set<string> {
  return new Set(
    (value || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3),
  );
}

function similarNames(a: string, b: string): boolean {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return false;
  let shared = 0;
  A.forEach((word) => {
    if (B.has(word)) shared += 1;
  });
  return shared >= 2;
}

async function authenticate(req: Request): Promise<{
  user: User;
  db: SupabaseClient;
  admin: SupabaseClient;
}> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !anonKey || !serviceKey) {
    throw new HttpError("Supabase environment variables are missing on the server.", 500);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    throw new HttpError("Unauthorized", 401);
  }
  const token = authHeader.slice(7).trim();
  if (!token) throw new HttpError("Unauthorized", 401);

  const db = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) {
    throw new HttpError("Unauthorized", 401);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return { user: data.user, db, admin };
}

async function loadProfile(db: SupabaseClient, userId: string): Promise<ProfileRow> {
  const { data } = await db.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (data) return data as ProfileRow;
  return {
    id: userId,
    first_name: "",
    grade_level: "",
    preferred_subjects: [],
    explanation_style: "simple",
    learning_goals: "",
    onboarded: false,
  };
}

async function listAllUserStoragePaths(admin: SupabaseClient, userId: string): Promise<string[]> {
  if (!userId || userId.includes("/") || userId.includes("..")) {
    throw new HttpError("Invalid user identifier for storage cleanup.", 400);
  }
  const paths: string[] = [];
  const queue: string[] = [userId];
  const limit = 1000;

  while (queue.length > 0) {
    const prefix = queue.shift()!;
    let offset = 0;
    while (true) {
      const { data, error } = await admin.storage.from("study-materials").list(prefix, {
        limit,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
      if (error) {
        throw new HttpError("Could not inspect uploaded storage files for deletion.", 500);
      }
      const entries = data ?? [];
      for (const entry of entries) {
        if (!entry.name) continue;
        const fullPath = `${prefix}/${entry.name}`;
        if (!fullPath.startsWith(`${userId}/`) || fullPath.includes("..")) continue;
        if (entry.id === null) {
          queue.push(fullPath);
        } else {
          paths.push(fullPath);
        }
      }
      if (entries.length < limit) break;
      offset += limit;
    }
  }
  return paths;
}

async function purgeUserStorageAndDomainData(
  db: SupabaseClient,
  admin: SupabaseClient,
  userId: string,
): Promise<number> {
  // Collect both live Storage objects (including orphaned/nested uploads) and any indexed paths.
  const [listedPaths, matsRes] = await Promise.all([
    listAllUserStoragePaths(admin, userId),
    db.from("uploaded_materials").select("storage_path").eq("user_id", userId),
  ]);
  if (matsRes.error) {
    throw new HttpError("Could not read uploaded material records for deletion.", 500);
  }

  const allPaths = new Set<string>(listedPaths);
  for (const row of matsRes.data ?? []) {
    const p = typeof row.storage_path === "string" ? row.storage_path : "";
    if (p && p.startsWith(`${userId}/`) && !p.includes("..")) {
      allPaths.add(p);
    }
  }

  const pathList = [...allPaths];
  const chunkSize = 100;
  for (let i = 0; i < pathList.length; i += chunkSize) {
    const chunk = pathList.slice(i, i + chunkSize);
    const { error: removeErr } = await admin.storage.from("study-materials").remove(chunk);
    if (removeErr) {
      throw new HttpError("Could not delete one or more uploaded files from storage.", 500);
    }
  }

  // Purge every learning domain table cleanly (respecting FK order; answer keys cascade with questions).
  const firstBatch = await Promise.all([
    db.from("questions").delete().eq("user_id", userId),
    db.from("misconceptions").delete().eq("user_id", userId),
    db.from("learning_progress").delete().eq("user_id", userId),
    db.from("explanation_attempts").delete().eq("user_id", userId),
    db.from("misconception_patterns").delete().eq("user_id", userId),
    db.from("genome_snapshots").delete().eq("user_id", userId),
  ]);
  if (firstBatch.some((r) => r.error)) {
    throw new HttpError("Could not delete all learning records. Please try again.", 500);
  }

  const sessionsRes = await db.from("learning_sessions").delete().eq("user_id", userId);
  if (sessionsRes.error) {
    throw new HttpError("Could not delete learning sessions. Please try again.", 500);
  }

  const secondBatch = await Promise.all([
    db.from("concepts").delete().eq("user_id", userId),
    db.from("uploaded_materials").delete().eq("user_id", userId),
  ]);
  if (secondBatch.some((r) => r.error)) {
    throw new HttpError("Could not delete concepts or uploaded material metadata.", 500);
  }

  return pathList.length;
}

async function ownSession(
  db: SupabaseClient,
  userId: string,
  sessionId: string,
): Promise<LearningSessionRow> {
  const { data, error } = await db
    .from("learning_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) throw new HttpError("That session could not be found.", 404);
  return data as LearningSessionRow;
}

async function sessionQuestions(
  db: SupabaseClient,
  userId: string,
  sessionId: string,
): Promise<QuestionRow[]> {
  const { data, error } = await db
    .from("questions")
    .select("*")
    .eq("session_id", sessionId)
    .eq("user_id", userId)
    .order("order_index", { ascending: true })
    .limit(100);
  if (error) throw new HttpError("Could not load session questions.", 500);
  return (data ?? []) as QuestionRow[];
}

async function loadAnswerKeys(admin: SupabaseClient, questionIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (!questionIds.length) return map;
  const { data } = await admin
    .from("question_answer_keys")
    .select("question_id, correct_answer")
    .in("question_id", questionIds);
  for (const row of data ?? []) {
    map.set(row.question_id as string, row.correct_answer as string);
  }
  return map;
}

async function loadIntelligenceInputs(db: SupabaseClient, userId: string) {
  const [conceptsR, sessionsR, questionsR, explanationsR, patternsR, snapshotsR] = await Promise.all([
    db
      .from("concepts")
      .select("*")
      .eq("user_id", userId)
      .order("mastery_score", { ascending: false })
      .limit(200),
    db
      .from("learning_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("questions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(400),
    db
      .from("explanation_attempts")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(60),
    db
      .from("misconception_patterns")
      .select("*")
      .eq("user_id", userId)
      .order("frequency", { ascending: false })
      .limit(100),
    db
      .from("genome_snapshots")
      .select("*")
      .eq("user_id", userId)
      .order("captured_at", { ascending: false })
      .limit(60),
  ]);

  return {
    concepts: (conceptsR.data ?? []) as ConceptRow[],
    sessions: (sessionsR.data ?? []) as LearningSessionRow[],
    questions: (questionsR.data ?? []) as QuestionRow[],
    explanations: (explanationsR.data ?? []) as ExplanationAttemptRow[],
    patterns: (patternsR.data ?? []) as MisconceptionPatternRow[],
    snapshots: (snapshotsR.data ?? []) as GenomeSnapshotRow[],
  };
}

function scoreFields(genome: ReturnType<typeof computeGenome>) {
  const byKey = Object.fromEntries(genome.dimensions.map((d) => [d.key, d.value]));
  return {
    conceptual: typeof byKey.conceptual === "number" ? byKey.conceptual : null,
    application: typeof byKey.application === "number" ? byKey.application : null,
    retention: typeof byKey.retention === "number" ? byKey.retention : null,
    reasoning: typeof byKey.reasoning === "number" ? byKey.reasoning : null,
    consistency: typeof byKey.consistency === "number" ? byKey.consistency : null,
  };
}

function sampleFields(genome: ReturnType<typeof computeGenome>) {
  return Object.fromEntries(genome.dimensions.map((d) => [d.key, d.sample]));
}

async function backfillPatterns(
  db: SupabaseClient,
  userId: string,
  excludeSessionId: string,
): Promise<number> {
  const { data } = await db
    .from("misconceptions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(200);
  const rows = ((data ?? []) as MisconceptionRow[]).filter(
    (m) => m.session_id !== excludeSessionId && m.description,
  );
  if (!rows.length) return 0;

  const groups = new Map<
    string,
    {
      concept: string;
      subject: string;
      description: string;
      name: string;
      frequency: number;
      first: string;
      last: string;
      resolved: boolean;
      evidence: Array<{ session_id: string; quote: string; observed_at: string }>;
    }
  >();

  rows.forEach((m) => {
    const key = `${norm(m.concept)}|${slugify(m.description)}`.slice(0, 180);
    const entry = groups.get(key) ?? {
      concept: m.concept || "General",
      subject: m.subject || "",
      description: m.description,
      name: labelFromDescription(m.description),
      frequency: 0,
      first: m.created_at,
      last: m.created_at,
      resolved: true,
      evidence: [],
    };
    entry.frequency += 1;
    if (new Date(m.created_at) < new Date(entry.first)) entry.first = m.created_at;
    if (new Date(m.created_at) > new Date(entry.last)) entry.last = m.created_at;
    if (!m.resolved) entry.resolved = false;
    if (m.evidence) {
      entry.evidence.push({
        session_id: m.session_id ?? "",
        quote: String(m.evidence).slice(0, 240),
        observed_at: m.created_at,
      });
    }
    groups.set(key, entry);
  });

  const payload = [...groups.values()].slice(0, 40).map((entry) => ({
    user_id: userId,
    name: entry.name,
    key: slugify(entry.name),
    description: entry.description,
    reasoning_error: entry.description,
    correct_reasoning: "",
    subject: entry.subject,
    concept: entry.concept,
    related_concepts: [],
    prerequisite_gaps: [],
    frequency: entry.frequency,
    first_identified: entry.first,
    last_observed: entry.last,
    status: entry.resolved ? "resolved" : entry.frequency >= 2 ? "recurring" : "active",
    resolved_at: entry.resolved ? entry.last : null,
    origin: "diagnosis",
    evidence: entry.evidence.slice(-3),
  }));

  if (!payload.length) return 0;
  await db.from("misconception_patterns").insert(payload);
  return payload.length;
}

/* ------------------------------------------------------------------ */
/* Action Validators                                                   */
/* ------------------------------------------------------------------ */

const startSessionSchema = z.object({
  subject: z.string().min(1).max(80),
  topic: z.string().max(120).optional().default(""),
  concept: z.string().min(2).max(160),
  question: z.string().max(600).optional().default(""),
  difficulty: z.enum(LEVELS).optional().default("medium"),
  explanation_style: z.enum(STYLES).optional().default("simple"),
  material_id: z.string().max(120).optional().default(""),
});

const saveDraftSchema = z.object({
  sessionId: z.string().uuid(),
  questionId: z.string().uuid(),
  response: z.string().max(2000),
  timeSpent: z.number().min(0).max(3600).optional(),
});

const submitDiagnosticsSchema = z.object({
  sessionId: z.string().uuid(),
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        response: z.string().max(2000),
        timeSpent: z.number().min(0).max(3600).optional().default(0),
      }),
    )
    .min(1)
    .max(8),
});

const askTutorSchema = z.object({
  sessionId: z.string().uuid(),
  message: z.string().min(1).max(1200),
});

const sessionIdSchema = z.object({
  sessionId: z.string().uuid(),
});

const submitAnswerSchema = z.object({
  questionId: z.string().uuid(),
  response: z.string().max(2000),
  timeSpent: z.number().min(0).max(7200).optional().default(0),
});

const requestHintSchema = z.object({
  questionId: z.string().uuid(),
});

const processMaterialSchema = z.object({
  storage_path: z.string().min(1).max(500),
  file_name: z.string().min(1).max(200),
  file_type: z.string().max(120).optional().default(""),
  subject: z.string().max(80).optional().default(""),
});

const evaluateExplanationSchema = z.object({
  subject: z.string().min(1).max(80),
  concept: z.string().min(2).max(160),
  response: z.string().min(40).max(6000),
  session_id: z.string().max(120).optional().default(""),
});

const recordConsentSchema = z
  .object({
    terms_version: z.string().trim().min(1).max(80),
    privacy_version: z.string().trim().min(1).max(80),
    age_bracket: z.enum(["13_to_17", "18_plus"]),
    parental_consent_attested: z.boolean().optional().default(false),
    guardian_email: z.string().trim().max(254).optional().default(""),
    source: z
      .enum(["signup_email", "signup_google", "onboarding", "settings"])
      .optional()
      .default("onboarding"),
  })
  .superRefine((val, ctx) => {
    if (val.age_bracket === "13_to_17" && !val.parental_consent_attested) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Parent or legal guardian permission is required for ages 13 to 17.",
        path: ["parental_consent_attested"],
      });
    }
    if (val.guardian_email && !z.string().email().safeParse(val.guardian_email).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid parent or guardian email address, or leave it blank.",
        path: ["guardian_email"],
      });
    }
  });

/* ------------------------------------------------------------------ */
/* Main Handler                                                        */
/* ------------------------------------------------------------------ */

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(req) });
  }

  if (req.method !== "POST") {
    return jsonResponse(req, { error: "Method not allowed" }, 405);
  }

  try {
    const { user, db, admin } = await authenticate(req);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || typeof body.action !== "string") {
      throw new HttpError("Missing action in request body.", 400);
    }

    const action = body.action as string;
    const rawData = body.data ?? {};

    switch (action) {
      case "startSession": {
        const data = startSessionSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);

        let material: UploadedMaterialRow | null = null;
        if (data.material_id) {
          const { data: mat } = await db
            .from("uploaded_materials")
            .select("*")
            .eq("id", data.material_id)
            .eq("user_id", user.id)
            .maybeSingle();
          material = (mat as UploadedMaterialRow | null) ?? null;
        }

        const { questions } = await generateDiagnosticQuestions({
          subject: data.subject,
          concept: data.concept,
          question: data.question,
          difficulty: data.difficulty,
          grade: profile.grade_level,
          material,
        });

        if (!questions.length) {
          throw new HttpError(
            "AHA could not build diagnostic questions for that concept. Try rephrasing it.",
            502,
          );
        }

        const { data: session, error: sessionErr } = await db
          .from("learning_sessions")
          .insert({
            user_id: user.id,
            subject: data.subject,
            topic: data.topic,
            concept: data.concept,
            question: data.question,
            difficulty: data.difficulty,
            explanation_style: data.explanation_style as ExplanationStyle,
            status: "diagnosing",
            grade_level: profile.grade_level || "",
            material_id: material ? material.id : null,
            started_at: new Date().toISOString(),
            question_count: 0,
            correct_count: 0,
            hint_count: 0,
            tutor_messages: [],
          })
          .select("*")
          .single();

        if (sessionErr || !session) {
          throw new HttpError("AHA could not create that learning session.", 500);
        }

        const { data: createdQuestions, error: qErr } = await db
          .from("questions")
          .insert(
            questions.map((q, i) => ({
              user_id: user.id,
              session_id: session.id,
              phase: "diagnostic",
              prompt: q.prompt,
              type: q.type,
              options: q.options,
              difficulty: q.difficulty,
              concept: data.concept,
              tests: q.tests,
              order_index: i,
              hints_used: 0,
            })),
          )
          .select("*");

        if (qErr || !createdQuestions?.length) {
          await db.from("learning_sessions").delete().eq("id", session.id).eq("user_id", user.id);
          throw new HttpError("AHA could not save the diagnostic questions. Please try again.", 500);
        }

        const sortedCreated = [...(createdQuestions as QuestionRow[])].sort(
          (a, b) => a.order_index - b.order_index,
        );
        await admin.from("question_answer_keys").insert(
          sortedCreated.map((row, idx) => ({
            question_id: row.id,
            correct_answer: questions[idx]?.answer ?? "",
          })),
        );

        return jsonResponse(req, { session, questions: sortedCreated.map(publicQuestion) });
      }

      case "saveDiagnosticDraft": {
        const data = saveDraftSchema.parse(rawData);
        await ownSession(db, user.id, data.sessionId);

        const patch: Record<string, unknown> = { student_response: data.response };
        if (typeof data.timeSpent === "number") patch.time_spent_seconds = data.timeSpent;

        const { error } = await db
          .from("questions")
          .update(patch)
          .eq("id", data.questionId)
          .eq("session_id", data.sessionId)
          .eq("user_id", user.id);

        if (error) throw new HttpError("That question does not belong to this session.", 404);
        return jsonResponse(req, { ok: true });
      }

      case "submitDiagnostics": {
        const data = submitDiagnosticsSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);
        const session = await ownSession(db, user.id, data.sessionId);
        const questions = (await sessionQuestions(db, user.id, session.id)).filter(
          (q) => q.phase === "diagnostic",
        );
        const answerKeys = await loadAnswerKeys(
          admin,
          questions.map((q) => q.id),
        );

        const pairs = data.answers
          .map((a) => {
            const q = questions.find((x) => x.id === a.questionId);
            if (!q) return null;
            return {
              id: q.id,
              prompt: q.prompt,
              answer: answerKeys.get(q.id) ?? "",
              response: a.response,
              tests: q.tests,
              timeSpent: a.timeSpent || 0,
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x));

        if (!pairs.length) throw new HttpError("Those answers could not be matched to the session.", 400);

        let material: UploadedMaterialRow | null = null;
        if (session.material_id) {
          const { data: mat } = await db
            .from("uploaded_materials")
            .select("*")
            .eq("id", session.material_id)
            .eq("user_id", user.id)
            .maybeSingle();
          material = (mat as UploadedMaterialRow | null) ?? null;
        }

        const result = await analyseAndTeach({
          subject: session.subject,
          concept: session.concept,
          grade: session.grade_level || profile.grade_level,
          style: session.explanation_style,
          difficulty: session.difficulty,
          material,
          pairs,
        });

        await Promise.all(
          pairs.map((p, i) => {
            const mark = result.diagnosis.per_question.find((x) => x.index === i);
            return db
              .from("questions")
              .update({
                student_response: p.response,
                time_spent_seconds: p.timeSpent,
                is_correct: mark ? mark.correct : false,
                feedback: mark ? mark.note : "",
              })
              .eq("id", p.id)
              .eq("user_id", user.id);
          }),
        );

        if (result.diagnosis.misconceptions.length) {
          await db.from("misconceptions").insert(
            result.diagnosis.misconceptions.map((m) => ({
              user_id: user.id,
              session_id: session.id,
              subject: session.subject,
              concept: m.concept || session.concept,
              description: m.description,
              evidence: m.evidence,
              resolved: false,
            })),
          );
        }

        const { data: updated, error: updErr } = await db
          .from("learning_sessions")
          .update({
            status: "rebuilding",
            topic: session.topic || result.topic,
            diagnosis: result.diagnosis,
            lesson: result.lesson,
            question_count: pairs.length,
            correct_count: result.diagnosis.per_question.filter((p) => p.correct).length,
          })
          .eq("id", session.id)
          .eq("user_id", user.id)
          .select("*")
          .single();

        if (updErr || !updated) throw new HttpError("Could not save diagnostic results.", 500);

        return jsonResponse(req, { session: updated, diagnosis: result.diagnosis, lesson: result.lesson });
      }

      case "askTutor": {
        const data = askTutorSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);
        const session = await ownSession(db, user.id, data.sessionId);
        const history = (session.tutor_messages || []).slice(-8);

        const reply = await tutorReply({
          session,
          history,
          message: data.message,
          grade: session.grade_level || profile.grade_level,
        });

        const messages = [
          ...(session.tutor_messages || []),
          { role: "student" as const, content: data.message, at: new Date().toISOString() },
          { role: "aha" as const, content: reply.reply, at: new Date().toISOString() },
        ].slice(-40);

        await db
          .from("learning_sessions")
          .update({ tutor_messages: messages })
          .eq("id", session.id)
          .eq("user_id", user.id);

        return jsonResponse(req, reply);
      }

      case "startChallenges": {
        const data = sessionIdSchema.parse(rawData);
        const session = await ownSession(db, user.id, data.sessionId);
        await db
          .from("learning_sessions")
          .update({ status: "challenging" })
          .eq("id", session.id)
          .eq("user_id", user.id);
        return jsonResponse(req, { ok: true });
      }

      case "nextChallenge": {
        const data = sessionIdSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);
        const session = await ownSession(db, user.id, data.sessionId);
        const all = await sessionQuestions(db, user.id, session.id);
        const challenges = all.filter((q) => q.phase === "challenge");
        const pendingChallenge = challenges.find((q) => q.is_correct === null || q.is_correct === undefined);
        if (pendingChallenge) {
          return jsonResponse(req, {
            question: publicQuestion(pendingChallenge),
            index: challenges.length,
            total: MAX_CHALLENGES,
          });
        }
        const previous = all.map((q) => q.prompt);

        const answeredChallenges = challenges.filter(
          (q) => q.is_correct !== null && q.is_correct !== undefined,
        );
        const acc = answeredChallenges.length
          ? answeredChallenges.filter((q) => q.is_correct).length / answeredChallenges.length
          : 0;
        const difficulty = nextDifficulty(session.difficulty, acc, answeredChallenges.length);

        const generated = await generateQuestion({
          session,
          difficulty,
          previous,
          kind: "challenge",
          grade: session.grade_level || profile.grade_level,
        });

        const { data: created, error: qErr } = await db
          .from("questions")
          .insert({
            user_id: user.id,
            session_id: session.id,
            phase: "challenge",
            prompt: generated.prompt,
            type: generated.type,
            options: generated.options,
            difficulty: generated.difficulty,
            concept: generated.concept_tag || session.concept,
            explanation: generated.explanation,
            hint: generated.hint,
            hints_used: 0,
            order_index: 10 + challenges.length,
          })
          .select("*")
          .single();

        if (qErr || !created) throw new HttpError("Could not save challenge question.", 500);

        await admin.from("question_answer_keys").insert({
          question_id: created.id,
          correct_answer: generated.answer,
        });

        return jsonResponse(req, {
          question: publicQuestion(created as QuestionRow),
          index: challenges.length + 1,
          total: MAX_CHALLENGES,
        });
      }

      case "submitAnswer": {
        const data = submitAnswerSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);
        const { data: question } = await db
          .from("questions")
          .select("*")
          .eq("id", data.questionId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (!question) throw new HttpError("That question could not be found.", 404);
        const qRow = question as QuestionRow;
        const session = await ownSession(db, user.id, qRow.session_id);
        const keys = await loadAnswerKeys(admin, [qRow.id]);

        if (qRow.is_correct !== null && qRow.is_correct !== undefined) {
          return jsonResponse(req, {
            correct: qRow.is_correct,
            feedback: qRow.feedback,
            correct_answer: keys.get(qRow.id) ?? "",
            explanation: qRow.explanation,
            alreadyAnswered: true,
          });
        }

        const grade = await gradeAnswer({
          questionPrompt: qRow.prompt,
          correctAnswer: keys.get(qRow.id) ?? "",
          response: data.response,
          concept: qRow.concept || session.concept,
          grade: session.grade_level || profile.grade_level,
        });

        await db
          .from("questions")
          .update({
            student_response: data.response,
            is_correct: grade.correct,
            feedback: grade.feedback,
            explanation: grade.explanation || qRow.explanation,
            time_spent_seconds: data.timeSpent,
          })
          .eq("id", qRow.id)
          .eq("user_id", user.id);

        if (qRow.phase === "challenge") {
          await db
            .from("learning_sessions")
            .update({
              question_count: (session.question_count || 0) + 1,
              correct_count: (session.correct_count || 0) + (grade.correct ? 1 : 0),
            })
            .eq("id", session.id)
            .eq("user_id", user.id);
        }

        if (!grade.correct && grade.misconception) {
          await db.from("misconceptions").insert({
            user_id: user.id,
            session_id: session.id,
            subject: session.subject,
            concept: qRow.concept || session.concept,
            description: grade.misconception,
            evidence: data.response,
            resolved: false,
          });
        }

        return jsonResponse(req, {
          correct: grade.correct,
          feedback: grade.feedback,
          correct_answer: grade.correct_answer,
          explanation: grade.explanation,
        });
      }

      case "requestHint": {
        const data = requestHintSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);
        const { data: question } = await db
          .from("questions")
          .select("*")
          .eq("id", data.questionId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (!question) throw new HttpError("That question could not be found.", 404);
        const qRow = question as QuestionRow;
        const session = await ownSession(db, user.id, qRow.session_id);

        let hintText = qRow.hint;
        if (!hintText) {
          const keys = await loadAnswerKeys(admin, [qRow.id]);
          const generated = await generateHint({
            questionPrompt: qRow.prompt,
            correctAnswer: keys.get(qRow.id) ?? "",
            concept: qRow.concept || session.concept,
            grade: session.grade_level || profile.grade_level,
          });
          hintText = generated.hint;
        }

        if (qRow.hints_used === 0) {
          await db
            .from("questions")
            .update({ hint: hintText, hints_used: (qRow.hints_used || 0) + 1 })
            .eq("id", qRow.id)
            .eq("user_id", user.id);
          await db
            .from("learning_sessions")
            .update({ hint_count: (session.hint_count || 0) + 1 })
            .eq("id", session.id)
            .eq("user_id", user.id);
        }

        return jsonResponse(req, { hint: hintText });
      }

      case "startVerification": {
        const data = sessionIdSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);
        const session = await ownSession(db, user.id, data.sessionId);
        const all = await sessionQuestions(db, user.id, session.id);
        const transfers = all.filter((q) => q.phase === "transfer");
        const existing = transfers.find((q) => !q.student_response) || transfers[transfers.length - 1];

        if (existing) {
          if (session.status !== "verifying") {
            await db
              .from("learning_sessions")
              .update({ status: "verifying" })
              .eq("id", session.id)
              .eq("user_id", user.id);
          }
          return jsonResponse(req, { question: publicQuestion(existing) });
        }

        const generated = await generateQuestion({
          session,
          difficulty: session.difficulty === "hard" ? "hard" : "medium",
          previous: all.map((q) => q.prompt),
          kind: "transfer",
          grade: session.grade_level || profile.grade_level,
        });

        const { data: created, error: qErr } = await db
          .from("questions")
          .insert({
            user_id: user.id,
            session_id: session.id,
            phase: "transfer",
            prompt: generated.prompt,
            type: generated.type,
            options: generated.options,
            difficulty: generated.difficulty,
            concept: generated.concept_tag || session.concept,
            explanation: generated.explanation,
            hint: generated.hint,
            hints_used: 0,
            order_index: 90,
          })
          .select("*")
          .single();

        if (qErr || !created) throw new HttpError("Could not save transfer question.", 500);

        await admin.from("question_answer_keys").insert({
          question_id: created.id,
          correct_answer: generated.answer,
        });

        await db
          .from("learning_sessions")
          .update({ status: "verifying" })
          .eq("id", session.id)
          .eq("user_id", user.id);

        return jsonResponse(req, { question: publicQuestion(created as QuestionRow) });
      }

      case "finishSession": {
        const data = sessionIdSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);
        const session = await ownSession(db, user.id, data.sessionId);

        if (session.status === "completed" && session.verification) {
          return jsonResponse(req, { session, verification: session.verification, alreadyComplete: true });
        }

        const questions = await sessionQuestions(db, user.id, session.id);
        const answerKeys = await loadAnswerKeys(
          admin,
          questions.map((q) => q.id),
        );

        const verification = await evaluateUnderstanding({
          session,
          questions: questions.map((q) => ({ ...q, correct_answer: answerKeys.get(q.id) ?? "" })),
          hintsUsed: session.hint_count || 0,
          grade: session.grade_level || profile.grade_level,
        });

        const now = new Date().toISOString();
        const recorded = questions.reduce((total, q) => total + Math.max(0, q.time_spent_seconds || 0), 0);
        const stamped = Math.round((Date.parse(now) - Date.parse(session.started_at || now)) / 1000) || 0;
        const plausible = stamped > 0 && stamped <= 4 * 3600 ? stamped : 0;
        const duration = Math.min(recorded > 0 ? recorded : plausible, 4 * 3600);

        const { data: subjectConcepts } = await db
          .from("concepts")
          .select("*")
          .eq("user_id", user.id)
          .eq("subject", session.subject)
          .limit(200);

        const wanted = norm(session.concept);
        const previous =
          ((subjectConcepts ?? []) as ConceptRow[]).find((c) => norm(c.name) === wanted) ?? null;

        let concept: ConceptRow | null = null;
        if (previous) {
          const { data: updatedConcept } = await db
            .from("concepts")
            .update({
              topic: previous.topic || session.topic || "",
              mastery_score: verification.mastery_score,
              mastery_status: verification.mastery_status,
              attempts: (previous.attempts || 0) + 1,
              last_reviewed: now,
              prerequisites: verification.prerequisites.length
                ? verification.prerequisites
                : previous.prerequisites || [],
              summary: verification.summary || previous.summary || "",
            })
            .eq("id", previous.id)
            .eq("user_id", user.id)
            .select("*")
            .single();
          concept = updatedConcept as ConceptRow;
        } else {
          const { data: createdConcept } = await db
            .from("concepts")
            .insert({
              user_id: user.id,
              subject: session.subject,
              topic: session.topic || "",
              name: session.concept,
              mastery_score: verification.mastery_score,
              mastery_status: verification.mastery_status,
              attempts: 1,
              last_reviewed: now,
              prerequisites: verification.prerequisites,
              summary: verification.summary,
            })
            .select("*")
            .single();
          concept = createdConcept as ConceptRow;
        }

        await db.from("learning_progress").insert({
          user_id: user.id,
          subject: session.subject,
          concept: session.concept,
          previous_mastery: previous ? Number(previous.mastery_score) || 0 : 0,
          current_mastery: verification.mastery_score,
          session_id: session.id,
          mastery_status: verification.mastery_status,
        });

        if (["mastered", "almost_mastered"].includes(verification.mastery_status)) {
          await db
            .from("misconceptions")
            .update({ resolved: true, resolved_at: now })
            .eq("session_id", session.id)
            .eq("user_id", user.id)
            .eq("resolved", false);
        }

        const { data: updated } = await db
          .from("learning_sessions")
          .update({
            status: "completed",
            completed_at: now,
            duration_seconds: duration,
            mastery_score: verification.mastery_score,
            mastery_status: verification.mastery_status,
            verification,
          })
          .eq("id", session.id)
          .eq("user_id", user.id)
          .select("*")
          .single();

        return jsonResponse(req, { session: updated, verification, concept });
      }

      case "getSessionState": {
        const data = sessionIdSchema.parse(rawData);
        const session = await ownSession(db, user.id, data.sessionId);
        const [questions, misconceptionsRes] = await Promise.all([
          sessionQuestions(db, user.id, session.id),
          db.from("misconceptions").select("*").eq("session_id", session.id).eq("user_id", user.id).limit(20),
        ]);

        return jsonResponse(req, {
          session,
          questions: questions.map(publicQuestion),
          misconceptions: misconceptionsRes.data ?? [],
        });
      }

      case "recommendNext": {
        const profile = await loadProfile(db, user.id);
        const [conceptsRes, sessionsRes, misconceptionsRes] = await Promise.all([
          db
            .from("concepts")
            .select("*")
            .eq("user_id", user.id)
            .order("updated_at", { ascending: false })
            .limit(40),
          db
            .from("learning_sessions")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(10),
          db.from("misconceptions").select("*").eq("user_id", user.id).eq("resolved", false).limit(20),
        ]);

        const concepts = (conceptsRes.data ?? []) as ConceptRow[];
        const sessions = (sessionsRes.data ?? []) as LearningSessionRow[];
        if (!concepts.length) {
          return jsonResponse(req, {
            recommendations: [],
            empty: true,
            subjects: profile.preferred_subjects || [],
          });
        }

        const result = await generateRecommendations({
          profile,
          concepts,
          sessions,
          misconceptions: (misconceptionsRes.data ?? []) as MisconceptionRow[],
        });

        return jsonResponse(req, { ...result, empty: false });
      }

      case "buildRevisionPlan": {
        const profile = await loadProfile(db, user.id);
        const [conceptsRes, misconceptionsRes, wrongRes] = await Promise.all([
          db
            .from("concepts")
            .select("*")
            .eq("user_id", user.id)
            .order("mastery_score", { ascending: true })
            .limit(40),
          db.from("misconceptions").select("*").eq("user_id", user.id).eq("resolved", false).limit(20),
          db
            .from("questions")
            .select("*")
            .eq("user_id", user.id)
            .eq("is_correct", false)
            .order("created_at", { ascending: false })
            .limit(20),
        ]);

        const concepts = (conceptsRes.data ?? []) as ConceptRow[];
        if (!concepts.length) {
          return jsonResponse(req, { items: [], summary: "", empty: true });
        }

        const result = await generateRevisionPlan({
          profile,
          concepts,
          misconceptions: (misconceptionsRes.data ?? []) as MisconceptionRow[],
          mistakes: (wrongRes.data ?? []) as QuestionRow[],
        });

        return jsonResponse(req, { ...result, empty: false });
      }

      case "processMaterial": {
        const data = processMaterialSchema.parse(rawData);
        // Security check: enforce that the storage path belongs strictly to this authenticated user.
        if (!data.storage_path.startsWith(`${user.id}/`) || data.storage_path.includes("..")) {
          throw new HttpError("Forbidden file path.", 403);
        }

        const { data: created, error: createErr } = await db
          .from("uploaded_materials")
          .insert({
            user_id: user.id,
            file_name: data.file_name,
            file_type: data.file_type,
            storage_path: data.storage_path,
            subject: data.subject,
            extraction_status: "processing",
          })
          .select("*")
          .single();

        if (createErr || !created) {
          await admin.storage
            .from("study-materials")
            .remove([data.storage_path])
            .catch(() => {});
          throw new HttpError("Could not register uploaded study material.", 500);
        }

        try {
          const { data: blob, error: dlErr } = await db.storage
            .from("study-materials")
            .download(data.storage_path);
          if (dlErr || !blob) {
            throw new HttpError("Could not download the uploaded file for extraction.", 422);
          }

          const bytes = new Uint8Array(await blob.arrayBuffer());
          const extracted = await extractMaterial({
            bytes,
            mimeType: data.file_type || blob.type || "",
            fileName: data.file_name,
          });

          const { data: material, error: updErr } = await db
            .from("uploaded_materials")
            .update({
              title: extracted.title,
              summary: extracted.summary,
              topics: extracted.topics,
              extracted_content: extracted.extracted_text,
              extraction_status: "ready",
              error_message: "",
            })
            .eq("id", created.id)
            .eq("user_id", user.id)
            .select("*")
            .single();

          if (updErr || !material) throw new HttpError("Could not save extracted study notes.", 500);
          return jsonResponse(req, { material });
        } catch (error) {
          const message =
            error instanceof AiServiceError && [422, 429, 503, 504].includes(error.status)
              ? error.message
              : "We couldn't read that file. Try a PDF or a plain text file.";
          await db
            .from("uploaded_materials")
            .update({ extraction_status: "failed", error_message: message })
            .eq("id", created.id)
            .eq("user_id", user.id);
          throw new HttpError(message, error instanceof AiServiceError ? error.status : 422);
        }
      }

      case "getIntelligence": {
        const inputs = await loadIntelligenceInputs(db, user.id);
        const genome = computeGenome(inputs);
        const forgetting = computeForgetting({ concepts: inputs.concepts, questions: inputs.questions });

        const counts = {
          active: inputs.patterns.filter((p) => p.status === "active").length,
          recurring: inputs.patterns.filter((p) => p.status === "recurring").length,
          resolved: inputs.patterns.filter((p) => p.status === "resolved").length,
          verified: inputs.concepts.filter((c) => c.mastery_status === "mastered").length,
          atRisk: forgetting.filter((f) => f.status === "at_risk" || f.status === "needs_review").length,
          explanations: inputs.explanations.length,
        };

        return jsonResponse(req, {
          genome,
          history: genomeHistory(inputs.snapshots),
          forgetting,
          patterns: inputs.patterns.map((p) => ({
            ...p,
            evidence: (p.evidence || []).slice(-3).map((e) => ({
              ...e,
              quote: (e.quote || "").slice(0, 240),
            })),
          })),
          explanations: inputs.explanations.map((a) => ({
            id: a.id,
            subject: a.subject,
            concept: a.concept,
            overall: Number(a.overall) || 0,
            attempt_number: a.attempt_number,
            created_at: a.created_at,
            words: (a.response || "").trim().split(/\s+/).filter(Boolean).length,
          })),
          verified: inputs.concepts
            .filter((c) => c.mastery_status === "mastered")
            .map((c) => ({
              id: c.id,
              name: c.name,
              subject: c.subject,
              mastery_score: Number(c.mastery_score) || 0,
              attempts: c.attempts || 0,
              last_reviewed: c.last_reviewed,
            })),
          counts,
        });
      }

      case "syncSessionIntelligence": {
        const data = sessionIdSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);
        const session = await ownSession(db, user.id, data.sessionId);
        const inputs = await loadIntelligenceInputs(db, user.id);

        const completedMs = session.completed_at ? Date.parse(session.completed_at) : Number.NaN;
        const hasSnapshotForSession =
          Number.isFinite(completedMs) &&
          inputs.snapshots.some((s) => s.trigger === "session" && Date.parse(s.captured_at) >= completedMs);
        const synced =
          inputs.patterns.some((p) => (p.evidence || []).some((e) => e.session_id === session.id)) ||
          hasSnapshotForSession;

        let created = 0;
        let updated = 0;
        let aiError: string | null = null;

        if (!synced) {
          if (!inputs.patterns.length) {
            const backfilled = await backfillPatterns(db, user.id, session.id);
            if (backfilled) {
              const { data: fresh } = await db
                .from("misconception_patterns")
                .select("*")
                .eq("user_id", user.id)
                .order("frequency", { ascending: false })
                .limit(100);
              inputs.patterns = (fresh ?? []) as MisconceptionPatternRow[];
            }
          }

          const { data: miscRows } = await db
            .from("misconceptions")
            .select("*")
            .eq("session_id", session.id)
            .eq("user_id", user.id)
            .limit(20);
          const rows = (miscRows ?? []) as MisconceptionRow[];
          const wrong = inputs.questions.filter((q) => q.session_id === session.id && q.is_correct === false);

          const observations = rows.map((m) => ({
            concept: m.concept || session.concept,
            quote: (m.evidence || "").trim() || "(no answer recorded)",
            note: m.description || "",
          }));

          wrong.forEach((q) => {
            if (observations.length >= 6) return;
            const resp = (q.student_response || "").trim();
            if (observations.some((o) => o.quote === resp)) return;
            observations.push({
              concept: q.concept || session.concept,
              quote: resp || "(blank answer)",
              note: q.feedback || `Answered "${q.prompt}" incorrectly.`,
            });
          });

          const cleanObs = observations.filter((o) => o.note).slice(0, 6);
          const now = new Date().toISOString();
          let patterns: Array<{
            name: string;
            description: string;
            reasoning_error: string;
            correct_reasoning: string;
            concept: string;
            related_concepts: string[];
            prerequisite_gaps: string[];
            evidence_quote: string;
            origin: "ai" | "diagnosis";
          }> = [];

          if (cleanObs.length) {
            try {
              const res = await consolidateMisconceptions({
                subject: session.subject,
                concept: session.concept,
                grade: session.grade_level || profile.grade_level,
                observations: cleanObs,
                existing: inputs.patterns,
              });
              patterns = res.patterns.map((p) => ({ ...p, origin: "ai" as const }));
            } catch (error) {
              aiError = error instanceof Error ? error.message : "AI analysis is unavailable right now.";
              patterns = cleanObs.map((o) => ({
                name: labelFromDescription(o.note),
                description: o.note,
                reasoning_error: o.note,
                correct_reasoning: "",
                concept: o.concept,
                related_concepts: [],
                prerequisite_gaps: [],
                evidence_quote: o.quote,
                origin: "diagnosis" as const,
              }));
            }

            for (const pattern of patterns) {
              const key = slugify(pattern.name);
              const match =
                inputs.patterns.find((p) => p.key === key) ||
                inputs.patterns.find(
                  (p) => norm(p.concept) === norm(pattern.concept) && similarNames(p.name, pattern.name),
                );

              const evidenceEntry = {
                session_id: session.id,
                quote: (pattern.evidence_quote || "").slice(0, 400),
                observed_at: now,
              };

              if (match) {
                await db
                  .from("misconception_patterns")
                  .update({
                    frequency: (match.frequency || 0) + 1,
                    last_observed: now,
                    status: "recurring",
                    resolved_at: null,
                    description: pattern.description || match.description,
                    reasoning_error: pattern.reasoning_error || match.reasoning_error,
                    correct_reasoning: pattern.correct_reasoning || match.correct_reasoning || "",
                    related_concepts: [
                      ...new Set([...(match.related_concepts || []), ...(pattern.related_concepts || [])]),
                    ].slice(0, 6),
                    prerequisite_gaps: [
                      ...new Set([...(match.prerequisite_gaps || []), ...(pattern.prerequisite_gaps || [])]),
                    ].slice(0, 6),
                    evidence: [...(match.evidence || []), evidenceEntry].slice(-12),
                  })
                  .eq("id", match.id)
                  .eq("user_id", user.id);
                updated += 1;
              } else {
                await db.from("misconception_patterns").insert({
                  user_id: user.id,
                  name: pattern.name,
                  key,
                  description: pattern.description,
                  reasoning_error: pattern.reasoning_error,
                  correct_reasoning: pattern.correct_reasoning,
                  subject: session.subject,
                  concept: pattern.concept || session.concept,
                  related_concepts: pattern.related_concepts || [],
                  prerequisite_gaps: pattern.prerequisite_gaps || [],
                  frequency: 1,
                  first_identified: now,
                  last_observed: now,
                  status: "active",
                  origin: pattern.origin,
                  evidence: [evidenceEntry],
                });
                created += 1;
              }
            }
          }

          if (session.mastery_status === "mastered") {
            const open = inputs.patterns.filter(
              (p) => norm(p.concept) === norm(session.concept) && p.status !== "resolved",
            );
            for (const item of open) {
              const observedNow = patterns.some(
                (p) => slugify(p.name) === item.key || similarNames(p.name, item.name),
              );
              if (!observedNow) {
                await db
                  .from("misconception_patterns")
                  .update({ status: "resolved", resolved_at: now })
                  .eq("id", item.id)
                  .eq("user_id", user.id);
              }
            }
          }
        }

        const genome = computeGenome(inputs);
        if (!synced) {
          await db.from("genome_snapshots").insert({
            user_id: user.id,
            captured_at: new Date().toISOString(),
            trigger: "session",
            ...scoreFields(genome),
            samples: sampleFields(genome),
          });
        }

        return jsonResponse(req, { synced, created, updated, aiError, genome });
      }

      case "evaluateExplanationAttempt": {
        const data = evaluateExplanationSchema.parse(rawData);
        const profile = await loadProfile(db, user.id);

        const evaluation = await evaluateExplanation({
          subject: data.subject,
          concept: data.concept,
          grade: profile.grade_level,
          response: data.response,
        });

        const { count } = await db
          .from("explanation_attempts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("concept", data.concept);

        const attemptNumber = (count ?? 0) + 1;

        const { data: attempt, error: insErr } = await db
          .from("explanation_attempts")
          .insert({
            user_id: user.id,
            subject: data.subject,
            concept: data.concept,
            prompt: `Explain ${data.concept} in your own words, as if teaching a classmate who is stuck.`,
            response: data.response,
            accuracy: evaluation.accuracy,
            reasoning: evaluation.reasoning,
            application: evaluation.application,
            clarity: evaluation.clarity,
            overall: evaluation.overall,
            strengths: evaluation.strengths,
            gaps: evaluation.gaps,
            missing_reasoning: evaluation.missing_reasoning,
            incorrect_assumptions: evaluation.incorrect_assumptions,
            feedback: evaluation.feedback,
            attempt_number: attemptNumber,
            session_id: data.session_id || null,
            evaluated_at: new Date().toISOString(),
          })
          .select("*")
          .single();

        if (insErr || !attempt) throw new HttpError("Could not save explanation attempt.", 500);

        const inputs = await loadIntelligenceInputs(db, user.id);
        const genome = computeGenome(inputs);
        await db.from("genome_snapshots").insert({
          user_id: user.id,
          captured_at: new Date().toISOString(),
          trigger: "explanation",
          ...scoreFields(genome),
          samples: sampleFields(genome),
        });

        return jsonResponse(req, { attempt, genome });
      }

      case "recordConsent": {
        const data = recordConsentSchema.parse(rawData);
        const acceptedAt = new Date().toISOString();
        const isMinor = data.age_bracket === "13_to_17";
        const parentalAttested = isMinor ? Boolean(data.parental_consent_attested) : false;
        const guardianEmail = isMinor ? data.guardian_email : "";

        const { error: logErr } = await db.from("policy_consents").insert({
          user_id: user.id,
          terms_version: data.terms_version,
          privacy_version: data.privacy_version,
          age_bracket: data.age_bracket,
          parental_consent_attested: parentalAttested,
          guardian_email: guardianEmail,
          source: data.source,
          accepted_at: acceptedAt,
        });
        if (logErr) {
          throw new HttpError("Could not record your policy acceptance. Please try again.", 500);
        }

        const { error: profErr } = await db.from("profiles").upsert(
          {
            id: user.id,
            age_bracket: data.age_bracket,
            parental_consent_attested: parentalAttested,
            parental_consent_attested_at: parentalAttested ? acceptedAt : null,
            guardian_email: guardianEmail,
            accepted_terms_version: data.terms_version,
            accepted_terms_at: acceptedAt,
            accepted_privacy_version: data.privacy_version,
            accepted_privacy_at: acceptedAt,
          },
          { onConflict: "id" },
        );
        if (profErr) {
          throw new HttpError("Could not update your profile consent record. Please try again.", 500);
        }

        return jsonResponse(req, { ok: true, accepted_at: acceptedAt });
      }

      case "deleteAllUserData": {
        const deletedStorageFiles = await purgeUserStorageAndDomainData(db, admin, user.id);

        // Reset learning profile fields while keeping the active login account and policy consent audit log.
        const { error: resetErr } = await db
          .from("profiles")
          .update({
            first_name: "",
            grade_level: "",
            preferred_subjects: [],
            explanation_style: "simple",
            learning_goals: "",
            onboarded: false,
          })
          .eq("id", user.id);
        if (resetErr) {
          throw new HttpError("Your learning data was cleared, but we could not reset your profile.", 500);
        }

        return jsonResponse(req, { ok: true, deletedStorageFiles });
      }

      case "deleteAccount": {
        const deletedStorageFiles = await purgeUserStorageAndDomainData(db, admin, user.id);

        const consentRes = await db.from("policy_consents").delete().eq("user_id", user.id);
        if (consentRes.error) {
          throw new HttpError("Could not delete policy consent records for this account.", 500);
        }
        const profileRes = await db.from("profiles").delete().eq("id", user.id);
        if (profileRes.error) {
          throw new HttpError("Could not delete your profile record. Please try again.", 500);
        }

        const { error: deleteUserErr } = await admin.auth.admin.deleteUser(user.id);
        if (deleteUserErr) {
          console.error(`[aha-api] deleteUser failed for account: ${deleteUserErr.message}`);
          throw new HttpError(
            "Your AHA data was removed, but we could not delete your login account. Please contact support.",
            500,
          );
        }

        return jsonResponse(req, { ok: true, deletedStorageFiles });
      }

      default:
        throw new HttpError(`Unknown action: ${action}`, 400);
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonResponse(req, { error: error.issues[0]?.message || "Invalid input provided." }, 400);
    }
    if (error instanceof HttpError || error instanceof AiServiceError) {
      return jsonResponse(req, { error: error.message }, error.status);
    }
    console.error("[aha-api] unhandled error:", error instanceof Error ? error.message : String(error));
    return jsonResponse(req, { error: "An unexpected server error occurred. Please try again." }, 500);
  }
});
