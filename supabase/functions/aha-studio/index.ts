import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { z } from "zod";
import { AiServiceError, invokeStructuredJSON } from "./ai.ts";
import { corsHeaders, jsonResponse } from "./cors.ts";

class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const str = (v: unknown, d = "") => (typeof v === "string" ? v.trim() : d);
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const round = (n: number) => Math.round(n);
const norm = (s?: string | null) => (s || "").trim().toLowerCase();

function randomJoinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => chars[b % chars.length]).join("");
}

async function authenticate(req: Request): Promise<{ user: User; db: SupabaseClient; admin: SupabaseClient }> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key || !service) throw new HttpError("Server Supabase env missing.", 500);
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) throw new HttpError("Unauthorized", 401);
  const token = auth.slice(7).trim();
  if (!token) throw new HttpError("Unauthorized", 401);
  const db = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) throw new HttpError("Unauthorized", 401);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  return { user: data.user, db, admin };
}

const EXAM_TYPES = ["mcq", "short_answer", "long_answer", "numerical", "structured", "application"] as const;
const LEVELS = ["easy", "medium", "hard"] as const;

const genExamSchema = z.object({
  subject: z.string().min(1).max(80),
  topics: z.array(z.string().min(1).max(120)).min(1).max(8),
  difficulty: z.enum(LEVELS).optional().default("medium"),
  questionCount: z.number().int().min(3).max(12).optional().default(5),
  durationMinutes: z.number().int().min(5).max(180).optional().default(20),
  questionTypes: z.array(z.enum(EXAM_TYPES)).min(1).max(6).optional().default(["mcq", "short_answer", "application"]),
  materialId: z.string().uuid().optional().nullable(),
});

const submitExamSchema = z.object({
  examId: z.string().uuid(),
  timeSpentSeconds: z.number().int().min(0).max(18000).optional().default(0),
  answers: z.record(z.string(), z.object({ response: z.string().max(6000), time_spent_seconds: z.number().min(0).max(7200).optional().default(0) })),
});

const startArenaSchema = z.object({
  runType: z.enum(["daily_challenge", "boss_battle", "subject_mission", "weekly_challenge"]),
  subject: z.string().max(80).optional().default(""),
  concepts: z.array(z.string().max(120)).max(6).optional().default([]),
  difficulty: z.enum(LEVELS).optional().default("medium"),
});

const submitArenaSchema = z.object({
  runId: z.string().uuid(),
  stageIndex: z.number().int().min(0).max(10),
  response: z.string().min(1).max(2000),
});

const whatIfSchema = z.object({ scenarioPrompt: z.string().min(8).max(600) });

const genPlanSchema = z.object({
  subjects: z.array(z.string().min(1).max(80)).min(1).max(6),
  topics: z.array(z.string().max(120)).max(15).optional().default([]),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  dailyMinutes: z.number().int().min(15).max(360).optional().default(45),
  goals: z.string().max(500).optional().default(""),
});

const adaptPlanSchema = z.object({ planId: z.string().uuid(), trigger: z.string().min(3).max(240) });

const createRoomSchema = z.object({
  name: z.string().min(2).max(100),
  subject: z.string().min(1).max(80),
  grade_level: z.string().max(60).optional().default(""),
  description: z.string().max(400).optional().default(""),
});

