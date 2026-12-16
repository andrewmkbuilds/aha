import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  analyseAndTeach,
  evaluateUnderstanding,
  extractMaterial,
  generateDiagnosticQuestions,
  generateHint,
  generateQuestion,
  generateRecommendations,
  generateRevisionPlan,
  gradeAnswer,
  tutorReply,
} from "@/lib/aha.server";

const STYLES = ["simple", "step_by_step", "real_world", "visual", "analogy"];
const LEVELS = ["easy", "medium", "hard"];
const MAX_CHALLENGES = 3;

function profileOf(user) {
  const extra = user?.data && typeof user.data === "object" ? user.data : {};
  return { ...user, ...extra };
}

function publicQuestion(q) {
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
    order_index: q.order_index || 0,
  };
}

function nextDifficulty(current, accuracy, count) {
  const idx = LEVELS.indexOf(current);
  if (count === 0) return current;
  if (accuracy >= 0.8 && idx < 2) return LEVELS[idx + 1];
  if (accuracy <= 0.35 && idx > 0) return LEVELS[idx - 1];
  return current;
}

async function ownSession(base44, sessionId) {
  const session = await base44.entities.LearningSession.get(sessionId);
  if (!session) throw new Error("That session could not be found.");
  return session;
}

async function sessionQuestions(base44, sessionId) {
  const page = await base44.entities.Question.filter({ session_id: sessionId }, { sort: "order_index", limit: 100 });
  return page.items || [];
}

/* ------------------------------------------------------------------ */
/* Session lifecycle                                                   */
/* ------------------------------------------------------------------ */

export const startSession = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      subject: z.string().min(1).max(80),
      topic: z.string().max(120).optional().default(""),
      concept: z.string().min(2).max(160),
      question: z.string().max(600).optional().default(""),
      difficulty: z.enum(LEVELS).optional().default("medium"),
      explanation_style: z.enum(STYLES).optional().default("simple"),
      material_id: z.string().max(120).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);

    let material = null;
    if (data.material_id) {
      try {
        material = await base44.entities.UploadedMaterial.get(data.material_id);
      } catch {
        material = null;
      }
    }

    const { questions } = await generateDiagnosticQuestions(base44, {
      subject: data.subject,
      concept: data.concept,
      question: data.question,
      difficulty: data.difficulty,
      grade: profile.grade_level,
      material,
    });

    if (!questions.length) {
      throw new Error("AHA could not build diagnostic questions for that concept. Try rephrasing it.");
    }

    const session = await base44.entities.LearningSession.create({
      subject: data.subject,
      topic: data.topic,
      concept: data.concept,
      question: data.question,
      difficulty: data.difficulty,
      explanation_style: data.explanation_style,
      status: "diagnosing",
      grade_level: profile.grade_level || "",
      material_id: data.material_id,
      started_at: new Date().toISOString(),
      question_count: 0,
      correct_count: 0,
      hint_count: 0,
      tutor_messages: [],
    });

    const created = await base44.entities.Question.bulkCreate(
      questions.map((q, i) => ({
        session_id: session.id,
        phase: "diagnostic",
        prompt: q.prompt,
        type: q.type,
        options: q.options,
        correct_answer: q.answer,
        difficulty: q.difficulty,
        concept: data.concept,
        tests: q.tests,
        order_index: i,
        hints_used: 0,
      })),
    );

    if (!created || !created.length) {
      await base44.entities.LearningSession.delete(session.id);
      throw new Error("AHA could not save the diagnostic questions. Please try again.");
    }

    return { session, questions: created.map(publicQuestion) };
  });

// Saves one diagnostic answer as it is given, so a reload or an interrupted
// session resumes at the same question instead of starting the diagnostic over.
export const saveDiagnosticDraft = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      sessionId: z.string().min(1),
      questionId: z.string().min(1),
      response: z.string().max(2000),
      timeSpent: z.number().min(0).max(3600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    await ownSession(base44, data.sessionId);
    const question = await base44.entities.Question.get(data.questionId);
    if (!question || question.session_id !== data.sessionId) {
      throw new Error("That question does not belong to this session.");
    }
    const patch = { student_response: data.response };
    if (typeof data.timeSpent === "number") patch.time_spent_seconds = data.timeSpent;
    await base44.entities.Question.update(question.id, patch);
    return { ok: true };
  });

