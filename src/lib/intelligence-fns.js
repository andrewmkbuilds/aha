import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { consolidateMisconceptions, evaluateExplanation } from "@/lib/aha.server";
import {
  computeForgetting,
  computeGenome,
  genomeHistory,
  labelFromDescription,
  slugify,
} from "@/lib/intelligence.server";

function profileOf(user) {
  const extra = user?.data && typeof user.data === "object" ? user.data : {};
  return { ...user, ...extra };
}

const norm = (s) => (s || "").trim().toLowerCase();

async function loadInputs(base44) {
  const [conceptsP, sessionsP, questionsP, explanationsP, patternsP, snapshotsP] = await Promise.all([
    base44.entities.Concept.list({ sort: "-mastery_score", limit: 200 }),
    base44.entities.LearningSession.list({ sort: "-created_date", limit: 100 }),
    base44.entities.Question.list({ sort: "-created_date", limit: 400 }),
    base44.entities.ExplanationAttempt.list({ sort: "-created_date", limit: 60 }),
    base44.entities.MisconceptionPattern.list({ sort: "-frequency", limit: 100 }),
    base44.entities.GenomeSnapshot.list({ sort: "-captured_at", limit: 60 }),
  ]);
  return {
    concepts: conceptsP.items || [],
    sessions: sessionsP.items || [],
    questions: questionsP.items || [],
    explanations: explanationsP.items || [],
    patterns: patternsP.items || [],
    snapshots: snapshotsP.items || [],
  };
}

function scoreFields(genome) {
  const byKey = Object.fromEntries(genome.dimensions.map((d) => [d.key, d.value]));
  const fields = {};
  ["conceptual", "application", "retention", "reasoning", "consistency"].forEach((key) => {
    if (typeof byKey[key] === "number") fields[key] = byKey[key];
  });
  return fields;
}

function sampleFields(genome) {
  return Object.fromEntries(genome.dimensions.map((d) => [d.key, d.sample]));
}

function tokens(value) {
  return new Set(
    (value || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3),
  );
}

function similarNames(a, b) {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return false;
  let shared = 0;
  A.forEach((word) => {
    if (B.has(word)) shared += 1;
  });
  return shared >= 2;
}

/**
 * One-time backfill from stored diagnoses so a returning student sees their
 * existing patterns immediately. No AI: every field comes from the recorded
 * misconception rows themselves.
 */
async function backfillPatterns(base44, excludeSessionId) {
  const page = await base44.entities.Misconception.list({ sort: "created_date", limit: 200 });
  const rows = (page.items || []).filter((m) => m.session_id !== excludeSessionId && m.description);
  if (!rows.length) return 0;

  const groups = new Map();
  rows.forEach((m) => {
    const key = `${norm(m.concept)}|${slugify(m.description)}`.slice(0, 180);
    const entry = groups.get(key) || {
      concept: m.concept || "General",
      subject: m.subject || "",
      description: m.description,
      name: labelFromDescription(m.description),
      frequency: 0,
      first: m.created_date,
      last: m.created_date,
      resolved: true,
      evidence: [],
    };
    entry.frequency += 1;
    if (new Date(m.created_date) < new Date(entry.first)) entry.first = m.created_date;
    if (new Date(m.created_date) > new Date(entry.last)) entry.last = m.created_date;
    if (!m.resolved) entry.resolved = false;
    if (m.evidence) {
      entry.evidence.push({
        session_id: m.session_id,
        quote: String(m.evidence).slice(0, 240),
        observed_at: m.created_date,
      });
    }
    groups.set(key, entry);
  });

  let created = 0;
  for (const entry of groups.values()) {
    if (created >= 40) break;
    await base44.entities.MisconceptionPattern.create({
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
      resolved_at: entry.resolved ? entry.last : "",
      origin: "diagnosis",
      evidence: entry.evidence.slice(-3),
    });
    created += 1;
  }
  return created;
}

async function buildObservations(base44, session, questions) {
  const page = await base44.entities.Misconception.filter({ session_id: session.id }, { limit: 20 });
  const rows = page.items || [];
  const wrong = questions.filter((q) => q.session_id === session.id && q.is_correct === false);

  const observations = rows.map((m) => ({
    concept: m.concept || session.concept,
    quote: (m.evidence || "").trim() || "(no answer recorded)",
    note: m.description || "",
  }));

  wrong.forEach((q) => {
    if (observations.length >= 6) return;
    if (observations.some((o) => o.quote === (q.student_response || "").trim())) return;
    observations.push({
      concept: q.concept || session.concept,
      quote: (q.student_response || "").trim() || "(blank answer)",
      note: q.feedback || `Answered "${q.prompt}" incorrectly.`,
    });
  });

  return observations.filter((o) => o.note).slice(0, 6);
}

