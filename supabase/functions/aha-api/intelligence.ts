/**
 * Deterministic learning intelligence.
 * Every number here is derived strictly from persisted PostgreSQL records:
 * no AI guesswork, no random values, and predictions (Forgetting Radar) are labelled clearly.
 */

import type {
  ConceptRow,
  ExplanationAttemptRow,
  GenomeSnapshotRow,
  LearningSessionRow,
  QuestionRow,
} from "./types.ts";

const DAY = 86_400_000;
const clamp = (n: number, min = 0, max = 100): number => Math.max(min, Math.min(max, n));
const round = (n: number): number => Math.round(n);
const norm = (s?: string | null): string => (s || "").trim().toLowerCase();

const answered = (q: QuestionRow): boolean => q.is_correct === true || q.is_correct === false;
const accuracy = (items: QuestionRow[]): number | null =>
  items.length ? (items.filter((q) => q.is_correct).length / items.length) * 100 : null;
const average = (values: number[]): number | null =>
  values.length ? values.reduce((n, x) => n + x, 0) / values.length : null;
const dayKey = (iso?: string | null): string => (iso || "").slice(0, 10);
const weekIndex = (iso?: string | null): number | null => {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  return Number.isFinite(t) ? Math.floor(t / (7 * DAY)) : null;
};

export function slugify(value?: string | null): string {
  return (value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 64);
}