export const submitDiagnostics = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      sessionId: z.string().min(1),
      answers: z
        .array(
          z.object({
            questionId: z.string().min(1),
            response: z.string().max(2000),
            timeSpent: z.number().min(0).max(3600).optional().default(0),
          }),
        )
        .min(1)
        .max(8),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);
    const session = await ownSession(base44, data.sessionId);
    const questions = (await sessionQuestions(base44, session.id)).filter((q) => q.phase === "diagnostic");

    const pairs = data.answers
      .map((a) => {
        const q = questions.find((x) => x.id === a.questionId);
        if (!q) return null;
        return {
          id: q.id,
          prompt: q.prompt,
          answer: q.correct_answer,
          response: a.response,
          tests: q.tests,
          timeSpent: a.timeSpent || 0,
        };
      })
      .filter(Boolean);

    if (!pairs.length) throw new Error("Those answers could not be matched to the session.");

    let material = null;
    if (session.material_id) {
      try {
        material = await base44.entities.UploadedMaterial.get(session.material_id);
      } catch {
        material = null;
      }
    }

    const result = await analyseAndTeach(base44, {
      subject: session.subject,
      concept: session.concept,
      grade: session.grade_level || profile.grade_level,
      style: session.explanation_style,
      difficulty: session.difficulty,
      material,
      pairs,
    });

    await base44.entities.Question.bulkUpdate(
      pairs.map((p, i) => {
        const mark = result.diagnosis.per_question.find((x) => x.index === i);
        return {
          id: p.id,
          student_response: p.response,
          time_spent_seconds: p.timeSpent,
          is_correct: mark ? mark.correct : false,
          feedback: mark ? mark.note : "",
        };
      }),
    );

    if (result.diagnosis.misconceptions.length) {
      await base44.entities.Misconception.bulkCreate(
        result.diagnosis.misconceptions.map((m) => ({
          session_id: session.id,
          subject: session.subject,
          concept: m.concept || session.concept,
          description: m.description,
          evidence: m.evidence,
          resolved: false,
        })),
      );
    }

    const updated = await base44.entities.LearningSession.update(session.id, {
      status: "rebuilding",
      topic: session.topic || result.topic,
      diagnosis: result.diagnosis,
      lesson: result.lesson,
      question_count: pairs.length,
      correct_count: result.diagnosis.per_question.filter((p) => p.correct).length,
    });

    return { session: updated, diagnosis: result.diagnosis, lesson: result.lesson };
  });

export const askTutor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ sessionId: z.string().min(1), message: z.string().min(1).max(1200) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);
    const session = await ownSession(base44, data.sessionId);
    const history = (session.tutor_messages || []).slice(-8);

    const reply = await tutorReply(base44, {
      session,
      history,
      message: data.message,
      grade: session.grade_level || profile.grade_level,
    });

    const messages = [
      ...(session.tutor_messages || []),
      { role: "student", content: data.message, at: new Date().toISOString() },
      { role: "aha", content: reply.reply, at: new Date().toISOString() },
    ].slice(-40);

    await base44.entities.LearningSession.update(session.id, { tutor_messages: messages });
    return reply;
  });

export const startChallenges = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ sessionId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const session = await ownSession(base44, data.sessionId);
    await base44.entities.LearningSession.update(session.id, { status: "challenging" });
    return { ok: true };
  });

export const nextChallenge = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ sessionId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);
    const session = await ownSession(base44, data.sessionId);
    const all = await sessionQuestions(base44, session.id);
    const challenges = all.filter((q) => q.phase === "challenge");
    const previous = all.map((q) => q.prompt);

    const answered = challenges.filter((q) => q.is_correct !== undefined && q.is_correct !== null);
    const accuracy = answered.length ? answered.filter((q) => q.is_correct).length / answered.length : 0;
    const difficulty = nextDifficulty(session.difficulty, accuracy, answered.length);

    const generated = await generateQuestion(base44, {
      session,
      difficulty,
      previous,
      kind: "challenge",
      grade: session.grade_level || profile.grade_level,
    });

    const created = await base44.entities.Question.create({
      session_id: session.id,
      phase: "challenge",
      prompt: generated.prompt,
      type: generated.type,
      options: generated.options,
      correct_answer: generated.answer,
      difficulty: generated.difficulty,
      concept: generated.concept_tag || session.concept,
      explanation: generated.explanation,
      hint: generated.hint,
      hints_used: 0,
      order_index: 10 + challenges.length,
    });

    return { question: publicQuestion(created), index: challenges.length + 1, total: MAX_CHALLENGES };
  });