/* ------------------------------------------------------------------ */
/* The Understanding Engine payload                                    */
/* ------------------------------------------------------------------ */

export const getIntelligence = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const inputs = await loadInputs(base44);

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

    return {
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
        overall: a.overall,
        attempt_number: a.attempt_number,
        created_date: a.created_date,
        words: (a.response || "").trim().split(/\s+/).filter(Boolean).length,
      })),
      verified: inputs.concepts
        .filter((c) => c.mastery_status === "mastered")
        .map((c) => ({
          id: c.id,
          name: c.name,
          subject: c.subject,
          mastery_score: c.mastery_score || 0,
          attempts: c.attempts || 0,
          last_reviewed: c.last_reviewed,
        })),
      counts,
    };
  });

/* ------------------------------------------------------------------ */
/* After a session: build patterns, then snapshot the genome           */
/* ------------------------------------------------------------------ */

export const syncSessionIntelligence = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ sessionId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);
    const session = await base44.entities.LearningSession.get(data.sessionId);
    const inputs = await loadInputs(base44);

    const synced = inputs.patterns.some((p) =>
      (p.evidence || []).some((e) => e.session_id === session.id),
    );

    let created = 0;
    let updated = 0;
    let aiError = null;
    let patterns = [];

    if (!synced) {
      if (!inputs.patterns.length) {
        const backfilled = await backfillPatterns(base44, session.id);
        if (backfilled) {
          const fresh = await base44.entities.MisconceptionPattern.list({ sort: "-frequency", limit: 100 });
          inputs.patterns = fresh.items || [];
        }
      }

      const observations = await buildObservations(base44, session, inputs.questions);

      if (observations.length) {
        try {
          const result = await consolidateMisconceptions(base44, {
            subject: session.subject,
            concept: session.concept,
            grade: session.grade_level || profile.grade_level,
            observations,
            existing: inputs.patterns,
          });
          patterns = result.patterns.map((p) => ({ ...p, origin: "ai" }));
        } catch (error) {
          aiError = error?.message || "AI analysis is unavailable right now.";
          patterns = observations.map((o) => ({
            name: labelFromDescription(o.note),
            description: o.note,
            reasoning_error: o.note,
            correct_reasoning: "",
            concept: o.concept,
            related_concepts: [],
            prerequisite_gaps: [],
            evidence_quote: o.quote,
            origin: "diagnosis",
          }));
        }

        const now = new Date().toISOString();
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
            await base44.entities.MisconceptionPattern.update(match.id, {
              frequency: (match.frequency || 0) + 1,
              last_observed: now,
              status: "recurring",
              resolved_at: "",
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
            });
            updated += 1;
          } else {
            await base44.entities.MisconceptionPattern.create({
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

        // A verified mastery session that did not repeat the pattern is the
        // only evidence that closes it.
        if (session.mastery_status === "mastered") {
          const open = inputs.patterns.filter(
            (p) => norm(p.concept) === norm(session.concept) && p.status !== "resolved",
          );
          for (const item of open) {
            const observedNow = patterns.some(
              (p) => slugify(p.name) === item.key || similarNames(p.name, item.name),
            );
            if (!observedNow) {
              await base44.entities.MisconceptionPattern.update(item.id, {
                status: "resolved",
                resolved_at: now,
              });
            }
          }
        }
      }
    }

    const genome = computeGenome(inputs);
    if (!synced) {
      await base44.entities.GenomeSnapshot.create({
        captured_at: new Date().toISOString(),
        trigger: "session",
        ...scoreFields(genome),
        samples: sampleFields(genome),
      });
    }

    return { synced, created, updated, aiError, genome };
  });

/* ------------------------------------------------------------------ */
/* Explain It Back                                                     */
/* ------------------------------------------------------------------ */

export const evaluateExplanationAttempt = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      subject: z.string().min(1).max(80),
      concept: z.string().min(2).max(160),
      response: z.string().min(40).max(6000),
      session_id: z.string().max(120).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);

    const evaluation = await evaluateExplanation(base44, {
      subject: data.subject,
      concept: data.concept,
      grade: profile.grade_level,
      response: data.response,
    });

    const prior = await base44.entities.ExplanationAttempt.filter(
      { concept: data.concept },
      { limit: 50 },
    );
    const attemptNumber = (prior.items || []).length + 1;

    const attempt = await base44.entities.ExplanationAttempt.create({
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
      session_id: data.session_id,
      evaluated_at: new Date().toISOString(),
    });

    const inputs = await loadInputs(base44);
    const genome = computeGenome(inputs);
    await base44.entities.GenomeSnapshot.create({
      captured_at: new Date().toISOString(),
      trigger: "explanation",
      ...scoreFields(genome),
      samples: sampleFields(genome),
    });

    return { attempt, genome };
  });