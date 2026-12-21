import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { z } from "zod";
import { AiServiceError, invokeStructuredJSON } from "./ai.ts";
import { corsHeaders, jsonResponse } from "./cors.ts";
import type { AttachedFile } from "./types.ts";

class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const DAY = 86_400_000;
const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));
const round = (n: number) => Math.round(n);
const norm = (s?: string | null) => (s || "").trim().toLowerCase();
const str = (v: unknown, d = "") => (typeof v === "string" ? v.trim() : d);
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const slugify = (s?: string | null) =>
  (s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 64);

const TUTOR_MODES = [
  "eli10",
  "step_by_step",
  "real_world",
  "visual",
  "socratic",
  "exam_prep",
  "challenge_me",
  "from_zero",
] as const;
type TutorMode = (typeof TUTOR_MODES)[number];

const MODE_GUIDE: Record<TutorMode, string> = {
  eli10: "Explain Like I'm 10: ultra-clear everyday words, concrete analogies, zero unexplained jargon.",
  step_by_step: "Step-by-Step Teacher: numbered micro-steps where each step justifies why it works.",
  real_world: "Real-World Examples: anchor every idea in an authentic physical, everyday, or engineering scenario.",
  visual: "Visual Thinker: use spatial layouts, tables, before/after states, and 'picture this' framing.",
  socratic: "Socratic Questioning: guide with sharp questions exposing hidden assumptions; don't hand over final answers.",
  exam_prep: "Exam Preparation: highlight rubric keywords, common exam traps, and structured step marks.",
  challenge_me: "Challenge Me: probe edge cases, counter-examples, and transfer twists.",
  from_zero: "Teach Me From Zero: assume no prior familiarity; build from pure intuition upward.",
};

async function authenticate(req: Request): Promise<{ user: User; db: SupabaseClient }> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if (!url || !key) throw new HttpError("Server Supabase env missing.", 500);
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
  return { user: data.user, db };
}

// deno-lint-ignore no-explicit-any
async function loadInputs(db: SupabaseClient, userId: string): Promise<Record<string, any[]>> {
  const [c, s, q, e, p, sn, ex, tt] = await Promise.all([
    db.from("concepts").select("*").eq("user_id", userId).order("mastery_score", { ascending: false }).limit(200),
    db.from("learning_sessions").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(100),
    db.from("questions").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(400),
    db.from("explanation_attempts").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(60),
    db.from("misconception_patterns").select("*").eq("user_id", userId).order("frequency", { ascending: false }).limit(100),
    db.from("genome_snapshots").select("*").eq("user_id", userId).order("captured_at", { ascending: false }).limit(60),
    db.from("exam_attempts").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
    db.from("tutor_threads").select("*").eq("user_id", userId).order("updated_at", { ascending: false }).limit(20),
  ]);
  return {
    concepts: c.data ?? [],
    sessions: s.data ?? [],
    questions: q.data ?? [],
    explanations: e.data ?? [],
    patterns: p.data ?? [],
    snapshots: sn.data ?? [],
    exams: ex.data ?? [],
    tutorThreads: tt.data ?? [],
  };
}

// deno-lint-ignore no-explicit-any
function computeGenome(inputs: Record<string, any[]>) {
  const { concepts, sessions, questions, explanations } = inputs;
  const completed = sessions.filter((s) => s.status === "completed");
  const graded = questions.filter((q) => q.is_correct === true || q.is_correct === false);
  const acc = (xs: typeof graded) => (xs.length ? (xs.filter((q) => q.is_correct).length / xs.length) * 100 : null);
  const diagnostics = graded.filter((q) => q.phase === "diagnostic");
  const applied = graded.filter((q) => q.phase === "challenge" || q.phase === "transfer");
  const shortAns = graded.filter((q) => q.type === "short_answer" || q.phase === "transfer");
  const studied = concepts.filter((c) => (c.attempts || 0) > 0);
  const avgM = avg(studied.map((c) => clamp(Number(c.mastery_score) || 0)));
  const diagA = acc(diagnostics);
  const conceptual =
    avgM !== null && diagA !== null ? round(avgM * 0.6 + diagA * 0.4) : avgM !== null ? round(avgM) : diagA !== null ? round(diagA) : null;
  const application = acc(applied);

  // deno-lint-ignore no-explicit-any
  const byC = new Map<string, any[]>();
  completed.forEach((s) => {
    const k = `${norm(s.subject)}|${norm(s.concept)}`;
    const list = byC.get(k) ?? [];
    list.push(s);
    byC.set(k, list);
  });
  const held: number[] = [];
  byC.forEach((xs) => {
    if (xs.length < 2) return;
    xs.sort((a, b) => Date.parse(a.completed_at || a.created_at) - Date.parse(b.completed_at || b.created_at));
    const prev = xs[xs.length - 2];
    const latest = xs[xs.length - 1];
    if ((Date.parse(latest.completed_at || latest.created_at) - Date.parse(prev.completed_at || prev.created_at)) / DAY < 0.5) return;
    const b = clamp(Number(prev.mastery_score) || 0);
    const n = clamp(Number(latest.mastery_score) || 0);
    held.push(b > 0 ? clamp((n / b) * 100) : n > 0 ? 100 : 0);
  });
  const retention = held.length ? round(avg(held) ?? 0) : null;
  const expA = explanations.length ? avg(explanations.map((e) => clamp(Number(e.overall) || 0))) : null;
  const shortA = acc(shortAns);
  const reasoning =
    expA !== null && shortA !== null ? round(expA * 0.6 + shortA * 0.4) : expA !== null ? round(expA) : shortA !== null ? round(shortA) : null;
  const cutoff = Date.now() - 28 * DAY;
  const recent = sessions.filter((s) => Date.parse(s.created_at) >= cutoff);
  const days = new Set(recent.map((s) => String(s.created_at || "").slice(0, 10)).filter(Boolean));
  const weeks = new Set(recent.map((s) => Math.floor(Date.parse(s.created_at) / (7 * DAY))).filter(Number.isFinite));
  const consistency = sessions.length ? round(clamp((days.size / 12) * 100) * 0.6 + clamp((weeks.size / 4) * 100) * 0.4) : null;

  const meta = [
    { key: "conceptual", label: "Conceptual understanding", explanation: "Blends recorded mastery (60%) with diagnostic accuracy (40%).", basis: "Verified mastery and diagnostic answers", value: conceptual, sample: studied.length + diagnostics.length },
    { key: "application", label: "Application", explanation: "Accuracy on challenge and transfer questions.", basis: "Challenge and transfer answers", value: application === null ? null : round(application), sample: applied.length },
    { key: "retention", label: "Retention", explanation: "Compares mastery on return visits against earlier scores.", basis: "Concepts studied more than once", value: retention, sample: held.length },
    { key: "reasoning", label: "Reasoning", explanation: "Blends Explain It Back scores (60%) with short-answer accuracy (40%).", basis: "Explain It Back and short answers", value: reasoning, sample: explanations.length + shortAns.length },
    { key: "consistency", label: "Consistency", explanation: "Counts distinct days and weeks studied over the last 28 days.", basis: "Session dates in the last 28 days", value: consistency, sample: sessions.length },
  ];
  return {
    dimensions: meta.map((d) => ({ ...d, insufficient: d.value === null || d.sample < 3 })),
    evidence: { concepts: concepts.length, sessions: sessions.length, completedSessions: completed.length, answers: graded.length, explanations: explanations.length },
  };
}