export const submitAnswer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      questionId: z.string().min(1),
      response: z.string().max(2000),
      timeSpent: z.number().min(0).max(7200).optional().default(0),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);
    const question = await base44.entities.Question.get(data.questionId);
    if (!question) throw new Error("That question could not be found.");
    const session = await ownSession(base44, question.session_id);

    const grade = await gradeAnswer(base44, {
      question,
      response: data.response,
      concept: question.concept || session.concept,
      grade: session.grade_level || profile.grade_level,
    });

    await base44.entities.Question.update(question.id, {
      student_response: data.response,
      is_correct: grade.correct,
      feedback: grade.feedback,
      explanation: grade.explanation || question.explanation,
      time_spent_seconds: data.timeSpent,
    });

    if (question.phase === "challenge") {
      await base44.entities.LearningSession.update(session.id, {
        question_count: (session.question_count || 0) + 1,
        correct_count: (session.correct_count || 0) + (grade.correct ? 1 : 0),
      });
    }

    if (!grade.correct && grade.misconception) {
      await base44.entities.Misconception.create({
        session_id: session.id,
        subject: session.subject,
        concept: question.concept || session.concept,
        description: grade.misconception,
        evidence: data.response,
        resolved: false,
      });
    }

    return {
      correct: grade.correct,
      feedback: grade.feedback,
      correct_answer: grade.correct_answer,
      explanation: grade.explanation,
    };
  });

export const requestHint = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ questionId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);
    const question = await base44.entities.Question.get(data.questionId);
    if (!question) throw new Error("That question could not be found.");

    if (question.hint) return { hint: question.hint };

    const session = await ownSession(base44, question.session_id);
    const { hint } = await generateHint(base44, {
      question,
      concept: question.concept || session.concept,
      grade: session.grade_level || profile.grade_level,
    });

    await base44.entities.Question.update(question.id, { hint, hints_used: (question.hints_used || 0) + 1 });
    await base44.entities.LearningSession.update(session.id, { hint_count: (session.hint_count || 0) + 1 });

    return { hint };
  });

export const startVerification = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ sessionId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);
    const session = await ownSession(base44, data.sessionId);
    const all = await sessionQuestions(base44, session.id);
    const transfers = all.filter((q) => q.phase === "transfer");
    const existing = transfers.find((q) => !q.student_response) || transfers[transfers.length - 1];

    if (existing) {
      if (session.status !== "verifying") {
        await base44.entities.LearningSession.update(session.id, { status: "verifying" });
      }
      return { question: publicQuestion(existing) };
    }

    const generated = await generateQuestion(base44, {
      session,
      difficulty: session.difficulty === "hard" ? "hard" : "medium",
      previous: all.map((q) => q.prompt),
      kind: "transfer",
      grade: session.grade_level || profile.grade_level,
    });

    const created = await base44.entities.Question.create({
      session_id: session.id,
      phase: "transfer",
      prompt: generated.prompt,
      type: generated.type,
      options: generated.options,
      correct_answer: generated.answer,
      difficulty: generated.difficulty,
      concept: generated.concept_tag || session.concept,
      explanation: generated.explanation,
      hint: generated.hint,
      hints_used: 0,
      order_index: 90,
    });

    await base44.entities.LearningSession.update(session.id, { status: "verifying" });
    return { question: publicQuestion(created) };
  });

export const finishSession = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ sessionId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);
    const session = await ownSession(base44, data.sessionId);

    if (session.status === "completed" && session.verification) {
      return { session, verification: session.verification, alreadyComplete: true };
    }

    const questions = await sessionQuestions(base44, session.id);
    const verification = await evaluateUnderstanding(base44, {
      session,
      questions,
      hintsUsed: session.hint_count || 0,
      grade: session.grade_level || profile.grade_level,
    });

    const now = new Date().toISOString();
    // Session length comes from the answer times AHA actually recorded. The two
    // timestamps can span a session left open for hours, which says nothing about
    // study time, so they are only a capped fallback.
    const recorded = questions.reduce((total, q) => total + Math.max(0, q.time_spent_seconds || 0), 0);
    const stamped = Math.round((Date.parse(now) - Date.parse(session.started_at || now)) / 1000) || 0;
    const plausible = stamped > 0 && stamped <= 4 * 3600 ? stamped : 0;
    const duration = Math.min(recorded > 0 ? recorded : plausible, 4 * 3600);
    const subjectConcepts = await base44.entities.Concept.filter(
      { subject: session.subject },
      { limit: 200 },
    );
    const wanted = session.concept.trim().toLowerCase();
    const previous =
      (subjectConcepts.items || []).find((c) => (c.name || "").trim().toLowerCase() === wanted) || null;

    let concept;
    if (previous) {
      concept = await base44.entities.Concept.update(previous.id, {
        topic: previous.topic || session.topic || "",
        mastery_score: verification.mastery_score,
        mastery_status: verification.mastery_status,
        attempts: (previous.attempts || 0) + 1,
        last_reviewed: now,
        prerequisites: verification.prerequisites.length ? verification.prerequisites : previous.prerequisites || [],
        summary: verification.summary || previous.summary || "",
      });
    } else {
      concept = await base44.entities.Concept.create({
        subject: session.subject,
        topic: session.topic || "",
        name: session.concept,
        mastery_score: verification.mastery_score,
        mastery_status: verification.mastery_status,
        attempts: 1,
        last_reviewed: now,
        prerequisites: verification.prerequisites,
        summary: verification.summary,
      });
    }

    await base44.entities.LearningProgress.create({
      subject: session.subject,
      concept: session.concept,
      previous_mastery: previous ? previous.mastery_score || 0 : 0,
      current_mastery: verification.mastery_score,
      session_id: session.id,
      mastery_status: verification.mastery_status,
    });

    if (["mastered", "almost_mastered"].includes(verification.mastery_status)) {
      await base44.entities.Misconception.updateMany(
        { session_id: session.id, resolved: false },
        { $set: { resolved: true, resolved_at: now } },
      );
    }

    const updated = await base44.entities.LearningSession.update(session.id, {
      status: "completed",
      completed_at: now,
      duration_seconds: duration,
      mastery_score: verification.mastery_score,
      mastery_status: verification.mastery_status,
      verification,
    });

    return { session: updated, verification, concept };
  });