const joinRoomSchema = z.object({ joinCode: z.string().trim().min(4).max(16) });
const roomIdSchema = z.object({ classroomId: z.string().uuid() });
const createAssignSchema = z.object({
  classroomId: z.string().uuid(),
  title: z.string().min(2).max(140),
  subject: z.string().min(1).max(80),
  topic: z.string().max(120).optional().default(""),
  concept: z.string().min(2).max(160),
  description: z.string().max(600).optional().default(""),
  activityType: z.enum(["learn", "explain", "exam"]).optional().default("learn"),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return jsonResponse(req, { error: "Method not allowed" }, 405);

  try {
    const { user, db, admin } = await authenticate(req);
    const body = await req.json().catch(() => null);
    if (!body || typeof body.action !== "string") throw new HttpError("Missing action.", 400);
    const action = body.action as string;
    const rawData = body.data ?? {};
    const { data: prof } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
    const grade = (prof?.grade_level as string) || "high school";

    switch (action) {
      /* ---------------- Exam Simulator ---------------- */
      case "generateExam": {
        const data = genExamSchema.parse(rawData);
        const prompt = `Author an original ${grade} ${data.subject} practice exam (${data.durationMinutes} min, difficulty: ${data.difficulty}).
Topics: ${data.topics.join(", ")}. Exact question count: ${data.questionCount}. Types allowed: ${data.questionTypes.join(", ")}.
For mcq provide 4 plausible misconception-revealing options. Assign marks (1-2 mcq, 2-3 short/numerical, 4-6 structured/long/application). Never leak answers in prompt. Include model_answer, key_points, partial_credit_rules, common_trap. Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            title: { type: "string" },
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  topic: { type: "string" },
                  type: { type: "string", enum: [...EXAM_TYPES] },
                  difficulty: { type: "string", enum: [...LEVELS] },
                  marks: { type: "number" },
                  prompt: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  sub_parts: { type: "array", items: { type: "string" } },
                  model_answer: { type: "string" },
                  key_points: { type: "array", items: { type: "string" } },
                  partial_credit_rules: { type: "string" },
                  common_trap: { type: "string" },
                },
                required: ["topic", "type", "difficulty", "marks", "prompt", "model_answer", "key_points", "partial_credit_rules", "common_trap"],
              },
            },
          },
          required: ["title", "questions"],
        };
        const raw = await invokeStructuredJSON(prompt, schema);
        // deno-lint-ignore no-explicit-any
        const questions: any[] = [];
        // deno-lint-ignore no-explicit-any
        const rubrics: any[] = [];
        arr(raw.questions).slice(0, data.questionCount).forEach((item, idx) => {
          const q = (item ?? {}) as Record<string, unknown>;
          const promptText = str(q.prompt);
          if (!promptText) return;
          const id = `q${idx + 1}`;
          const opts = arr(q.options).map((o) => str(o)).filter(Boolean).slice(0, 4);
          const rawType = str(q.type);
          const type = (EXAM_TYPES as readonly string[]).includes(rawType) && (rawType !== "mcq" || opts.length >= 2) ? rawType : "short_answer";
          const marks = Math.max(1, Math.min(10, round(num(q.marks, type === "mcq" ? 1 : 3))));
          questions.push({
            id,
            number: idx + 1,
            topic: str(q.topic, data.topics[0] || data.subject),
            type,
            difficulty: (LEVELS as readonly string[]).includes(str(q.difficulty)) ? str(q.difficulty) : data.difficulty,
            marks,
            prompt: promptText,
            options: type === "mcq" ? opts : [],
            sub_parts: arr(q.sub_parts).map((s) => str(s)).filter(Boolean).slice(0, 4),
          });
          rubrics.push({
            question_id: id,
            model_answer: str(q.model_answer),
            key_points: arr(q.key_points).map((k) => str(k)).filter(Boolean).slice(0, 6),
            partial_credit_rules: str(q.partial_credit_rules),
            common_trap: str(q.common_trap),
          });
        });
        if (!questions.length) throw new HttpError("Could not generate exam questions.", 502);
        const totalMarks = questions.reduce((s, q) => s + q.marks, 0);
        const { data: exam, error } = await db
          .from("exam_attempts")
          .insert({
            user_id: user.id,
            title: str(raw.title, `${data.subject} Practice Examination`),
            subject: data.subject,
            topics: data.topics,
            difficulty: data.difficulty,
            duration_minutes: data.durationMinutes,
            question_types: data.questionTypes,
            status: "in_progress",
            questions,
            answers: {},
            total_marks: totalMarks,
            earned_marks: 0,
            started_at: new Date().toISOString(),
          })
          .select("*")
          .single();
        if (error || !exam) throw new HttpError("Could not save exam.", 500);
        await admin.from("exam_answer_keys").insert({ exam_id: exam.id, rubrics });
        return jsonResponse(req, { exam });
      }

      case "submitExam": {
        const data = submitExamSchema.parse(rawData);
        const { data: exam } = await db.from("exam_attempts").select("*").eq("id", data.examId).eq("user_id", user.id).maybeSingle();
        if (!exam) throw new HttpError("Exam not found.", 404);
        if (exam.status === "completed" && exam.report) return jsonResponse(req, { exam, alreadyCompleted: true });
        const { data: keyRow } = await admin.from("exam_answer_keys").select("rubrics").eq("exam_id", exam.id).maybeSingle();
        // deno-lint-ignore no-explicit-any
        const rubrics = (keyRow?.rubrics ?? []) as any[];
        const rMap = new Map(rubrics.map((r) => [r.question_id as string, r]));
        // deno-lint-ignore no-explicit-any
        const qs = (exam.questions ?? []) as any[];
        const bundle = qs
          .map((q) => {
            const r = rMap.get(q.id);
            const a = data.answers[q.id];
            return `ID:${q.id} Topic:${q.topic} Max:${q.marks} Time:${a?.time_spent_seconds ?? 0}s\nPrompt:${q.prompt}\nModel:${r?.model_answer || ""}\nPoints:${(r?.key_points || []).join(";")}\nStudent:"${(a?.response || "").trim() || "(blank)"}"`;
          })
          .join("\n---\n");
        const prompt = `Grade this ${grade} ${exam.subject} exam (${round(data.timeSpentSeconds / 60)}/${exam.duration_minutes} min). Award fair partial marks (0.5 steps), explain marking decisions, identify missing concepts, misconceptions, knowledge gaps, common mistakes, time management, revision priorities, and an evidence-based readiness summary (NEVER call it an official predicted grade).\n${bundle}\nReturn JSON only.`;
        const schema = {
          type: "object",
          properties: {
            question_results: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question_id: { type: "string" },
                  earned_marks: { type: "number" },
                  marking_decision: { type: "string" },
                  reasoning_evaluation: { type: "string" },
                  missing_concepts: { type: "array", items: { type: "string" } },
                  misconception_detected: { type: "string" },
                },
                required: ["question_id", "earned_marks", "marking_decision", "reasoning_evaluation", "missing_concepts"],
              },
            },
            knowledge_gaps: { type: "array", items: { type: "string" } },
            common_mistakes: { type: "array", items: { type: "string" } },
            misconception_patterns: { type: "array", items: { type: "string" } },
            time_management_analysis: { type: "string" },
            revision_priorities: { type: "array", items: { type: "object", properties: { topic: { type: "string" }, priority: { type: "string", enum: ["high", "medium", "low"] }, reason: { type: "string" } }, required: ["topic", "priority", "reason"] } },
            readiness_summary: { type: "string" },
            readiness_band: { type: "string", enum: ["early_foundation", "developing", "exam_competitive", "strong_readiness"] },
          },
          required: ["question_results", "knowledge_gaps", "common_mistakes", "misconception_patterns", "time_management_analysis", "revision_priorities", "readiness_summary", "readiness_band"],
        };
        const raw = await invokeStructuredJSON(prompt, schema);
        const gMap = new Map(arr(raw.question_results).map((x) => [str((x as Record<string, unknown>)?.question_id), (x ?? {}) as Record<string, unknown>]));
        const qResults = qs.map((q) => {
          const g = gMap.get(q.id) ?? {};
          const r = rMap.get(q.id);
          const resp = (data.answers[q.id]?.response || "").trim();
          const earned = resp ? Math.max(0, Math.min(q.marks, round(num(g.earned_marks) * 2) / 2)) : 0;
          return {
            question_id: q.id,
            number: q.number,
            topic: q.topic,
            type: q.type,
            difficulty: q.difficulty,
            max_marks: q.marks,
            earned_marks: earned,
            status: !resp ? "unanswered" : earned >= q.marks ? "full" : earned > 0 ? "partial" : "incorrect",
            student_response: resp,
            time_spent_seconds: data.answers[q.id]?.time_spent_seconds ?? 0,
            model_answer: r?.model_answer ?? "",
            rubric_key_points: r?.key_points ?? [],
            marking_decision: str(g.marking_decision, !resp ? "Unanswered." : ""),
            reasoning_evaluation: str(g.reasoning_evaluation),
            missing_concepts: arr(g.missing_concepts).map((x) => str(x)).filter(Boolean),
            misconception_detected: str(g.misconception_detected),
          };
        });
        const totalMarks = qs.reduce((s, q) => s + q.marks, 0);
        const earnedMarks = Math.round(qResults.reduce((s, q) => s + q.earned_marks, 0) * 10) / 10;
        const overallScore = totalMarks ? round((earnedMarks / totalMarks) * 100) : 0;
        const tAgg = new Map<string, { e: number; m: number; n: number }>();
        qResults.forEach((qr) => {
          const v = tAgg.get(qr.topic) ?? { e: 0, m: 0, n: 0 };
          v.e += qr.earned_marks;
          v.m += qr.max_marks;
          v.n += 1;
          tAgg.set(qr.topic, v);
        });
        const report = {
          question_results: qResults,
          topic_breakdown: [...tAgg.entries()].map(([topic, v]) => ({ topic, earned: Math.round(v.e * 10) / 10, max: v.m, percentage: v.m ? round((v.e / v.m) * 100) : 0, questions: v.n })),
          difficulty_breakdown: [],
          knowledge_gaps: arr(raw.knowledge_gaps).map((x) => str(x)).filter(Boolean).slice(0, 6),
          common_mistakes: arr(raw.common_mistakes).map((x) => str(x)).filter(Boolean).slice(0, 6),
          misconception_patterns: arr(raw.misconception_patterns).map((x) => str(x)).filter(Boolean).slice(0, 6),
          time_management_analysis: str(raw.time_management_analysis),
          revision_priorities: arr(raw.revision_priorities).slice(0, 5),
          readiness_summary: str(raw.readiness_summary),
          readiness_band: str(raw.readiness_band, "developing"),
          readiness_disclaimer: "Evidence-based practice estimate only — not an official predicted exam grade.",
        };
        const { data: updated, error } = await db
          .from("exam_attempts")
          .update({ status: "completed", answers: data.answers, report, overall_score: overallScore, earned_marks: earnedMarks, total_marks: totalMarks, time_spent_seconds: data.timeSpentSeconds, completed_at: new Date().toISOString() })
          .eq("id", exam.id)
          .eq("user_id", user.id)
          .select("*")
          .single();
        if (error || !updated) throw new HttpError("Could not save graded exam.", 500);
        return jsonResponse(req, { exam: updated });
      }

      /* ---------------- Knowledge Arena ---------------- */
      case "getArenaState": {
        const [cRes, pRes, eRes, sRes, progRes, runsRes] = await Promise.all([
          db.from("concepts").select("*").eq("user_id", user.id).limit(100),
          db.from("misconception_patterns").select("*").eq("user_id", user.id).limit(100),
          db.from("explanation_attempts").select("*").eq("user_id", user.id).limit(60),
          db.from("learning_sessions").select("*").eq("user_id", user.id).eq("status", "completed").limit(100),
          db.from("arena_progress").select("*").eq("user_id", user.id).maybeSingle(),
          db.from("arena_runs").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(15),
        ]);
        const concepts = cRes.data ?? [];
        const patterns = pRes.data ?? [];
        const explanations = eRes.data ?? [];
        const sessions = sRes.data ?? [];
        const prog = progRes.data ?? { verified_streak: 0, longest_streak: 0, last_verified_date: null, bosses_defeated: 0, daily_completed: 0, weekly_completed: 0 };
        const mastered = concepts.filter((c) => c.mastery_status === "mastered");
        const tier = mastered.length >= 8 && prog.bosses_defeated >= 2 ? "mastery" : mastered.length >= 4 || prog.bosses_defeated >= 1 ? "advanced" : mastered.length >= 1 || sessions.length >= 2 ? "intermediate" : "beginner";
        const resolved = patterns.filter((p) => p.status === "resolved");
        const days = new Set(sessions.map((s) => String(s.completed_at || s.created_at).slice(0, 10)).filter(Boolean));
        const transfers = sessions.filter((s) => s.verification?.transfer_correct === true);
        const achievements = [
          { key: "first_verified_mastery", title: "First Verified Mastery", description: "Pass an unseen transfer check.", unlocked: mastered.length >= 1, unlocked_at: mastered[0]?.last_reviewed ?? null, evidence: mastered.length ? `${mastered.length} mastered concept(s).` : "Master your first concept." },
          { key: "misconception_resolver", title: "Misconception Resolver", description: "Resolve a diagnosed error pattern.", unlocked: resolved.length >= 1, unlocked_at: resolved[0]?.resolved_at ?? null, evidence: resolved.length ? `${resolved.length} pattern(s) resolved.` : "Resolve an open misconception." },
          { key: "consistent_reviser", title: "Consistent Reviser", description: "Verified sessions on 3+ separate days.", unlocked: days.size >= 3 || prog.verified_streak >= 3, unlocked_at: null, evidence: `${days.size} active day(s) · streak ${prog.verified_streak}.` },
          { key: "transfer_proven", title: "Knowledge Transfer", description: "Pass 3+ unseen transfer verifications.", unlocked: transfers.length >= 3, unlocked_at: null, evidence: `${transfers.length}/3 transfer checks passed.` },
          { key: "explanation_growth", title: "Clarity Breakthrough", description: "Complete 2+ Explain It Back attempts with ≥75 score.", unlocked: explanations.filter((e) => Number(e.overall) >= 75).length >= 2, unlocked_at: null, evidence: `${explanations.length} explanation attempt(s) recorded.` },
          { key: "boss_slayer", title: "Synthesis Challenger", description: "Defeat a multi-stage Boss Battle.", unlocked: prog.bosses_defeated >= 1, unlocked_at: null, evidence: `${prog.bosses_defeated} Boss Battle(s) cleared.` },
        ];
        // deno-lint-ignore no-explicit-any
        const byS = new Map<string, any[]>();
        concepts.forEach((c) => { const xs = byS.get(c.subject) ?? []; xs.push(c); byS.set(c.subject, xs); });
        const subjectMissions = [...byS.entries()].slice(0, 4).map(([subject, xs]) => {
          const m = xs.filter((c) => c.mastery_status === "mastered").length;
          const t = Math.max(3, xs.length);
          const weak = [...xs].sort((a, b) => Number(a.mastery_score) - Number(b.mastery_score))[0];
          return { subject, mastered: m, target: t, percent: Math.min(100, round((m / t) * 100)), nextConcept: weak?.name ?? "" };
        });
        return jsonResponse(req, { progress: { ...prog, difficulty_tier: tier }, achievements, subjectMissions, runs: runsRes.data ?? [] });
      }

      case "startArenaRun": {
        const data = startArenaSchema.parse(rawData);
        const { data: concepts } = await db.from("concepts").select("subject,name,mastery_score").eq("user_id", user.id).order("mastery_score", { ascending: true }).limit(10);
        const subj = data.subject || concepts?.[0]?.subject || "Mathematics";
        const targetConcepts = data.concepts.length ? data.concepts : (concepts ?? []).filter((c) => c.subject === subj).map((c) => c.name as string).slice(0, 3);
        const count = data.runType === "daily_challenge" ? 2 : data.runType === "boss_battle" ? 4 : 3;
        const prompt = `Design a mature, intellectually engaging ${data.runType.replace(/_/g, " ")} (${count} stages) for ${grade} ${subj} targeting: ${targetConcepts.join(", ") || subj} (${data.difficulty}). Return JSON with title and stages (each with title, concept, prompt, type, options, difficulty, answer, explanation).`;
        const schema = {
          type: "object",
          properties: {
            title: { type: "string" },
            stages: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  concept: { type: "string" },
                  prompt: { type: "string" },
                  type: { type: "string", enum: ["multiple_choice", "short_answer", "numeric"] },
                  options: { type: "array", items: { type: "string" } },
                  difficulty: { type: "string", enum: [...LEVELS] },
                  answer: { type: "string" },
                  explanation: { type: "string" },
                },
                required: ["title", "concept", "prompt", "type", "difficulty", "answer", "explanation"],
              },
            },
          },
          required: ["title", "stages"],
        };
        const raw = await invokeStructuredJSON(prompt, schema);
        // deno-lint-ignore no-explicit-any
        const stages: any[] = [];
        // deno-lint-ignore no-explicit-any
        const answers: any[] = [];
        arr(raw.stages).slice(0, count).forEach((item, index) => {
          const s = (item ?? {}) as Record<string, unknown>;
          if (!str(s.prompt) || !str(s.answer)) return;
          const opts = arr(s.options).map((o) => str(o)).filter(Boolean).slice(0, 4);
          const type = str(s.type) === "multiple_choice" && opts.length >= 2 ? "multiple_choice" : str(s.type) === "numeric" ? "numeric" : "short_answer";
          stages.push({ index, title: str(s.title, `Stage ${index + 1}`), concept: str(s.concept, subj), prompt: str(s.prompt), type, options: type === "multiple_choice" ? opts : [], difficulty: str(s.difficulty, data.difficulty) });
          answers.push({ index, answer: str(s.answer), explanation: str(s.explanation) });
        });
        if (!stages.length) throw new HttpError("Could not build Arena run.", 502);
        const { data: run, error } = await db
          .from("arena_runs")
          .insert({ user_id: user.id, run_type: data.runType, title: str(raw.title, `${subj} Challenge`), subject: subj, concepts: targetConcepts.length ? targetConcepts : [subj], difficulty: data.difficulty, stages, current_stage: 0, status: "active", score: 0 })
          .select("*")
          .single();
        if (error || !run) throw new HttpError("Could not save Arena run.", 500);
        await admin.from("arena_answer_keys").insert({ run_id: run.id, answers });
        return jsonResponse(req, { run });
      }

      case "submitArenaAnswer": {
        const data = submitArenaSchema.parse(rawData);
        const { data: run } = await db.from("arena_runs").select("*").eq("id", data.runId).eq("user_id", user.id).maybeSingle();
        if (!run) throw new HttpError("Arena run not found.", 404);
        // deno-lint-ignore no-explicit-any
        const stages = [...((run.stages ?? []) as any[])];
        const stage = stages[data.stageIndex];
        if (!stage) throw new HttpError("Invalid stage.", 400);
        const { data: keyRow } = await admin.from("arena_answer_keys").select("answers").eq("run_id", run.id).maybeSingle();
        // deno-lint-ignore no-explicit-any
        const key = ((keyRow?.answers ?? []) as any[]).find((k) => k.index === data.stageIndex);
        const gradePrompt = `Grade student answer for ${stage.concept}: Question: ${stage.prompt}. Expected: ${key?.answer || ""}. Student: "${data.response}". Return JSON with correct (bool), feedback, correct_answer, explanation.`;
        const gradeRaw = await invokeStructuredJSON(gradePrompt, {
          type: "object",
          properties: { correct: { type: "boolean" }, feedback: { type: "string" }, correct_answer: { type: "string" }, explanation: { type: "string" } },
          required: ["correct", "feedback", "correct_answer", "explanation"],
        });
        const correct = Boolean(gradeRaw.correct);
        stages[data.stageIndex] = { ...stage, student_response: data.response, is_correct: correct, feedback: str(gradeRaw.feedback), explanation: str(gradeRaw.explanation, key?.explanation || "") };
        const doneCount = stages.filter((s) => typeof s.is_correct === "boolean").length;
        const score = round((stages.filter((s) => s.is_correct === true).length / stages.length) * 100);
        const finished = doneCount >= stages.length;
        const status = finished ? (score >= 65 ? "won" : "failed") : "active";
        const now = new Date().toISOString();
        const { data: updated, error } = await db.from("arena_runs").update({ stages, current_stage: Math.min(stages.length - 1, data.stageIndex + 1), status, score, completed_at: finished ? now : null }).eq("id", run.id).eq("user_id", user.id).select("*").single();
        if (error || !updated) throw new HttpError("Could not update Arena run.", 500);
        if (finished && status === "won") {
          const { data: ep } = await db.from("arena_progress").select("*").eq("user_id", user.id).maybeSingle();
          const today = now.slice(0, 10);
          const yest = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
          const streak = ep?.last_verified_date === today ? Math.max(1, Number(ep.verified_streak || 0)) : ep?.last_verified_date === yest ? Number(ep.verified_streak || 0) + 1 : 1;
          await db.from("arena_progress").upsert({ user_id: user.id, verified_streak: streak, longest_streak: Math.max(Number(ep?.longest_streak || 0), streak), last_verified_date: today, bosses_defeated: Number(ep?.bosses_defeated || 0) + (run.run_type === "boss_battle" ? 1 : 0), daily_completed: Number(ep?.daily_completed || 0) + (run.run_type === "daily_challenge" ? 1 : 0), weekly_completed: Number(ep?.weekly_completed || 0) + (run.run_type === "weekly_challenge" ? 1 : 0) }, { onConflict: "user_id" });
        }
        return jsonResponse(req, { run: updated, grade: { correct, feedback: str(gradeRaw.feedback), correct_answer: str(gradeRaw.correct_answer, key?.answer || ""), explanation: str(gradeRaw.explanation) } });
      }

      /* ---------------- What-If Simulator ---------------- */
      case "runWhatIf": {
        const { scenarioPrompt } = whatIfSchema.parse(rawData);
        const [{ data: concepts }, { data: patterns }] = await Promise.all([
          db.from("concepts").select("subject,name,mastery_score,mastery_status").eq("user_id", user.id).limit(20),
          db.from("misconception_patterns").select("concept,name,status").eq("user_id", user.id).neq("status", "resolved").limit(10),
        ]);
        const prompt = `Simulate this hypothetical learning planning scenario for a ${grade} student: "${scenarioPrompt}".
Baseline concepts: ${(concepts ?? []).map((c) => `${c.subject}/${c.name} ${round(Number(c.mastery_score))}% (${c.mastery_status})`).join("; ") || "none yet"}.
Open misconceptions: ${(patterns ?? []).map((p) => `${p.concept}: ${p.name}`).join("; ") || "none"}.
Clearly frame as illustrative planning scenarios with explicit assumptions and uncertainty ranges, NEVER guaranteed predictions. Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            scenario_summary: { type: "string" },
            assumptions: { type: "array", items: { type: "string" } },
            outcomes: { type: "array", items: { type: "object", properties: { label: { type: "string" }, metric: { type: "string" }, baseline: { type: "string" }, projected: { type: "string" }, rationale: { type: "string" } }, required: ["label", "metric", "baseline", "projected", "rationale"] } },
            recommended_actions: { type: "array", items: { type: "object", properties: { title: { type: "string" }, detail: { type: "string" }, route: { type: "string" }, subject: { type: "string" }, concept: { type: "string" } }, required: ["title", "detail"] } },
            confidence_level: { type: "string", enum: ["low", "moderate", "high"] },
            uncertainty_note: { type: "string" },
          },
          required: ["scenario_summary", "assumptions", "outcomes", "recommended_actions", "confidence_level", "uncertainty_note"],
        };
        const sim = await invokeStructuredJSON(prompt, schema);
        const { data: saved, error } = await db
          .from("what_if_scenarios")
          .insert({
            user_id: user.id,
            scenario_prompt: scenarioPrompt,
            scenario_summary: str(sim.scenario_summary),
            assumptions: arr(sim.assumptions).map((x) => str(x)).filter(Boolean).slice(0, 6),
            outcomes: arr(sim.outcomes).slice(0, 5),
            recommended_actions: arr(sim.recommended_actions).slice(0, 4),
            confidence_level: ["low", "moderate", "high"].includes(str(sim.confidence_level)) ? str(sim.confidence_level) : "moderate",
            uncertainty_note: str(sim.uncertainty_note, "Illustrative planning scenario, not a guaranteed outcome."),
            baseline_snapshot: { concepts: (concepts ?? []).length },
          })
          .select("*")
          .single();
        if (error || !saved) throw new HttpError("Could not save simulation.", 500);
        return jsonResponse(req, { scenario: saved });
      }

      /* ---------------- Adaptive AI Study Planner ---------------- */
      case "generateStudyPlan":
      case "adaptStudyPlan": {
        let subjects: string[] = [];
        let topics: string[] = [];
        let examDate: string | null = null;
        let dailyMinutes = 45;
        let goals = "";
        let trigger = "";
        // deno-lint-ignore no-explicit-any
        let existingPlan: any = null;
        if (action === "generateStudyPlan") {
          const d = genPlanSchema.parse(rawData);
          subjects = d.subjects;
          topics = d.topics;
          examDate = d.examDate ?? null;
          dailyMinutes = d.dailyMinutes;
          goals = d.goals;
        } else {
          const d = adaptPlanSchema.parse(rawData);
          const { data: p } = await db.from("study_plans").select("*").eq("id", d.planId).eq("user_id", user.id).maybeSingle();
          if (!p) throw new HttpError("Study plan not found.", 404);
          existingPlan = p;
          subjects = p.subjects;
          topics = p.topics;
          examDate = p.exam_date;
          dailyMinutes = p.daily_minutes;
          goals = p.goals;
          trigger = d.trigger;
        }
        const [{ data: concepts }, { data: patterns }] = await Promise.all([
          db.from("concepts").select("subject,name,mastery_score,mastery_status").eq("user_id", user.id).limit(20),
          db.from("misconception_patterns").select("concept,name,status").eq("user_id", user.id).neq("status", "resolved").limit(8),
        ]);
        const prompt = `Build a 7-day rolling adaptive study schedule (day_offset 0..6, 10-12 tasks) for ${grade}. Subjects: ${subjects.join(",")}. Topics: ${topics.join(",") || "weakest concepts"}. Exam: ${examDate || "none"}. Daily budget: ${dailyMinutes} min. Goals: ${goals}. ${trigger ? `ADAPTATION TRIGGER: ${trigger}.` : ""}
Concepts: ${(concepts ?? []).map((c) => `${c.subject}/${c.name} ${round(Number(c.mastery_score))}%`).join("; ") || "none"}.
Misconceptions: ${(patterns ?? []).map((p) => `${p.concept}: ${p.name}`).join("; ") || "none"}.
Mix activity_type (learn|revise|explain|exam|arena|tutor). Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            title: { type: "string" },
            strategy_summary: { type: "string" },
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  day_offset: { type: "number" },
                  subject: { type: "string" },
                  topic: { type: "string" },
                  concept: { type: "string" },
                  activity_type: { type: "string", enum: ["learn", "revise", "explain", "exam", "arena", "tutor"] },
                  duration_minutes: { type: "number" },
                  priority: { type: "number" },
                  rationale: { type: "string" },
                },
                required: ["day_offset", "subject", "concept", "activity_type", "duration_minutes", "priority", "rationale"],
              },
            },
          },
          required: ["title", "strategy_summary", "items"],
        };
        const gen = await invokeStructuredJSON(prompt, schema);
        const nowMs = Date.now();
        const validActs = ["learn", "revise", "explain", "exam", "arena", "tutor"];
        const builtItems = arr(gen.items).slice(0, 14).map((x, idx) => {
          const i = (x ?? {}) as Record<string, unknown>;
          const off = Math.max(0, Math.min(13, round(num(i.day_offset, idx % 7))));
          const act = str(i.activity_type);
          return {
            user_id: user.id,
            scheduled_date: new Date(nowMs + off * 86_400_000).toISOString().slice(0, 10),
            subject: str(i.subject, subjects[0] || "General"),
            topic: str(i.topic),
            concept: str(i.concept, subjects[0] || "Core topic"),
            activity_type: validActs.includes(act) ? act : "learn",
            duration_minutes: Math.max(10, Math.min(90, round(num(i.duration_minutes, 20)))),
            priority: Math.max(1, Math.min(5, round(num(i.priority, 2)))),
            status: "pending",
            rationale: str(i.rationale),
            sort_order: idx,
          };
        });

        if (existingPlan) {
          const { data: doneItems } = await db.from("study_plan_items").select("*").eq("plan_id", existingPlan.id).eq("user_id", user.id).eq("status", "completed");
          await db.from("study_plan_items").delete().eq("plan_id", existingPlan.id).eq("user_id", user.id).neq("status", "completed");
          const { data: inserted } = await db.from("study_plan_items").insert(builtItems.map((i) => ({ ...i, plan_id: existingPlan.id }))).select("*");
          const log = [...(existingPlan.adaptation_log || []), { at: new Date().toISOString(), trigger, summary: str(gen.strategy_summary) }].slice(-10);
          const { data: updated } = await db.from("study_plans").update({ strategy_summary: str(gen.strategy_summary), adaptation_log: log }).eq("id", existingPlan.id).eq("user_id", user.id).select("*").single();
          return jsonResponse(req, { plan: updated ?? existingPlan, items: [...(doneItems ?? []), ...(inserted ?? [])] });
        }

        await db.from("study_plans").update({ active: false }).eq("user_id", user.id).eq("active", true);
        const { data: plan, error } = await db
          .from("study_plans")
          .insert({
            user_id: user.id,
            title: str(gen.title, `${subjects[0]} Adaptive Plan`),
            exam_date: examDate,
            subjects,
            topics,
            daily_minutes: dailyMinutes,
            goals,
            strategy_summary: str(gen.strategy_summary),
            adaptation_log: [{ at: new Date().toISOString(), trigger: "Initial schedule generated", summary: str(gen.strategy_summary) }],
            active: true,
          })
          .select("*")
          .single();
        if (error || !plan) throw new HttpError("Could not save study plan.", 500);
        const { data: items } = await db.from("study_plan_items").insert(builtItems.map((i) => ({ ...i, plan_id: plan.id }))).select("*");
        return jsonResponse(req, { plan, items: items ?? [] });
      }

      /* ---------------- Teacher Hub (Anonymized Cohort Intelligence) ---------------- */
      case "createClassroom": {
        const data = createRoomSchema.parse(rawData);
        let code = randomJoinCode();
        for (let i = 0; i < 4; i++) {
          const { data: hit } = await admin.from("classrooms").select("id").eq("join_code", code).maybeSingle();
          if (!hit) break;
          code = randomJoinCode();
        }
        const { data: classroom, error } = await db.from("classrooms").insert({ teacher_id: user.id, name: data.name, subject: data.subject, grade_level: data.grade_level, description: data.description, join_code: code }).select("*").single();
        if (error || !classroom) throw new HttpError("Could not create classroom.", 500);
        return jsonResponse(req, { classroom });
      }

      case "joinClassroom": {
        const { joinCode } = joinRoomSchema.parse(rawData);
        const { data: room } = await admin.from("classrooms").select("id,name,subject,grade_level,teacher_id").eq("join_code", joinCode.toUpperCase()).maybeSingle();
        if (!room) throw new HttpError("No classroom matches that join code.", 404);
        if (room.teacher_id === user.id) throw new HttpError("You are the teacher of this classroom.", 400);
        const { error } = await db.from("classroom_members").upsert({ classroom_id: room.id, student_id: user.id }, { onConflict: "classroom_id,student_id" });
        if (error) throw new HttpError("Could not join classroom.", 500);
        return jsonResponse(req, { joined: true, classroom: { id: room.id, name: room.name, subject: room.subject, grade_level: room.grade_level } });
      }

      case "leaveClassroom": {
        const { classroomId } = roomIdSchema.parse(rawData);
        await db.from("classroom_members").delete().eq("classroom_id", classroomId).eq("student_id", user.id);
        return jsonResponse(req, { ok: true });
      }

      case "createAssignment": {
        const data = createAssignSchema.parse(rawData);
        const { data: room } = await db.from("classrooms").select("id").eq("id", data.classroomId).eq("teacher_id", user.id).maybeSingle();
        if (!room) throw new HttpError("Forbidden.", 403);
        const { data: assignment, error } = await db.from("classroom_assignments").insert({ classroom_id: data.classroomId, teacher_id: user.id, title: data.title, subject: data.subject, topic: data.topic, concept: data.concept, description: data.description, activity_type: data.activityType, due_date: data.dueDate ?? null }).select("*").single();
        if (error || !assignment) throw new HttpError("Could not create assignment.", 500);
        return jsonResponse(req, { assignment });
      }

      case "getClassroomIntelligence": {
        const { classroomId } = roomIdSchema.parse(rawData);
        const { data: classroom } = await db.from("classrooms").select("*").eq("id", classroomId).eq("teacher_id", user.id).maybeSingle();
        if (!classroom) throw new HttpError("Classroom not found or access denied.", 403);
        const [{ data: members }, { data: assignments }] = await Promise.all([
          admin.from("classroom_members").select("student_id").eq("classroom_id", classroom.id).limit(500),
          db.from("classroom_assignments").select("*").eq("classroom_id", classroom.id).order("created_at", { ascending: false }).limit(50),
        ]);
        const sids = (members ?? []).map((m) => m.student_id as string);
        if (!sids.length) {
          return jsonResponse(req, {
            classroom,
            assignments: assignments ?? [],
            intelligence: {
              enrolledStudents: 0,
              activeStudents: 0,
              averageMastery: null,
              privacyMode: "anonymized_aggregate",
              smallCohortNotice: "Invite students using the join code to see anonymized class-level understanding.",
              masteryDistribution: [
                { bucket: "Mastered (80–100%)", count: 0 },
                { bucket: "Developing (60–79%)", count: 0 },
                { bucket: "Needs work (40–59%)", count: 0 },
                { bucket: "Struggling (<40%)", count: 0 },
              ],
              misunderstoodConcepts: [],
              commonMisconceptions: [],
              conceptsNeedingTeaching: [],
              progressTrend: [],
            },
          });
        }
        const [cRes, pRes, sRes] = await Promise.all([
          admin.from("concepts").select("user_id,name,mastery_score").in("user_id", sids).ilike("subject", classroom.subject).limit(2000),
          admin.from("misconception_patterns").select("user_id,concept,name,frequency").in("user_id", sids).ilike("subject", classroom.subject).neq("status", "resolved").limit(1000),
          admin.from("learning_sessions").select("user_id,mastery_score,created_at").in("user_id", sids).ilike("subject", classroom.subject).eq("status", "completed").order("created_at", { ascending: true }).limit(1000),
        ]);
        const concepts = cRes.data ?? [];
        const patterns = pRes.data ?? [];
        const sessions = sRes.data ?? [];
        const active = new Set([...concepts.map((c) => c.user_id), ...sessions.map((s) => s.user_id)]);
        const scores = concepts.map((c) => Number(c.mastery_score) || 0);
        const cAgg = new Map<string, { scores: number[]; st: Set<string>; low: number }>();
        concepts.forEach((c) => {
          const n = String(c.name || "").trim();
          if (!n) return;
          const v = cAgg.get(n) ?? { scores: [], st: new Set<string>(), low: 0 };
          const sc = Number(c.mastery_score) || 0;
          v.scores.push(sc);
          v.st.add(c.user_id as string);
          if (sc < 60) v.low += 1;
          cAgg.set(n, v);
        });
        const misunderstood = [...cAgg.entries()].map(([concept, v]) => ({ concept, averageMastery: round(v.scores.reduce((a, b) => a + b, 0) / v.scores.length), affectedStudents: v.st.size, strugglingCount: v.low })).sort((a, b) => a.averageMastery - b.averageMastery).slice(0, 8);
        const mAgg = new Map<string, { name: string; concept: string; occ: number; st: Set<string> }>();
        patterns.forEach((p) => {
          const k = `${norm(p.concept)}|${norm(p.name)}`;
          const v = mAgg.get(k) ?? { name: String(p.name || ""), concept: String(p.concept || ""), occ: 0, st: new Set<string>() };
          v.occ += Number(p.frequency) || 1;
          v.st.add(p.user_id as string);
          mAgg.set(k, v);
        });
        const commonMisc = [...mAgg.values()].map((m) => ({ name: m.name, concept: m.concept, occurrences: m.occ, affectedStudents: m.st.size })).sort((a, b) => b.occurrences - a.occurrences).slice(0, 8);
        const byD = new Map<string, number[]>();
        sessions.forEach((s) => {
          const l = new Date(s.created_at as string).toLocaleDateString("en-US", { month: "short", day: "numeric" });
          const xs = byD.get(l) ?? [];
          xs.push(Number(s.mastery_score) || 0);
          byD.set(l, xs);
        });
        return jsonResponse(req, {
          classroom,
          assignments: assignments ?? [],
          intelligence: {
            enrolledStudents: sids.length,
            activeStudents: active.size,
            averageMastery: scores.length ? round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
            privacyMode: "anonymized_aggregate",
            smallCohortNotice: sids.length < 3 ? "Small cohort (<3 students). Individual identities and raw answers are never exposed." : null,
            masteryDistribution: [
              { bucket: "Mastered (80–100%)", count: scores.filter((s) => s >= 80).length },
              { bucket: "Developing (60–79%)", count: scores.filter((s) => s >= 60 && s < 80).length },
              { bucket: "Needs work (40–59%)", count: scores.filter((s) => s >= 40 && s < 60).length },
              { bucket: "Struggling (<40%)", count: scores.filter((s) => s < 40).length },
            ],
            misunderstoodConcepts: misunderstood,
            commonMisconceptions: commonMisc,
            conceptsNeedingTeaching: misunderstood.filter((c) => c.averageMastery < 65).slice(0, 5),
            progressTrend: [...byD.entries()].slice(-10).map(([label, xs]) => ({ label, averageMastery: round(xs.reduce((a, b) => a + b, 0) / xs.length), sessions: xs.length })),
          },
        });
      }

      default:
        throw new HttpError(`Unknown action: ${action}`, 400);
    }
  } catch (error) {
    if (error instanceof z.ZodError) return jsonResponse(req, { error: error.issues[0]?.message || "Invalid input." }, 400);
    if (error instanceof HttpError || error instanceof AiServiceError) return jsonResponse(req, { error: error.message }, error.status);
    console.error("[aha-studio] error:", error instanceof Error ? error.message : String(error));
    return jsonResponse(req, { error: "Unexpected server error. Please try again." }, 500);
  }
});