// deno-lint-ignore no-explicit-any
function computeForgettingV2(concepts: any[], questions: any[]) {
  const now = Date.now();
  // deno-lint-ignore no-explicit-any
  const byC = new Map<string, any[]>();
  // deno-lint-ignore no-explicit-any
  const cMap = new Map<string, any>();
  concepts.forEach((c) => cMap.set(norm(c.name), c));
  questions
    .filter((q) => q.is_correct === true || q.is_correct === false)
    .forEach((q) => {
      const k = norm(q.concept);
      if (!k) return;
      const xs = byC.get(k) ?? [];
      xs.push(q);
      byC.set(k, xs);
    });

  return concepts
    .filter((c) => (c.attempts || 0) > 0)
    .map((c) => {
      const rel = byC.get(norm(c.name)) ?? [];
      const failures = rel.filter((q) => !q.is_correct).length;
      const hints = rel.reduce((n, q) => n + (q.hints_used || 0), 0);
      const last = c.last_reviewed ? Date.parse(c.last_reviewed) : NaN;
      const daysSince = Number.isFinite(last) ? Math.max(0, (now - last) / DAY) : 30;
      const mastery = clamp(Number(c.mastery_score) || 0);
      const verified = c.mastery_status === "mastered";
      let hl = 4 + (mastery / 100) * 24 + (verified ? 6 : 0) - (c.mastery_status === "needs_improvement" ? 2 : 0);
      hl = Math.max(1.5, hl);
      const effHl = hl / (1 + 0.22 * failures);
      const hFactor = Math.max(0.7, 1 - 0.05 * hints);
      const proj = (d: number) => round(clamp((mastery / 100) * Math.pow(0.5, d / effHl) * 100 * hFactor));
      const retention = proj(daysSince);
      let nextReviewInDays = 0;
      if (retention >= 60 && mastery > 0) {
        const ratio = 60 / (mastery * hFactor);
        nextReviewInDays = ratio > 0 && ratio < 1 ? Math.max(1, round(effHl * Math.log2(1 / ratio) - daysSince)) : 1;
      }
      const status =
        !verified && retention < 45 ? "needs_review" : retention >= 70 ? "strong" : retention >= 45 ? "reinforce" : retention >= 25 ? "at_risk" : "needs_review";
      const weakPrerequisites = ((c.prerequisites || []) as string[])
        .map((p) => {
          const m = cMap.get(norm(p));
          return m ? { name: m.name as string, mastery: round(Number(m.mastery_score) || 0), studied: true } : { name: p, mastery: null, studied: false };
        })
        .filter((p) => !p.studied || (p.mastery !== null && p.mastery < 70));
      const factors = [
        daysSince < 1 ? "Reviewed today" : `Last reviewed ${round(daysSince)}d ago`,
        `Recorded mastery ${round(mastery)}%`,
        failures ? `${failures} incorrect answer(s)` : null,
        hints ? `${hints} hint(s) used` : null,
        verified ? "Verified by transfer check" : "Not yet transfer-verified",
      ].filter(Boolean);
      return {
        id: c.id,
        name: c.name,
        subject: c.subject,
        topic: c.topic,
        mastery: round(mastery),
        retention,
        daysSince: Math.round(daysSince * 10) / 10,
        status,
        verified,
        attempts: c.attempts || 0,
        factors,
        halfLifeDays: Math.round(effHl * 10) / 10,
        nextReviewInDays,
        nextReviewDate: new Date(now + nextReviewInDays * DAY).toISOString().slice(0, 10),
        forecast: [
          { day: 0, label: "Today", retention },
          { day: 3, label: "+3d", retention: proj(daysSince + 3) },
          { day: 7, label: "+7d", retention: proj(daysSince + 7) },
          { day: 14, label: "+14d", retention: proj(daysSince + 14) },
        ],
        weakPrerequisites,
      };
    })
    .sort((a, b) => a.retention - b.retention);
}