/* ------------------------------------------------------------------ */
/* Reads the workspace needs (answers stripped)                        */
/* ------------------------------------------------------------------ */

export const getSessionState = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ sessionId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const session = await ownSession(base44, data.sessionId);
    const questions = await sessionQuestions(base44, session.id);
    return {
      session,
      questions: questions.map(publicQuestion),
      misconceptions: (
        await base44.entities.Misconception.filter({ session_id: session.id }, { limit: 20 })
      ).items || [],
    };
  });

/* ------------------------------------------------------------------ */
/* Recommendations + revision                                          */
/* ------------------------------------------------------------------ */

export const recommendNext = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);

    const [conceptsPage, sessionsPage, misconceptionsPage] = await Promise.all([
      base44.entities.Concept.list({ sort: "-updated_date", limit: 40 }),
      base44.entities.LearningSession.list({ sort: "-created_date", limit: 10 }),
      base44.entities.Misconception.filter({ resolved: false }, { limit: 20 }),
    ]);

    const concepts = conceptsPage.items || [];
    const sessions = sessionsPage.items || [];

    if (!concepts.length) {
      return { recommendations: [], empty: true, subjects: profile.preferred_subjects || [] };
    }

    const result = await generateRecommendations(base44, {
      profile,
      concepts,
      sessions,
      misconceptions: misconceptionsPage.items || [],
    });

    return { ...result, empty: false };
  });

export const buildRevisionPlan = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const profile = profileOf(context.user);

    const [conceptsPage, misconceptionsPage, wrongPage] = await Promise.all([
      base44.entities.Concept.list({ sort: "mastery_score", limit: 40 }),
      base44.entities.Misconception.filter({ resolved: false }, { limit: 20 }),
      base44.entities.Question.filter({ is_correct: false }, { sort: "-created_date", limit: 20 }),
    ]);

    const concepts = conceptsPage.items || [];

    if (!concepts.length) {
      return { items: [], summary: "", empty: true };
    }

    const result = await generateRevisionPlan(base44, {
      profile,
      concepts,
      misconceptions: misconceptionsPage.items || [],
      mistakes: wrongPage.items || [],
    });

    return { ...result, empty: false };
  });

/* ------------------------------------------------------------------ */
/* Study material                                                      */
/* ------------------------------------------------------------------ */

export const processMaterial = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      file_uri: z.string().min(1).max(2000),
      file_name: z.string().min(1).max(200),
      file_type: z.string().max(120).optional().default(""),
      subject: z.string().max(80).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();

    const created = await base44.entities.UploadedMaterial.create({
      file_name: data.file_name,
      file_type: data.file_type,
      file_uri: data.file_uri,
      subject: data.subject,
      extraction_status: "processing",
    });

    try {
      const extracted = await extractMaterial(base44, { file_uri: data.file_uri, file_name: data.file_name });
      const material = await base44.entities.UploadedMaterial.update(created.id, {
        title: extracted.title,
        summary: extracted.summary,
        topics: extracted.topics,
        extracted_content: extracted.extracted_text,
        extraction_status: "ready",
        error_message: "",
      });
      return { material };
    } catch (error) {
      const message =
        error?.status === 422
          ? error.message
          : "We couldn't read that file. Try a PDF or a plain text file.";
      await base44.entities.UploadedMaterial.update(created.id, {
        extraction_status: "failed",
        error_message: message,
      });
      throw new Error(message);
    }
  });