/**
 * Deterministic learning intelligence. Every number here is derived from stored
 * records only: no AI, no random values, no estimates presented as measurements.
 * Predictions (Forgetting Radar) are computed separately and labelled as such.
 */

const DAY = 86400000;
const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, n));
const round = (n) => Math.round(n);
const norm = (s) => (s || "").trim().toLowerCase();

const answered = (q) => q.is_correct === true || q.is_correct === false;
const accuracy = (list) => (list.length ? (list.filter((q) => q.is_correct).length / list.length) * 100 : null);
const average = (list) => (list.length ? list.reduce((n, x) => n + x, 0) / list.length : null);
const dayKey = (iso) => (iso || "").slice(0, 10);
const weekIndex = (iso) => {
  const t = new Date(iso).getTime();
  return Number.isFinite(t) ? Math.floor(t / (7 * DAY)) : null;
};

export function slugify(value) {
  return (value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 64);
}

/** A readable label from a diagnosis sentence, without inventing anything. */
export function labelFromDescription(description) {
  const clean = (description || "").replace(/\s+/g, " ").trim().replace(/^you\s+/i, "");
  const firstClause = clean.split(/[,.;:]/)[0] || clean;
  const label = firstClause.length > 58 ? `${firstClause.slice(0, 55).trim()}…` : firstClause;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/* ------------------------------------------------------------------ */
/* Learning Genome                                                     */
/* ------------------------------------------------------------------ */

const DIMENSION_META = {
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

export function computeGenome({ concepts = [], sessions = [], questions = [], explanations = [] } = {}) {
  const completed = sessions.filter((s) => s.status === "completed");
  const graded = questions.filter(answered);
  const diagnostics = graded.filter((q) => q.phase === "diagnostic");
  const applied = graded.filter((q) => q.phase === "challenge" || q.phase === "transfer");
  const shortAnswers = graded.filter((q) => q.type === "short_answer" || q.phase === "transfer");

  const masteryConcepts = concepts.filter((c) => (c.attempts || 0) > 0);
  const avgMastery = average(masteryConcepts.map((c) => clamp(c.mastery_score || 0)));
  const diagnosticAccuracy = accuracy(diagnostics);

  let conceptual = null;
  if (avgMastery !== null && diagnosticAccuracy !== null) conceptual = round(avgMastery * 0.6 + diagnosticAccuracy * 0.4);
  else if (avgMastery !== null) conceptual = round(avgMastery);
  else if (diagnosticAccuracy !== null) conceptual = round(diagnosticAccuracy);

  const application = accuracy(applied);

  // Retention only counts a real return visit: two completed sessions on the
  // same concept, at least half a day apart.
  const byConcept = new Map();
  completed.forEach((s) => {
    if (typeof s.mastery_score !== "number") return;
    const key = `${norm(s.subject)}|${norm(s.concept)}`;
    if (!byConcept.has(key)) byConcept.set(key, []);
    byConcept.get(key).push(s);
  });
  const held = [];
  byConcept.forEach((list) => {
    if (list.length < 2) return;
    const sorted = [...list].sort(
      (a, b) => new Date(a.completed_at || a.created_date) - new Date(b.completed_at || b.created_date),
    );
    const previous = sorted[sorted.length - 2];
    const latest = sorted[sorted.length - 1];
    const gapDays =
      (new Date(latest.completed_at || latest.created_date) -
        new Date(previous.completed_at || previous.created_date)) /
      DAY;
    if (!(gapDays >= 0.5)) return;
    const before = clamp(previous.mastery_score || 0);
    const now = clamp(latest.mastery_score || 0);
    held.push(before > 0 ? clamp((now / before) * 100) : now > 0 ? 100 : 0);
  });
  const retention = held.length ? round(average(held)) : null;

  const explainAvg = explanations.length ? average(explanations.map((e) => clamp(e.overall || 0))) : null;
  const shortAccuracy = accuracy(shortAnswers);
  let reasoning = null;
  if (explainAvg !== null && shortAccuracy !== null) reasoning = round(explainAvg * 0.6 + shortAccuracy * 0.4);
  else if (explainAvg !== null) reasoning = round(explainAvg);
  else if (shortAccuracy !== null) reasoning = round(shortAccuracy);

  const cutoff = Date.now() - 28 * DAY;
  const recent = sessions.filter((s) => new Date(s.created_date).getTime() >= cutoff);
  const days = new Set(recent.map((s) => dayKey(s.created_date)).filter(Boolean));
  const weeks = new Set(recent.map((s) => weekIndex(s.created_date)).filter((w) => w !== null));
  const consistency = sessions.length
    ? round(clamp((days.size / 12) * 100) * 0.6 + clamp((weeks.size / 4) * 100) * 0.4)
    : null;

  const values = {
    conceptual: { value: conceptual, sample: masteryConcepts.length + diagnostics.length },
    application: { value: application === null ? null : round(application), sample: applied.length },
    retention: { value: retention, sample: held.length },
    reasoning: { value: reasoning, sample: explanations.length + shortAnswers.length },
    consistency: { value: consistency, sample: sessions.length },
  };

  const dimensions = Object.keys(DIMENSION_META).map((key) => {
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

export function genomeHistory(snapshots = []) {
  return [...snapshots]
    .filter((s) => s.captured_at)
    .sort((a, b) => new Date(a.captured_at) - new Date(b.captured_at))
    .map((s) => ({
      at: s.captured_at,
      label: new Date(s.captured_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      conceptual: typeof s.conceptual === "number" ? s.conceptual : null,
      application: typeof s.application === "number" ? s.application : null,
      retention: typeof s.retention === "number" ? s.retention : null,
      reasoning: typeof s.reasoning === "number" ? s.reasoning : null,
      consistency: typeof s.consistency === "number" ? s.consistency : null,
    }))
    .slice(-30);
}

/* ------------------------------------------------------------------ */
/* Forgetting Radar                                                    */
/* ------------------------------------------------------------------ */

export const FORGETTING_STATUS = {
  strong: { label: "Strong", hex: "#10B981" },
  reinforce: { label: "Reinforcement recommended", hex: "#22D3EE" },
  at_risk: { label: "At risk", hex: "#F59E0B" },
  needs_review: { label: "Needs review", hex: "#F43F5E" },
};

/**
 * A prediction, not a measurement: mastery decays with time since the last
 * review, faster for weak concepts and for concepts with recorded failures.
 */
export function computeForgetting({ concepts = [], questions = [], now = Date.now() } = {}) {
  const byConcept = new Map();
  questions.filter(answered).forEach((q) => {
    const key = norm(q.concept);
    if (!key) return;
    if (!byConcept.has(key)) byConcept.set(key, []);
    byConcept.get(key).push(q);
  });

  return concepts
    .filter((c) => (c.attempts || 0) > 0)
    .map((c) => {
      const related = byConcept.get(norm(c.name)) || [];
      const failures = related.filter((q) => !q.is_correct).length;
      const hints = related.reduce((n, q) => n + (q.hints_used || 0), 0);
      const last = c.last_reviewed ? new Date(c.last_reviewed).getTime() : null;
      const daysSince = last ? Math.max(0, (now - last) / DAY) : 30;
      const mastery = clamp(c.mastery_score || 0);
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

      let status;
      if (!verified && retention < 45) status = "needs_review";
      else if (retention >= 70) status = "strong";
      else if (retention >= 45) status = "reinforce";
      else if (retention >= 25) status = "at_risk";
      else status = "needs_review";

      const factors = [
        daysSince < 1 ? "Reviewed today" : `Last reviewed ${round(daysSince)} day${round(daysSince) === 1 ? "" : "s"} ago`,
        `Recorded mastery ${round(mastery)}%`,
        failures ? `${failures} incorrect answer${failures === 1 ? "" : "s"} on this concept` : null,
        hints ? `${hints} hint${hints === 1 ? "" : "s"} used` : null,
        verified ? "Verified by a transfer question" : "Not yet verified by a transfer question",
      ].filter(Boolean);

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