// deno-lint-ignore no-explicit-any
function computeInsightsAndMissions(inputs: Record<string, any[]>, forgetting: ReturnType<typeof computeForgettingV2>) {
  const { concepts, questions, explanations, patterns, exams, tutorThreads } = inputs;
  const openByC = new Map<string, typeof patterns>();
  patterns.filter((p) => p.status !== "resolved").forEach((p) => {
    const k = norm(p.concept);
    const xs = openByC.get(k) ?? [];
    xs.push(p);
    openByC.set(k, xs);
  });

  const missions = forgetting.slice(0, 4).map((f, idx) => {
    const om = openByC.get(norm(f.name)) ?? [];
    const activity = om.length ? "rebuild" : f.retention < 45 ? "explain" : f.verified ? "quick_check" : "verify";
    return {
      id: `m-${idx + 1}-${slugify(f.name)}`,
      concept: f.name,
      subject: f.subject,
      activity,
      estimatedMinutes: activity === "quick_check" ? 5 : 8,
      retention: f.retention,
      status: f.status,
      rationale: om.length
        ? `Open misconception "${om[0].name}" with ${f.retention}% estimated retention.`
        : f.weakPrerequisites.length
          ? `${f.retention}% estimated retention · shaky prerequisite: ${f.weakPrerequisites[0].name}.`
          : `Estimated retention is ${f.retention}% (${f.daysSince < 1 ? "reviewed today" : `${round(f.daysSince)}d since review`}).`,
      recoveryPrerequisite: f.weakPrerequisites[0]?.name ?? null,
    };
  });

  // deno-lint-ignore no-explicit-any
  const insights: any[] = [];
  // deno-lint-ignore no-explicit-any
  const cMap = new Map(concepts.map((c: any) => [norm(c.name), c]));
  for (const c of concepts.filter((x) => (Number(x.mastery_score) || 0) < 70 && (x.prerequisites || []).length > 0)) {
    const wp = (c.prerequisites as string[]).map((p) => cMap.get(norm(p))).find((m) => m && (Number(m.mastery_score) || 0) < 65);
    if (wp) {
      insights.push({
        category: "prerequisite_bottleneck",
        severity: "high",
        title: `${wp.name} is holding back ${c.name}`,
        explanation: `${c.name} (${round(Number(c.mastery_score))}%) depends on ${wp.name} (${round(Number(wp.mastery_score))}%). Strengthening the prerequisite first unblocks downstream progress.`,
        evidence: [`${wp.name}: ${round(Number(wp.mastery_score))}% mastery`, `${c.name}: ${round(Number(c.mastery_score))}% mastery`],
        recommended_action: { label: `Rebuild ${wp.name}`, route: "/learn", subject: wp.subject, concept: wp.name },
        related_concepts: [wp.name, c.name],
      });
      break;
    }
  }
  const rec = patterns.find((p) => p.status === "recurring" || (p.status === "active" && p.frequency >= 2));
  if (rec) {
    insights.push({
      category: "reasoning_pattern",
      severity: "high",
      title: `Recurring pattern: ${rec.name}`,
      explanation: `Observed ${rec.frequency} time(s) on ${rec.concept}. Explaining the correct mechanism in your own words helps replace the reflex.`,
      evidence: [rec.reasoning_error || rec.description, `${rec.frequency} recorded occurrence(s)`].filter(Boolean),
      recommended_action: { label: "Explain it back", route: "/explain", subject: rec.subject || "General", concept: rec.concept },
      related_concepts: [rec.concept],
    });
  }
  const fading = forgetting.find((f) => f.status === "at_risk" || f.status === "needs_review");
  if (fading) {
    insights.push({
      category: "retention_risk",
      severity: "medium",
      title: `Retention check due for ${fading.name}`,
      explanation: `Estimated retention dropped to ${fading.retention}%. A short recall session locks in earlier gains.`,
      evidence: fading.factors.slice(0, 3),
      recommended_action: { label: "Run retention check", route: "/learn", subject: fading.subject, concept: fading.name },
      related_concepts: [fading.name],
    });
  }
  const graded = questions.filter((q) => q.is_correct === true || q.is_correct === false);
  const diag = graded.filter((q) => q.phase === "diagnostic");
  const trans = graded.filter((q) => q.phase === "transfer");
  if (diag.length >= 2 && trans.length >= 1) {
    const dAcc = round((diag.filter((q) => q.is_correct).length / diag.length) * 100);
    const tAcc = round((trans.filter((q) => q.is_correct).length / trans.length) * 100);
    if (dAcc - tAcc >= 20) {
      insights.push({
        category: "transfer_gap",
        severity: "high",
        title: `Initial diagnostics (${dAcc}%) outpace transfer (${tAcc}%)`,
        explanation: "You answer familiar questions well, but unseen transfer prompts expose fragile mental models. Practise Explain It Back and unfamiliar applications.",
        evidence: [`Diagnostic accuracy: ${dAcc}% (${diag.length} Qs)`, `Transfer accuracy: ${tAcc}% (${trans.length} Qs)`],
        recommended_action: { label: "Open Cognitive Twin", route: "/cognitive-twin" },
        related_concepts: concepts.slice(0, 2).map((c) => c.name),
      });
    }
  }
  const doneExams = exams.filter((e) => e.status === "completed" && e.overall_score !== null);
  if (doneExams.length) {
    const latest = doneExams[0];
    insights.push({
      category: "synthesis",
      severity: Number(latest.overall_score) < 65 ? "medium" : "info",
      title: `Latest Exam Simulator: ${round(Number(latest.overall_score))}% in ${latest.subject}`,
      explanation: `Earned ${latest.earned_marks}/${latest.total_marks} marks on "${latest.title}". Turn lowest-scoring topics into adaptive planner tasks.`,
      evidence: [`Topics: ${(latest.topics || []).join(", ") || latest.subject}`],
      recommended_action: { label: "Open Exam Report", route: "/exam" },
      related_concepts: (latest.topics || []).slice(0, 3),
    });
  } else if (explanations.length >= 2) {
    const sorted = [...explanations].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
    const delta = round(Number(sorted[sorted.length - 1].overall) - Number(sorted[0].overall));
    insights.push({
      category: "momentum",
      severity: "info",
      title: delta >= 0 ? `Explanation quality rose +${delta} pts` : `Explanation quality dipped ${delta} pts`,
      explanation: `Across ${explanations.length} Explain It Back attempts, your latest score is ${round(Number(sorted[sorted.length - 1].overall))}/100.`,
      evidence: [`Latest concept: ${sorted[sorted.length - 1].concept}`],
      recommended_action: { label: "Explain It Back", route: "/explain" },
      related_concepts: [sorted[sorted.length - 1].concept],
    });
  }
  const flaggedTutor = tutorThreads.find((t) => ["guessing", "memorised", "misconception"].includes(t.latest_understanding));
  if (flaggedTutor) {
    insights.push({
      category: "reasoning_pattern",
      severity: "medium",
      title: `Live Tutor flagged "${flaggedTutor.latest_understanding}" on ${flaggedTutor.concept}`,
      explanation: "Follow up with a concrete transfer check or Explain It Back to confirm deep understanding.",
      evidence: [`Mode: ${flaggedTutor.mode}`, `Detected state: ${flaggedTutor.latest_understanding}`],
      recommended_action: { label: "Continue in Live Tutor", route: "/tutor", subject: flaggedTutor.subject, concept: flaggedTutor.concept },
      related_concepts: [flaggedTutor.concept],
    });
  }
  return { insights: insights.slice(0, 6), missions };
}

// deno-lint-ignore no-explicit-any
function computeCognitiveMetrics(inputs: Record<string, any[]>) {
  const { concepts, sessions, questions, explanations, patterns, exams, tutorThreads } = inputs;
  const genome = computeGenome(inputs);
  const graded = questions.filter((q) => q.is_correct === true || q.is_correct === false);
  const timed = graded.filter((q) => (q.time_spent_seconds || 0) > 0);
  const avgResponseSeconds = timed.length ? Math.round((avg(timed.map((q) => q.time_spent_seconds)) ?? 0) * 10) / 10 : null;
  const fastWrong = timed.filter((q) => !q.is_correct && q.time_spent_seconds <= 12);
  const rushingRate = timed.length ? round((fastWrong.length / timed.length) * 100) : null;
  const guessingSignals = graded.filter((q) => q.type === "multiple_choice" && !q.is_correct && (q.time_spent_seconds || 0) > 0 && q.time_spent_seconds <= 8).length;
  const hinted = graded.filter((q) => (q.hints_used || 0) > 0);
  const hintRelianceRate = graded.length ? round((hinted.length / graded.length) * 100) : null;
  const byDifficulty = (["easy", "medium", "hard"] as const).map((difficulty) => {
    const sub = graded.filter((q) => q.difficulty === difficulty);
    return { difficulty, attempts: sub.length, accuracy: sub.length ? round((sub.filter((q) => q.is_correct).length / sub.length) * 100) : null };
  });
  const diag = graded.filter((q) => q.phase === "diagnostic");
  const trans = graded.filter((q) => q.phase === "transfer");
  const diagnosticAccuracy = diag.length ? round((diag.filter((q) => q.is_correct).length / diag.length) * 100) : null;
  const transferAccuracy = trans.length ? round((trans.filter((q) => q.is_correct).length / trans.length) * 100) : null;
  const transferGap = diagnosticAccuracy !== null && transferAccuracy !== null ? diagnosticAccuracy - transferAccuracy : null;
  const completed = sessions.filter((s) => s.status === "completed");
  const avgSessionDurationMin = completed.length ? Math.round(((avg(completed.map((s) => s.duration_seconds || 0)) ?? 0) / 60) * 10) / 10 : null;
  const subjMap = new Map<string, number[]>();
  concepts.filter((c) => (c.attempts || 0) > 0).forEach((c) => {
    const xs = subjMap.get(c.subject) ?? [];
    xs.push(clamp(Number(c.mastery_score) || 0));
    subjMap.set(c.subject, xs);
  });
  const subjectBreakdown = [...subjMap.entries()].map(([subject, xs]) => ({ subject, averageMastery: round(avg(xs) ?? 0), concepts: xs.length })).sort((a, b) => b.averageMastery - a.averageMastery);
  const explanationQuality = explanations.length
    ? {
        count: explanations.length,
        avgOverall: round(avg(explanations.map((e) => Number(e.overall) || 0)) ?? 0),
        avgAccuracy: round(avg(explanations.map((e) => Number(e.accuracy) || 0)) ?? 0),
        avgReasoning: round(avg(explanations.map((e) => Number(e.reasoning) || 0)) ?? 0),
        avgApplication: round(avg(explanations.map((e) => Number(e.application) || 0)) ?? 0),
        avgClarity: round(avg(explanations.map((e) => Number(e.clarity) || 0)) ?? 0),
      }
    : null;
  const doneExams = exams.filter((e) => e.status === "completed" && e.overall_score !== null);
  const observedBehaviours: Array<{ signal: string; severity: "watch" | "positive" | "neutral"; evidence: string }> = [];
  if (rushingRate !== null && rushingRate >= 25 && timed.length >= 4) {
    observedBehaviours.push({ signal: "Fast incorrect responses (possible rushing)", severity: "watch", evidence: `${fastWrong.length}/${timed.length} timed answers (${rushingRate}%) were wrong in ≤12s.` });
  }
  if (transferGap !== null && transferGap >= 20 && trans.length >= 2) {
    observedBehaviours.push({ signal: "Recall outpaces novel transfer", severity: "watch", evidence: `Diagnostic ${diagnosticAccuracy}% vs transfer ${transferAccuracy}%.` });
  }
  if (hintRelianceRate !== null && hintRelianceRate >= 40 && graded.length >= 4) {
    observedBehaviours.push({ signal: "High hint reliance", severity: "watch", evidence: `Hints used on ${hinted.length}/${graded.length} graded questions.` });
  }
  if (patterns.filter((p) => p.status === "resolved").length > 0) {
    observedBehaviours.push({ signal: "Demonstrated misconception recovery", severity: "positive", evidence: `${patterns.filter((p) => p.status === "resolved").length} misconception pattern(s) resolved.` });
  }
  return {
    genome,
    avgResponseSeconds,
    rushingRate,
    guessingSignals,
    hintRelianceRate,
    avgSessionDurationMin,
    diagnosticAccuracy,
    transferAccuracy,
    transferGap,
    byDifficulty,
    subjectBreakdown,
    explanationQuality,
    examAverage: doneExams.length ? round(avg(doneExams.map((e) => Number(e.overall_score) || 0)) ?? 0) : null,
    examCount: doneExams.length,
    tutorSignals: tutorThreads.reduce((m: Record<string, number>, t) => {
      if (t.latest_understanding && t.latest_understanding !== "unassessed") m[t.latest_understanding] = (m[t.latest_understanding] || 0) + 1;
      return m;
    }, {}),
    openPatternsCount: patterns.filter((p) => p.status !== "resolved").length,
    resolvedPatternsCount: patterns.filter((p) => p.status === "resolved").length,
    observedBehaviours,
  };
}