export function labelFromDescription(description?: string | null): string {
  const clean = (description || "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^you\s+/i, "");
  const firstClause = clean.split(/[,.;:]/)[0] || clean;
  const label = firstClause.length > 58 ? `${firstClause.slice(0, 55).trim()}…` : firstClause;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export type GenomeDimensionKey = "conceptual" | "application" | "retention" | "reasoning" | "consistency";

const DIMENSION_META: Record<GenomeDimensionKey, { label: string; explanation: string; basis: string }> = {
  conceptual: {
    label: "Conceptual understanding",
    explanation:
      "Blends the mastery AHA has recorded for each concept (60%) with how accurately you answered diagnostic questions (40%).",
    basis: "Verified mastery scores and diagnostic answers",
  },
  application: {
    label: "Application",
    explanation:
      "Accuracy on the challenge and transfer questions, where you had to apply the idea yourself instead of recognising it.",
    basis: "Challenge and transfer answers",
  },
  retention: {
    label: "Retention",
    explanation:
      "Compares your mastery on a concept when you came back to it after a break against your earlier score on the same concept.",
    basis: "Concepts you have studied more than once",
  },
  reasoning: {
    label: "Reasoning",
    explanation:
      "Blends how your written explanations score (60%) with accuracy on the questions that asked you to explain your thinking (40%).",
    basis: "Explain It Back scores and short answers",
  },
  consistency: {
    label: "Consistency",
    explanation:
      "Counts the separate days and weeks you actually studied over the last four weeks. It measures habit, not ability.",
    basis: "Session dates in the last 28 days",
  },
};

export function computeGenome({
  concepts = [],
  sessions = [],
  questions = [],
  explanations = [],
}: {
  concepts?: ConceptRow[];
  sessions?: LearningSessionRow[];
  questions?: QuestionRow[];
  explanations?: ExplanationAttemptRow[];
} = {}) {
  const completed = sessions.filter((s) => s.status === "completed");
  const graded = questions.filter(answered);
  const diagnostics = graded.filter((q) => q.phase === "diagnostic");
  const applied = graded.filter((q) => q.phase === "challenge" || q.phase === "transfer");
  const shortAnswers = graded.filter((q) => q.type === "short_answer" || q.phase === "transfer");

  const masteryConcepts = concepts.filter((c) => (c.attempts || 0) > 0);
  const avgMastery = average(masteryConcepts.map((c) => clamp(Number(c.mastery_score) || 0)));
  const diagnosticAccuracy = accuracy(diagnostics);

  let conceptual: number | null = null;
  if (avgMastery !== null && diagnosticAccuracy !== null) {
    conceptual = round(avgMastery * 0.6 + diagnosticAccuracy * 0.4);
  } else if (avgMastery !== null) {
    conceptual = round(avgMastery);
  } else if (diagnosticAccuracy !== null) {
    conceptual = round(diagnosticAccuracy);
  }

  const application = accuracy(applied);

  // Retention counts return visits: two completed sessions on the same concept >= 12 hours apart.
  const byConcept = new Map<string, LearningSessionRow[]>();
  completed.forEach((s) => {
    if (s.mastery_score === null || s.mastery_score === undefined) return;
    const key = `${norm(s.subject)}|${norm(s.concept)}`;
    const group = byConcept.get(key) ?? [];
    group.push(s);
    byConcept.set(key, group);
  });

  const held: number[] = [];
  byConcept.forEach((entries) => {
    if (entries.length < 2) return;
    const sorted = [...entries].sort(
      (a, b) =>
        new Date(a.completed_at || a.created_at).getTime() -
        new Date(b.completed_at || b.created_at).getTime(),
    );
    const previous = sorted[sorted.length - 2];
    const latest = sorted[sorted.length - 1];
    const gapDays =
      (new Date(latest.completed_at || latest.created_at).getTime() -
        new Date(previous.completed_at || previous.created_at).getTime()) /
      DAY;
    if (!(gapDays >= 0.5)) return;
    const before = clamp(Number(previous.mastery_score) || 0);
    const now = clamp(Number(latest.mastery_score) || 0);
    held.push(before > 0 ? clamp((now / before) * 100) : now > 0 ? 100 : 0);
  });
  const retention = held.length ? round(average(held) ?? 0) : null;

  const explainAvg = explanations.length
    ? average(explanations.map((e) => clamp(Number(e.overall) || 0)))
    : null;
  const shortAccuracy = accuracy(shortAnswers);
  let reasoning: number | null = null;
  if (explainAvg !== null && shortAccuracy !== null) {
    reasoning = round(explainAvg * 0.6 + shortAccuracy * 0.4);
  } else if (explainAvg !== null) {
    reasoning = round(explainAvg);
  } else if (shortAccuracy !== null) {
    reasoning = round(shortAccuracy);
  }

  const cutoff = Date.now() - 28 * DAY;
  const recent = sessions.filter((s) => new Date(s.created_at).getTime() >= cutoff);
  const days = new Set(recent.map((s) => dayKey(s.created_at)).filter(Boolean));
  const weeks = new Set(recent.map((s) => weekIndex(s.created_at)).filter((w): w is number => w !== null));
  const consistency = sessions.length
    ? round(clamp((days.size / 12) * 100) * 0.6 + clamp((weeks.size / 4) * 100) * 0.4)
    : null;

  const values: Record<GenomeDimensionKey, { value: number | null; sample: number }> = {
    conceptual: { value: conceptual, sample: masteryConcepts.length + diagnostics.length },
    application: { value: application === null ? null : round(application), sample: applied.length },
    retention: { value: retention, sample: held.length },
    reasoning: { value: reasoning, sample: explanations.length + shortAnswers.length },
    consistency: { value: consistency, sample: sessions.length },
  };

  const dimensions = (Object.keys(DIMENSION_META) as GenomeDimensionKey[]).map((key) => {
    const meta = DIMENSION_META[key];
    const entry = values[key];
    return {
      key,
      label: meta.label,
      explanation: meta.explanation,
      basis: meta.basis,
      value: entry.value,
      sample: entry.sample,
      insufficient: entry.value === null || entry.sample < 3,
    };
  });

  return {
    dimensions,
    evidence: {
      concepts: concepts.length,
      sessions: sessions.length,
      completedSessions: completed.length,
      answers: graded.length,
      explanations: explanations.length,
    },
  };
}

export function genomeHistory(snapshots: GenomeSnapshotRow[] = []) {
  return [...snapshots]
    .filter((s) => s.captured_at)
    .sort((a, b) => new Date(a.captured_at).getTime() - new Date(b.captured_at).getTime())
    .map((s) => ({
      at: s.captured_at,
      label: new Date(s.captured_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      conceptual: s.conceptual !== null && s.conceptual !== undefined ? Number(s.conceptual) : null,
      application: s.application !== null && s.application !== undefined ? Number(s.application) : null,
      retention: s.retention !== null && s.retention !== undefined ? Number(s.retention) : null,
      reasoning: s.reasoning !== null && s.reasoning !== undefined ? Number(s.reasoning) : null,
      consistency: s.consistency !== null && s.consistency !== undefined ? Number(s.consistency) : null,
    }))
    .slice(-30);
}

export function computeForgetting({
  concepts = [],
  questions = [],
  now = Date.now(),
}: {
  concepts?: ConceptRow[];
  questions?: QuestionRow[];
  now?: number;
} = {}) {
  const byConcept = new Map<string, QuestionRow[]>();
  questions.filter(answered).forEach((q) => {
    const key = norm(q.concept);
    if (!key) return;
    const list = byConcept.get(key) ?? [];
    list.push(q);
    byConcept.set(key, list);
  });

  return concepts
    .filter((c) => (c.attempts || 0) > 0)
    .map((c) => {
      const related = byConcept.get(norm(c.name)) || [];
      const failures = related.filter((q) => !q.is_correct).length;
      const hints = related.reduce((n, q) => n + (q.hints_used || 0), 0);
      const last = c.last_reviewed ? new Date(c.last_reviewed).getTime() : null;
      const daysSince = last ? Math.max(0, (now - last) / DAY) : 30;
      const mastery = clamp(Number(c.mastery_score) || 0);
      const verified = c.mastery_status === "mastered";

      let halfLife = 4 + (mastery / 100) * 24;
      if (verified) halfLife += 6;
      if (c.mastery_status === "needs_improvement") halfLife -= 2;
      halfLife = Math.max(1.5, halfLife);
      const failureFactor = 1 / (1 + 0.22 * failures);
      const hintFactor = Math.max(0.7, 1 - 0.05 * hints);

      const retention = clamp(
        (mastery / 100) * Math.pow(0.5, daysSince / (halfLife * failureFactor)) * 100 * hintFactor,
      );

      let status: "strong" | "reinforce" | "at_risk" | "needs_review";
      if (!verified && retention < 45) status = "needs_review";
      else if (retention >= 70) status = "strong";
      else if (retention >= 45) status = "reinforce";
      else if (retention >= 25) status = "at_risk";
      else status = "needs_review";

      const factors = [
        daysSince < 1
          ? "Reviewed today"
          : `Last reviewed ${round(daysSince)} day${round(daysSince) === 1 ? "" : "s"} ago`,
        `Recorded mastery ${round(mastery)}%`,
        failures ? `${failures} incorrect answer${failures === 1 ? "" : "s"} on this concept` : null,
        hints ? `${hints} hint${hints === 1 ? "" : "s"} used` : null,
        verified ? "Verified by a transfer question" : "Not yet verified by a transfer question",
      ].filter((x): x is string => Boolean(x));

      return {
        id: c.id,
        name: c.name,
        subject: c.subject,
        topic: c.topic,
        mastery: round(mastery),
        retention: round(retention),
        daysSince: Math.round(daysSince * 10) / 10,
        status,
        verified,
        attempts: c.attempts || 0,
        factors,
      };
    })
    .sort((a, b) => a.retention - b.retention);
}