// deno-lint-ignore no-explicit-any
function historyPoints(snapshots: any[]) {
  return [...snapshots]
    .filter((s) => s.captured_at)
    .sort((a, b) => Date.parse(a.captured_at) - Date.parse(b.captured_at))
    .map((s) => ({
      at: s.captured_at,
      label: new Date(s.captured_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      conceptual: s.conceptual !== null ? Number(s.conceptual) : null,
      application: s.application !== null ? Number(s.application) : null,
      retention: s.retention !== null ? Number(s.retention) : null,
      reasoning: s.reasoning !== null ? Number(s.reasoning) : null,
      consistency: s.consistency !== null ? Number(s.consistency) : null,
    }))
    .slice(-30);
}

const liveTutorSchema = z.object({
  threadId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  subject: z.string().min(1).max(80).optional().default("General"),
  concept: z.string().min(2).max(160).optional().default("Concept"),
  mode: z.enum(TUTOR_MODES).optional().default("socratic"),
  materialId: z.string().uuid().optional().nullable(),
  message: z.string().min(1).max(2000),
});

const explainSchema = z.object({
  subject: z.string().min(1).max(80),
  concept: z.string().min(2).max(160),
  response: z.string().min(40).max(6000),
  mode: z.enum(["written", "voice", "step_by_step", "diagram"]).optional().default("written"),
  session_id: z.string().max(120).optional().default(""),
});

const matIdSchema = z.object({ materialId: z.string().uuid() });
const askMatSchema = z.object({ materialId: z.string().uuid(), question: z.string().min(3).max(1200) });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return jsonResponse(req, { error: "Method not allowed" }, 405);

  try {
    const { user, db } = await authenticate(req);
    const body = await req.json().catch(() => null);
    if (!body || typeof body.action !== "string") throw new HttpError("Missing action.", 400);
    const action = body.action as string;
    const rawData = body.data ?? {};
    const { data: prof } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
    const grade = (prof?.grade_level as string) || "high school";

    switch (action) {
      case "getIntelligence": {
        const inputs = await loadInputs(db, user.id);
        const genome = computeGenome(inputs);
        const forgetting = computeForgettingV2(inputs.concepts, inputs.questions);
        const { insights, missions } = computeInsightsAndMissions(inputs, forgetting);
        return jsonResponse(req, {
          genome,
          history: historyPoints(inputs.snapshots),
          forgetting,
          missions,
          insights,
          patterns: inputs.patterns.map((p) => ({
            ...p,
            evidence: arr(p.evidence).slice(-3),
          })),
          explanations: inputs.explanations.map((a) => ({
            id: a.id,
            subject: a.subject,
            concept: a.concept,
            mode: a.mode || "written",
            overall: Number(a.overall) || 0,
            accuracy: Number(a.accuracy) || 0,
            reasoning: Number(a.reasoning) || 0,
            application: Number(a.application) || 0,
            completeness: Number(a.completeness) || 0,
            clarity: Number(a.clarity) || 0,
            attempt_number: a.attempt_number,
            created_at: a.created_at,
            words: String(a.response || "").trim().split(/\s+/).filter(Boolean).length,
          })),
          verified: inputs.concepts
            .filter((c) => c.mastery_status === "mastered")
            .map((c) => ({ id: c.id, name: c.name, subject: c.subject, mastery_score: Number(c.mastery_score) || 0, attempts: c.attempts || 0, last_reviewed: c.last_reviewed })),
          counts: {
            active: inputs.patterns.filter((p) => p.status === "active").length,
            recurring: inputs.patterns.filter((p) => p.status === "recurring").length,
            resolved: inputs.patterns.filter((p) => p.status === "resolved").length,
            verified: inputs.concepts.filter((c) => c.mastery_status === "mastered").length,
            atRisk: forgetting.filter((f) => f.status === "at_risk" || f.status === "needs_review").length,
            explanations: inputs.explanations.length,
          },
        });
      }

      case "getInsights": {
        const inputs = await loadInputs(db, user.id);
        const forgetting = computeForgettingV2(inputs.concepts, inputs.questions);
        const { insights, missions } = computeInsightsAndMissions(inputs, forgetting);
        return jsonResponse(req, {
          insights,
          missions,
          evidenceSummary: {
            concepts: inputs.concepts.length,
            sessions: inputs.sessions.length,
            exams: inputs.exams.filter((e) => e.status === "completed").length,
            explanations: inputs.explanations.length,
            tutorThreads: inputs.tutorThreads.length,
          },
        });
      }

      case "discoverKnowledgeGaps": {
        const inputs = await loadInputs(db, user.id);
        if (!inputs.concepts.length && !inputs.sessions.length) {
          return jsonResponse(req, { gaps: [], empty: true, message: "Complete a learning session first so AHA has evidence." });
        }
        const prompt = `You are AHA's AI Knowledge Gap Discovery engine (${grade}). Analyze ONLY the real records below to find up to 4 hidden/unstudied concepts the student is likely to struggle with due to weak prerequisites or misconceptions. Never invent gaps without evidence.
Concepts: ${inputs.concepts.slice(0, 25).map((c) => `${c.subject}/${c.name} ${round(Number(c.mastery_score))}% (${c.mastery_status}, prereqs:[${(c.prerequisites || []).join(",")}])`).join("; ")}
Misconceptions: ${inputs.patterns.slice(0, 12).map((p) => `${p.concept}: ${p.name} (${p.status} x${p.frequency})`).join("; ") || "none"}
Explanations: ${inputs.explanations.slice(0, 8).map((e) => `${e.concept}: ${round(Number(e.overall))}/100 gaps:[${(e.gaps || []).join(",")}]`).join("; ") || "none"}
Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            gaps: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  subject: { type: "string" },
                  concept: { type: "string" },
                  severity: { type: "string", enum: ["high", "medium", "low"] },
                  confidence: { type: "string", enum: ["high", "moderate", "exploratory"] },
                  why_identified: { type: "string" },
                  evidence: { type: "array", items: { type: "string" } },
                  weak_prerequisites: { type: "array", items: { type: "string" } },
                  blocked_concepts: { type: "array", items: { type: "string" } },
                  recommended_action: { type: "string" },
                },
                required: ["subject", "concept", "severity", "confidence", "why_identified", "evidence", "weak_prerequisites", "blocked_concepts", "recommended_action"],
              },
            },
          },
          required: ["gaps"],
        };
        const raw = await invokeStructuredJSON(prompt, schema);
        const rows = arr(raw.gaps)
          .map((x) => {
            const g = (x ?? {}) as Record<string, unknown>;
            return {
              user_id: user.id,
              subject: str(g.subject, inputs.concepts[0]?.subject || "General"),
              concept: str(g.concept),
              severity: ["high", "medium", "low"].includes(str(g.severity)) ? str(g.severity) : "medium",
              confidence: ["high", "moderate", "exploratory"].includes(str(g.confidence)) ? str(g.confidence) : "moderate",
              why_identified: str(g.why_identified),
              evidence: arr(g.evidence).map((e) => str(e)).filter(Boolean).slice(0, 4),
              weak_prerequisites: arr(g.weak_prerequisites).map((e) => str(e)).filter(Boolean).slice(0, 4),
              blocked_concepts: arr(g.blocked_concepts).map((e) => str(e)).filter(Boolean).slice(0, 4),
              recommended_action: str(g.recommended_action),
              status: "open",
            };
          })
          .filter((g) => g.concept && g.why_identified && g.evidence.length > 0)
          .slice(0, 4);
        await db.from("knowledge_gaps").update({ status: "dismissed" }).eq("user_id", user.id).eq("status", "open");
        if (!rows.length) return jsonResponse(req, { gaps: [], empty: false });
        const { data: inserted, error } = await db.from("knowledge_gaps").insert(rows).select("*");
        if (error) throw new HttpError("Could not save discovered gaps.", 500);
        return jsonResponse(req, { gaps: inserted ?? [], empty: false });
      }

      case "getCognitiveTwin": {
        const [inputs, latest] = await Promise.all([
          loadInputs(db, user.id),
          db.from("cognitive_profiles").select("*").eq("user_id", user.id).order("generated_at", { ascending: false }).limit(1).maybeSingle(),
        ]);
        return jsonResponse(req, {
          observed: computeCognitiveMetrics(inputs),
          history: historyPoints(inputs.snapshots),
          synthesis: latest.data?.ai_synthesis ?? null,
          generated_at: latest.data?.generated_at ?? null,
          disclaimer: "Evidence-based learning profile from recorded interactions — does not measure intelligence or diagnose clinical/psychological conditions.",
        });
      }

      case "refreshCognitiveTwin": {
        const inputs = await loadInputs(db, user.id);
        const observed = computeCognitiveMetrics(inputs);
        if (!inputs.concepts.length && !inputs.sessions.length && !inputs.explanations.length) {
          return jsonResponse(req, { observed, history: historyPoints(inputs.snapshots), synthesis: null, empty: true, disclaimer: "Complete a learning session first." });
        }
        const prompt = `Build an evidence-based Cognitive Twin profile (${grade}). NEVER diagnose IQ, ADHD, dyslexia, or clinical/psychological conditions. Strictly separate observed evidence from AI working hypotheses.
Observed metrics: ${JSON.stringify(observed).slice(0, 5000)}
Patterns: ${inputs.patterns.slice(0, 8).map((p) => `${p.concept}: ${p.name} (${p.status} x${p.frequency})`).join("; ") || "none"}
Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            thinking_profile: { type: "object", properties: { headline: { type: "string" }, observed_summary: { type: "string" }, ai_hypotheses: { type: "array", items: { type: "string" } } }, required: ["headline", "observed_summary", "ai_hypotheses"] },
            strengths: { type: "array", items: { type: "object", properties: { title: { type: "string" }, detail: { type: "string" }, evidence: { type: "string" } }, required: ["title", "detail", "evidence"] } },
            weaknesses: { type: "array", items: { type: "object", properties: { title: { type: "string" }, detail: { type: "string" }, evidence: { type: "string" } }, required: ["title", "detail", "evidence"] } },
            learning_behaviours: { type: "array", items: { type: "object", properties: { pattern: { type: "string" }, basis: { type: "string", enum: ["observed", "hypothesis"] }, explanation: { type: "string" } }, required: ["pattern", "basis", "explanation"] } },
            recommendations: { type: "array", items: { type: "object", properties: { action: { type: "string" }, why: { type: "string" }, target_concept: { type: "string" }, target_subject: { type: "string" } }, required: ["action", "why"] } },
          },
          required: ["thinking_profile", "strengths", "weaknesses", "learning_behaviours", "recommendations"],
        };
        const synthesis = await invokeStructuredJSON(prompt, schema);
        const now = new Date().toISOString();
        await db.from("cognitive_profiles").insert({ user_id: user.id, observed_metrics: observed, ai_synthesis: synthesis, evidence_counts: observed.genome.evidence, generated_at: now });
        return jsonResponse(req, { observed, history: historyPoints(inputs.snapshots), synthesis, generated_at: now, disclaimer: "Evidence-based learning profile from recorded interactions — does not measure intelligence or diagnose clinical/psychological conditions." });
      }

      case "askTutor":
      case "liveTutorTurn": {
        const data = liveTutorSchema.parse(rawData);
        let subject = data.subject;
        let concept = data.concept;
        let mode: TutorMode = data.mode;
        // deno-lint-ignore no-explicit-any
        let history: any[] = [];
        let materialId = data.materialId ?? null;
        // deno-lint-ignore no-explicit-any
        let thread: any = null;
        // deno-lint-ignore no-explicit-any
        let session: any = null;

        if (action === "askTutor" && data.sessionId) {
          const { data: s } = await db.from("learning_sessions").select("*").eq("id", data.sessionId).eq("user_id", user.id).maybeSingle();
          if (!s) throw new HttpError("Session not found.", 404);
          session = s;
          subject = s.subject;
          concept = s.concept;
          history = (s.tutor_messages || []).slice(-10);
          materialId = s.material_id ?? null;
        } else if (data.threadId) {
          const { data: t } = await db.from("tutor_threads").select("*").eq("id", data.threadId).eq("user_id", user.id).maybeSingle();
          if (!t) throw new HttpError("Tutor thread not found.", 404);
          thread = t;
          subject = t.subject;
          concept = t.concept;
          mode = data.mode || t.mode;
          history = (t.messages || []).slice(-10);
          materialId = data.materialId !== undefined ? data.materialId : t.material_id;
        }

        const [{ data: miscs }, matRes] = await Promise.all([
          db.from("misconception_patterns").select("name,concept,reasoning_error,status").eq("user_id", user.id).neq("status", "resolved").limit(6),
          materialId ? db.from("uploaded_materials").select("title,file_name,extracted_content").eq("id", materialId).eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
        ]);

        const prompt = `You are AHA Live AI Tutor teaching "${concept}" (${subject}, ${grade}).
Mode: ${mode} — ${MODE_GUIDE[mode]}
Open misconceptions: ${(miscs ?? []).map((m) => `${m.concept}: ${m.name}`).join("; ") || "none"}
${matRes.data?.extracted_content ? `Source "${matRes.data.title || matRes.data.file_name}":\n${String(matRes.data.extracted_content).slice(0, 4500)}\nCite only real headings/sections present above.\n` : ""}
History:\n${history.map((m) => `${m.role === "student" ? "Student" : "AHA"}: ${m.content}`).join("\n") || "(start)"}
Student says: "${data.message}"
Detect live understanding_state (understands|partial|guessing|memorised|misconception|needs_reexplanation), explain evidence, adapt reply (<160 words, no generic cheerleading), and end with one sharp check_question. Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            understanding_state: { type: "string", enum: ["understands", "partial", "guessing", "memorised", "misconception", "needs_reexplanation"] },
            understanding_confidence: { type: "string", enum: ["low", "moderate", "high"] },
            understanding_evidence: { type: "string" },
            adaptation_note: { type: "string" },
            reply: { type: "string" },
            check_question: { type: "string" },
            citations: { type: "array", items: { type: "string" } },
          },
          required: ["understanding_state", "understanding_confidence", "understanding_evidence", "adaptation_note", "reply", "check_question"],
        };
        const raw = await invokeStructuredJSON(prompt, schema);
        const turn = {
          understanding_state: str(raw.understanding_state, "needs_reexplanation"),
          understanding_confidence: str(raw.understanding_confidence, "moderate"),
          understanding_evidence: str(raw.understanding_evidence),
          adaptation_note: str(raw.adaptation_note),
          reply: str(raw.reply),
          check_question: str(raw.check_question),
          citations: arr(raw.citations).map((c) => str(c)).filter(Boolean).slice(0, 4),
        };
        const now = new Date().toISOString();
        const nextMsgs = [
          ...history,
          { role: "student", content: data.message, at: now, mode },
          { role: "aha", content: turn.reply, at: now, mode, ...turn },
        ].slice(-50);

        if (session) {
          await db.from("learning_sessions").update({ tutor_messages: nextMsgs }).eq("id", session.id).eq("user_id", user.id);
          return jsonResponse(req, turn);
        }
        if (thread) {
          const { data: updated, error } = await db
            .from("tutor_threads")
            .update({ mode, material_id: materialId, latest_understanding: turn.understanding_state, messages: nextMsgs })
            .eq("id", thread.id)
            .eq("user_id", user.id)
            .select("*")
            .single();
          if (error || !updated) throw new HttpError("Could not update tutor thread.", 500);
          return jsonResponse(req, { thread: updated, turn });
        }
        const { data: created, error } = await db
          .from("tutor_threads")
          .insert({ user_id: user.id, subject, concept, mode, material_id: materialId, latest_understanding: turn.understanding_state, messages: nextMsgs })
          .select("*")
          .single();
        if (error || !created) throw new HttpError("Could not create tutor thread.", 500);
        return jsonResponse(req, { thread: created, turn });
      }

      case "evaluateExplanationAttempt": {
        const data = explainSchema.parse(rawData);
        const prompt = `Evaluate this student's "${data.mode.replace(/_/g, " ")}" explanation of "${data.concept}" (${data.subject}, ${grade}).
Explanation: """${data.response}"""
NEVER reward length automatically. Score accuracy, reasoning, application, completeness, clarity (0-100). Quote exact incorrect_assumptions, highlight correct_reasoning, list gaps, missing_reasoning, suggestions, and honest feedback. Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            accuracy: { type: "number" },
            reasoning: { type: "number" },
            application: { type: "number" },
            completeness: { type: "number" },
            clarity: { type: "number" },
            strengths: { type: "array", items: { type: "string" } },
            correct_reasoning: { type: "array", items: { type: "string" } },
            gaps: { type: "array", items: { type: "string" } },
            missing_reasoning: { type: "array", items: { type: "string" } },
            incorrect_assumptions: { type: "array", items: { type: "string" } },
            suggestions: { type: "array", items: { type: "string" } },
            feedback: { type: "string" },
          },
          required: ["accuracy", "reasoning", "application", "completeness", "clarity", "strengths", "correct_reasoning", "gaps", "missing_reasoning", "incorrect_assumptions", "suggestions", "feedback"],
        };
        const raw = await invokeStructuredJSON(prompt, schema);
        const a = clamp(round(num(raw.accuracy)));
        const r = clamp(round(num(raw.reasoning)));
        const ap = clamp(round(num(raw.application)));
        const co = clamp(round(num(raw.completeness)));
        const cl = clamp(round(num(raw.clarity)));
        const overall = round(a * 0.3 + r * 0.25 + ap * 0.2 + co * 0.15 + cl * 0.1);
        const { count } = await db.from("explanation_attempts").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("concept", data.concept);
        const { data: attempt, error } = await db
          .from("explanation_attempts")
          .insert({
            user_id: user.id,
            subject: data.subject,
            concept: data.concept,
            mode: data.mode,
            prompt: `Explain ${data.concept} in your own words.`,
            response: data.response,
            accuracy: a,
            reasoning: r,
            application: ap,
            completeness: co,
            clarity: cl,
            overall,
            strengths: arr(raw.strengths).map((x) => str(x)).filter(Boolean).slice(0, 4),
            correct_reasoning: arr(raw.correct_reasoning).map((x) => str(x)).filter(Boolean).slice(0, 4),
            gaps: arr(raw.gaps).map((x) => str(x)).filter(Boolean).slice(0, 4),
            missing_reasoning: arr(raw.missing_reasoning).map((x) => str(x)).filter(Boolean).slice(0, 4),
            incorrect_assumptions: arr(raw.incorrect_assumptions).map((x) => str(x)).filter(Boolean).slice(0, 4),
            suggestions: arr(raw.suggestions).map((x) => str(x)).filter(Boolean).slice(0, 4),
            feedback: str(raw.feedback),
            attempt_number: (count ?? 0) + 1,
            session_id: data.session_id || null,
            evaluated_at: new Date().toISOString(),
          })
          .select("*")
          .single();
        if (error || !attempt) throw new HttpError("Could not save explanation attempt.", 500);
        const inputs = await loadInputs(db, user.id);
        const genome = computeGenome(inputs);
        const byK = Object.fromEntries(genome.dimensions.map((d) => [d.key, d.value]));
        await db.from("genome_snapshots").insert({
          user_id: user.id,
          captured_at: new Date().toISOString(),
          trigger: "explanation",
          conceptual: byK.conceptual ?? null,
          application: byK.application ?? null,
          retention: byK.retention ?? null,
          reasoning: byK.reasoning ?? null,
          consistency: byK.consistency ?? null,
          samples: Object.fromEntries(genome.dimensions.map((d) => [d.key, d.sample])),
        });
        return jsonResponse(req, { attempt, genome });
      }

      case "analyzeMaterialLab": {
        const { materialId } = matIdSchema.parse(rawData);
        const { data: mat } = await db.from("uploaded_materials").select("*").eq("id", materialId).eq("user_id", user.id).maybeSingle();
        if (!mat) throw new HttpError("Material not found.", 404);
        let filePayload: { bytes: Uint8Array; mimeType: string; fileName: string } | undefined;
        if (mat.storage_path?.startsWith(`${user.id}/`)) {
          const { data: blob } = await db.storage.from("study-materials").download(mat.storage_path);
          if (blob) {
            const bytes = new Uint8Array(await blob.arrayBuffer());
            if (bytes.byteLength <= 12 * 1024 * 1024) filePayload = { bytes, mimeType: mat.file_type || blob.type || "", fileName: mat.file_name };
          }
        }
        const prompt = `Analyze "${mat.title || mat.file_name}" for AHA Multimodal Learning Lab. Only report what is truly visible/present — never invent diagrams or labels.
${!filePayload && mat.extracted_content ? `Text:\n${String(mat.extracted_content).slice(0, 10000)}\n` : ""}
Identify: content_kind, diagram (has_diagram, summary, labeled_components, relationships, potential_label_errors, component_questions), handwritten (is_handwritten, important_concepts, definitions, equations, possible_errors, missing_explanations), and grounded sections. Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            content_kind: { type: "string", enum: ["diagram", "handwritten_notes", "textbook", "study_guide", "mixed"] },
            diagram: {
              type: "object",
              properties: {
                has_diagram: { type: "boolean" },
                summary: { type: "string" },
                labeled_components: { type: "array", items: { type: "object", properties: { name: { type: "string" }, role: { type: "string" } }, required: ["name", "role"] } },
                relationships: { type: "array", items: { type: "string" } },
                potential_label_errors: { type: "array", items: { type: "string" } },
                component_questions: { type: "array", items: { type: "object", properties: { component: { type: "string" }, question: { type: "string" } }, required: ["component", "question"] } },
              },
              required: ["has_diagram", "summary", "labeled_components", "relationships", "potential_label_errors", "component_questions"],
            },
            handwritten: {
              type: "object",
              properties: {
                is_handwritten: { type: "boolean" },
                important_concepts: { type: "array", items: { type: "string" } },
                definitions: { type: "array", items: { type: "object", properties: { term: { type: "string" }, definition: { type: "string" } }, required: ["term", "definition"] } },
                equations: { type: "array", items: { type: "string" } },
                possible_errors: { type: "array", items: { type: "string" } },
                missing_explanations: { type: "array", items: { type: "string" } },
              },
              required: ["is_handwritten", "important_concepts", "definitions", "equations", "possible_errors", "missing_explanations"],
            },
            sections: { type: "array", items: { type: "object", properties: { label: { type: "string" }, excerpt: { type: "string" } }, required: ["label", "excerpt"] } },
          },
          required: ["content_kind", "diagram", "handwritten", "sections"],
        };
        const labAnalysis = { ...(await invokeStructuredJSON(prompt, schema, filePayload)), analyzed_at: new Date().toISOString() };
        const { data: updated, error } = await db.from("uploaded_materials").update({ lab_analysis: labAnalysis }).eq("id", mat.id).eq("user_id", user.id).select("*").single();
        if (error || !updated) throw new HttpError("Could not save lab analysis.", 500);
        return jsonResponse(req, { material: updated, lab_analysis: labAnalysis });
      }

      case "convertMaterialKit": {
        const { materialId } = matIdSchema.parse(rawData);
        const { data: mat } = await db.from("uploaded_materials").select("*").eq("id", materialId).eq("user_id", user.id).maybeSingle();
        if (!mat) throw new HttpError("Material not found.", 404);
        const prompt = `Convert "${mat.title || mat.file_name}" (${grade}) into conceptual flashcards (6), practice questions (4), concept_map (nodes & directed edges), revision_plan (4), mock_exam_topics (4), and lesson_outline (4), grounded strictly in:\n${String(mat.extracted_content || mat.summary).slice(0, 9000)}\nReturn JSON only.`;
        const schema = {
          type: "object",
          properties: {
            flashcards: { type: "array", items: { type: "object", properties: { front: { type: "string" }, back: { type: "string" }, concept: { type: "string" } }, required: ["front", "back", "concept"] } },
            practice_questions: { type: "array", items: { type: "object", properties: { prompt: { type: "string" }, type: { type: "string", enum: ["multiple_choice", "short_answer", "numeric"] }, options: { type: "array", items: { type: "string" } }, hint: { type: "string" }, concept: { type: "string" } }, required: ["prompt", "type", "hint", "concept"] } },
            concept_map: {
              type: "object",
              properties: {
                nodes: { type: "array", items: { type: "object", properties: { id: { type: "string" }, label: { type: "string" }, summary: { type: "string" } }, required: ["id", "label", "summary"] } },
                edges: { type: "array", items: { type: "object", properties: { from: { type: "string" }, to: { type: "string" }, relation: { type: "string" } }, required: ["from", "to", "relation"] } },
              },
              required: ["nodes", "edges"],
            },
            revision_plan: { type: "array", items: { type: "object", properties: { concept: { type: "string" }, priority: { type: "number" }, reason: { type: "string" } }, required: ["concept", "priority", "reason"] } },
            mock_exam_topics: { type: "array", items: { type: "string" } },
            lesson_outline: { type: "array", items: { type: "object", properties: { heading: { type: "string" }, takeaway: { type: "string" } }, required: ["heading", "takeaway"] } },
          },
          required: ["flashcards", "practice_questions", "concept_map", "revision_plan", "mock_exam_topics", "lesson_outline"],
        };
        const kit = { ...(await invokeStructuredJSON(prompt, schema)), generated_at: new Date().toISOString() };
        const { data: updated, error } = await db.from("uploaded_materials").update({ generated_kits: kit }).eq("id", mat.id).eq("user_id", user.id).select("*").single();
        if (error || !updated) throw new HttpError("Could not save generated kit.", 500);
        return jsonResponse(req, { material: updated, kit });
      }

      case "askMaterialSource": {
        const data = askMatSchema.parse(rawData);
        const { data: mat } = await db.from("uploaded_materials").select("*").eq("id", data.materialId).eq("user_id", user.id).maybeSingle();
        if (!mat) throw new HttpError("Material not found.", 404);
        if (!String(mat.extracted_content || "").trim()) {
          return jsonResponse(req, { answer: "No readable text was extracted from this file.", covered_in_source: false, citations: [], follow_up_question: "Try uploading a clearer PDF, image, or text document." });
        }
        const prompt = `Answer strictly from "${mat.title || mat.file_name}". If the source does not contain the answer, set covered_in_source false and do NOT fabricate citations.\nSource:\n${String(mat.extracted_content).slice(0, 10000)}\nQuestion: "${data.question}"\nReturn JSON only.`;
        const schema = {
          type: "object",
          properties: {
            answer: { type: "string" },
            covered_in_source: { type: "boolean" },
            citations: { type: "array", items: { type: "object", properties: { section: { type: "string" }, quote: { type: "string" } }, required: ["section", "quote"] } },
            follow_up_question: { type: "string" },
          },
          required: ["answer", "covered_in_source", "citations", "follow_up_question"],
        };
        return jsonResponse(req, await invokeStructuredJSON(prompt, schema));
      }

      case "generateVisualLesson": {
        const schemaIn = z.object({
          subject: z.string().min(1).max(80),
          concept: z.string().min(2).max(160),
          question: z.string().max(400).optional(),
        });
        const data = schemaIn.parse(rawData);
        const prompt = `You are AHA's Visual Learning Engine ("SHOW FIRST. EXPLAIN SECOND. TEST THIRD.").
For a ${grade} student asking about ${data.subject} / "${data.concept}"${data.question ? ` ("${data.question}")` : ""}:
Choose the BEST visual representation. NEVER output HTML or JavaScript.
If the topic fits one of these built-in interactive simulations, set templateId to it:
photosynthesis, human_heart, dna_replication, newtons_laws, electric_circuits, electric_motor, waves_optics, atom_builder, chemical_bonding, states_equations, quadratic_explorer, trig_unit_circle, probability_fractions, solar_system, water_cycle, sorting_algorithms, logic_gates.
Otherwise set templateId to "structured_visual" and provide 3-5 interactive flowSteps or stepProof steps with short, punchy visual captions (NO long paragraphs).
Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            templateId: { type: "string" },
            category: { type: "string", enum: ["physics", "chemistry", "biology", "mathematics", "geography", "computer_science"] },
            format: { type: "string", enum: ["simulation", "diagram", "3d_model", "builder", "algorithm", "graph", "flowchart", "timeline", "comparison"] },
            title: { type: "string" },
            oneLineHook: { type: "string" },
            modelNote: { type: "string" },
            hotspots: { type: "array", items: { type: "object", properties: { id: { type: "string" }, label: { type: "string" }, shortNote: { type: "string" } }, required: ["id", "label", "shortNote"] } },
            flowSteps: { type: "array", items: { type: "object", properties: { id: { type: "string" }, title: { type: "string" }, caption: { type: "string" }, badge: { type: "string" } }, required: ["id", "title", "caption"] } },
            stepProof: { type: "array", items: { type: "object", properties: { step: { type: "number" }, label: { type: "string" }, expression: { type: "string" }, why: { type: "string" } }, required: ["step", "label", "expression", "why"] } },
            realWorldApps: { type: "array", items: { type: "string" } },
            guidedPrompts: { type: "array", items: { type: "string" } },
            miniChallenge: {
              type: "object",
              properties: {
                prompt: { type: "string" },
                options: { type: "array", items: { type: "string" } },
                correctIndex: { type: "number" },
                explanation: { type: "string" },
                hint: { type: "string" },
              },
              required: ["prompt", "options", "correctIndex", "explanation", "hint"],
            },
          },
          required: ["templateId", "category", "format", "title", "oneLineHook", "modelNote", "hotspots", "miniChallenge"],
        };
        const rawSpec = await invokeStructuredJSON(prompt, schema);
        return jsonResponse(req, {
          spec: { ...rawSpec, subject: data.subject, concept: data.concept, source: "live_ai" },
        });
      }

      case "evaluateVisualActivity": {
        const schemaIn = z.object({
          activityType: z.enum(["whiteboard_sketch", "drag_drop", "visual_exam"]),
          subject: z.string().min(1).max(80),
          concept: z.string().min(1).max(160),
          studentNotes: z.string().max(1500),
          interactionSummary: z.string().max(1500),
          sketchDataUrl: z.string().max(650000).optional(),
        });
        const data = schemaIn.parse(rawData);
        let filePayload: AttachedFile | undefined;
        if (data.sketchDataUrl && data.sketchDataUrl.startsWith("data:image/png;base64,")) {
          const b64 = data.sketchDataUrl.slice("data:image/png;base64,".length);
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          filePayload = { mimeType: "image/png", bytes, fileName: "whiteboard-sketch.png" };
        }
        const prompt = `Evaluate this ${grade} student's interactive visual activity (${data.activityType}) on ${data.subject} / "${data.concept}".
Interaction summary: ${data.interactionSummary}
Student reasoning/caption: "${data.studentNotes}"
Return concise visual AI feedback (NO long paragraphs): score (0-100), verdict (mastered|almost|misconception|needs_review), headline, shortTakeaway, and 2-3 stepDiffs comparing studentValue vs correctValue with status (correct|error|missing) and a crisp 1-sentence note. Return JSON only.`;
        const schema = {
          type: "object",
          properties: {
            score: { type: "number" },
            verdict: { type: "string", enum: ["mastered", "almost", "misconception", "needs_review"] },
            headline: { type: "string" },
            shortTakeaway: { type: "string" },
            stepDiffs: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  stepLabel: { type: "string" },
                  studentValue: { type: "string" },
                  correctValue: { type: "string" },
                  status: { type: "string", enum: ["correct", "error", "missing"] },
                  note: { type: "string" },
                },
                required: ["stepLabel", "studentValue", "correctValue", "status", "note"],
              },
            },
          },
          required: ["score", "verdict", "headline", "shortTakeaway", "stepDiffs"],
        };
        const evaluated = await invokeStructuredJSON(prompt, schema, filePayload);
        return jsonResponse(req, { feedback: { ...evaluated, source: "live_ai" } });
      }

      case "purgeV2Data": {
        await Promise.all([
          db.from("knowledge_gaps").delete().eq("user_id", user.id),
          db.from("cognitive_profiles").delete().eq("user_id", user.id),
          db.from("tutor_threads").delete().eq("user_id", user.id),
          db.from("exam_attempts").delete().eq("user_id", user.id),
          db.from("arena_runs").delete().eq("user_id", user.id),
          db.from("arena_progress").delete().eq("user_id", user.id),
          db.from("what_if_scenarios").delete().eq("user_id", user.id),
          db.from("study_plan_items").delete().eq("user_id", user.id),
          db.from("learning_insights").delete().eq("user_id", user.id),
          db.from("classroom_members").delete().eq("student_id", user.id),
        ]);
        await db.from("study_plans").delete().eq("user_id", user.id);
        return jsonResponse(req, { ok: true });
      }

      default:
        throw new HttpError(`Unknown action: ${action}`, 400);
    }
  } catch (error) {
    if (error instanceof z.ZodError) return jsonResponse(req, { error: error.issues[0]?.message || "Invalid input." }, 400);
    if (error instanceof HttpError || error instanceof AiServiceError) return jsonResponse(req, { error: error.message }, error.status);
    console.error("[aha-intel] error:", error instanceof Error ? error.message : String(error));
    return jsonResponse(req, { error: "Unexpected server error. Please try again." }, 500);
  }
});
