/**
 * The AHA intelligence engine. Every function here runs on the server, calls the
 * app's AI gateway through InvokeLLM with a strict JSON schema, and normalises the
 * result so a malformed field can never reach the database.
 */

const MODEL = "automatic";

const str = (v, d = "") => (typeof v === "string" ? v.trim() : d);
const num = (v, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const list = (v) => (Array.isArray(v) ? v : []);

const STYLES = {
  simple: "plain, beginner-friendly language. Short sentences, no jargon, define any term you must use",
  step_by_step: "a strict numbered sequence, one small move per step, showing the reasoning between steps",
  real_world: "concrete real-world situations the student would recognise, with the maths or logic embedded in them",
  visual: "a spatial, structured description: tables, columns, before/after states and 'picture this' framing that can be sketched",
  analogy: "a single strong analogy carried consistently through the whole explanation, mapped back to the real concept at the end",
};

const DIFFICULTY_LABEL = { easy: "foundation", medium: "standard", hard: "challenge" };

function styleLine(style) {
  return STYLES[style] || STYLES.simple;
}

function gradeLine(grade) {
  return grade ? `The student is in ${grade}.` : "The student is in high school.";
}

function materialBlock(material) {
  if (!material || !material.extracted_content) return "";
  return `\nThe student uploaded study material called "${material.title || material.file_name}". Base your teaching on this content where it is relevant:\n---\n${material.extracted_content.slice(0, 6000)}\n---\n`;
}

// A provider failure is not one failure: quota, auth and rate limits need
// different words and must not invite an endless retry.
function aiError(error) {
  const status = error?.status;
  const reason = error?.data?.extra_data?.reason || error?.cause?.data?.extra_data?.reason;
  if (status === 402 || reason === "integration_credits_limit_reached") {
    return Object.assign(
      new Error(
        "AHA has reached its AI usage limit for this month, so it cannot generate new questions right now. Your work is saved — try again once the workspace limit resets.",
      ),
      { status: 503 },
    );
  }
  if (status === 429) {
    return Object.assign(new Error("AHA is handling a lot of requests right now. Try again in a moment."), {
      status: 429,
    });
  }
  if (status === 401 || status === 403) {
    return Object.assign(new Error("AHA could not reach its AI service with the current permissions."), {
      status: 502,
    });
  }
  return Object.assign(new Error("The AI could not complete that step. Please try again."), { status: 502 });
}

async function invokeJSON(base44, prompt, schema) {
  // A single transient model hiccup must never surface as a failed answer: the call
  // is retried once before the error reaches the learner.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let raw;
    try {
      raw = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: schema,
        model: MODEL,
      });
    } catch (error) {
      if (attempt === 1) throw aiError(error);
      continue;
    }
    if (raw && typeof raw === "object") return raw;
    if (attempt === 1) {
      throw Object.assign(new Error("The AI returned an unreadable response. Please try again."), { status: 502 });
    }
  }
  throw Object.assign(new Error("The AI returned an unreadable response. Please try again."), { status: 502 });
}

/* ------------------------------------------------------------------ */
/* Phase 1 — Diagnose                                                  */
/* ------------------------------------------------------------------ */

const DIAGNOSTIC_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          prompt: { type: "string" },
          type: { type: "string", enum: ["multiple_choice", "short_answer", "numeric"] },
          options: { type: "array", items: { type: "string" } },
          answer: { type: "string" },
          tests: { type: "string" },
          difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
        },
        required: ["prompt", "type", "answer", "tests", "difficulty"],
      },
    },
  },
  required: ["questions"],
};

export async function generateDiagnosticQuestions(base44, ctx) {
  const { subject, concept, question, difficulty, grade, material } = ctx;
  const prompt = `You are AHA, a diagnostic tutor. ${gradeLine(grade)}
Subject: ${subject}. Concept: ${concept}. Starting difficulty: ${DIFFICULTY_LABEL[difficulty] || "standard"}.
${question ? `The student specifically asked: "${question}"\n` : ""}${materialBlock(material)}
Write exactly 4 short diagnostic questions that reveal HOW the student thinks about "${concept}", not whether they memorised a definition.
Rules:
- At least one question must require applying the concept, not recalling it.
- At least one must be a multiple_choice with exactly 4 plausible options, where the wrong options each reveal a specific misconception.
- Use short_answer or numeric for the others. Numeric answers must be plain numbers.
- Every question must be answerable in under a minute.
- Never mention this is a test and never include the answer inside the prompt.
- "answer" is the single correct answer as text (for multiple choice, the option text verbatim).
- "tests" is one short phrase naming what that question probes (e.g. "inverse operations", "sign handling").
Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, DIAGNOSTIC_SCHEMA);
  const questions = list(raw.questions)
    .map((q) => {
      const type = ["multiple_choice", "short_answer", "numeric"].includes(q?.type) ? q.type : "short_answer";
      const options = list(q?.options).map((o) => str(o)).filter(Boolean).slice(0, 6);
      return {
        prompt: str(q?.prompt),
        type: type === "multiple_choice" && options.length < 2 ? "short_answer" : type,
        options: type === "multiple_choice" ? options : [],
        answer: str(q?.answer),
        tests: str(q?.tests),
        difficulty: ["easy", "medium", "hard"].includes(q?.difficulty) ? q.difficulty : "medium",
      };
    })
    .filter((q) => q.prompt && q.answer)
    .slice(0, 5);

  return { questions };
}

/* ------------------------------------------------------------------ */
/* Phase 2 + 3 — Identify the misconception, then rebuild              */
/* ------------------------------------------------------------------ */

const TEACH_SCHEMA = {
  type: "object",
  properties: {
    topic: { type: "string" },
    diagnosis: {
      type: "object",
      properties: {
        summary: { type: "string" },
        understood: { type: "array", items: { type: "string" } },
        gaps: { type: "array", items: { type: "string" } },
        misconceptions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              concept: { type: "string" },
              description: { type: "string" },
              evidence: { type: "string" },
            },
            required: ["concept", "description", "evidence"],
          },
        },
        per_question: {
          type: "array",
          items: {
            type: "object",
            properties: {
              index: { type: "number" },
              correct: { type: "boolean" },
              note: { type: "string" },
            },
            required: ["index", "correct", "note"],
          },
        },
      },
      required: ["summary", "understood", "gaps", "misconceptions", "per_question"],
    },
    lesson: {
      type: "object",
      properties: {
        title: { type: "string" },
        why: { type: "string" },
        steps: {
          type: "array",
          items: {
            type: "object",
            properties: { heading: { type: "string" }, body: { type: "string" } },
            required: ["heading", "body"],
          },
        },
        example: {
          type: "object",
          properties: { prompt: { type: "string" }, walkthrough: { type: "string" } },
          required: ["prompt", "walkthrough"],
        },
        analogy: { type: "string" },
        check: {
          type: "object",
          properties: { question: { type: "string" }, answer: { type: "string" } },
          required: ["question", "answer"],
        },
        key_points: { type: "array", items: { type: "string" } },
      },
      required: ["title", "why", "steps", "example", "check"],
    },
  },
  required: ["topic", "diagnosis", "lesson"],
};

export async function analyseAndTeach(base44, ctx) {
  const { subject, concept, grade, style, difficulty, material, pairs } = ctx;
  const answerBlock = pairs
    .map(
      (p, i) =>
        `Q${i + 1}: ${p.prompt}\nCorrect answer: ${p.answer}\nStudent answered: "${p.response || "(blank)"}"\nWhat it probes: ${p.tests || concept}`,
    )
    .join("\n\n");

  const prompt = `You are AHA, a diagnostic tutor for high school students. ${gradeLine(grade)}
Subject: ${subject}. Concept: ${concept}. Session difficulty: ${DIFFICULTY_LABEL[difficulty] || "standard"}.
${materialBlock(material)}
Here are the student's diagnostic answers:

${answerBlock}

PART A — DIAGNOSIS. Judge each answer for the reasoning behind it, not just the final value.
- "understood": what the student genuinely got right, phrased precisely (not "good job").
- "gaps": missing or shaky knowledge, as short noun phrases.
- "misconceptions": the specific wrong mental model. Each entry must quote or paraphrase the student's own answer in "evidence" and explain in "description" the exact step that broke, in plain language a student would accept. Never write generic feedback like "try again" or "needs practice". If the student was fully correct, return an empty list.
- "per_question": one entry per question, index starting at 0, with correct true/false and a one-sentence note about their reasoning.
- "summary": two sentences maximum, addressed to the student as "you".

PART B — LESSON. Rebuild the concept from where this student actually is, using the ${styleLine(style)} style.
- "why" must open by quoting the student's own wrong step and saying why it fails, then name what this lesson fixes. Never open with a general statement about the topic.
- 3 to 5 steps, each a small move with its reasoning. Do not dump an essay.
- One worked example that is different from every diagnostic question.
- One short "check" question the student answers to prove they followed this step, with its answer.
- Keep it appropriate for ${grade || "high school"}. Never reveal answers to the challenge phase; there isn't one yet.

Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, TEACH_SCHEMA);
  const d = raw.diagnosis || {};
  const l = raw.lesson || {};

  return {
    topic: str(raw.topic),
    diagnosis: {
      summary: str(d.summary),
      understood: list(d.understood).map((x) => str(x)).filter(Boolean),
      gaps: list(d.gaps).map((x) => str(x)).filter(Boolean),
      misconceptions: list(d.misconceptions)
        .map((m) => ({
          concept: str(m?.concept, concept),
          description: str(m?.description),
          evidence: str(m?.evidence),
        }))
        .filter((m) => m.description),
      per_question: list(d.per_question).map((p) => ({
        index: num(p?.index, 0),
        correct: !!p?.correct,
        note: str(p?.note),
      })),
    },
    lesson: {
      title: str(l.title, concept),
      why: str(l.why),
      steps: list(l.steps)
        .map((s) => ({ heading: str(s?.heading), body: str(s?.body) }))
        .filter((s) => s.heading || s.body)
        .slice(0, 6),
      example: { prompt: str(l.example?.prompt), walkthrough: str(l.example?.walkthrough) },
      analogy: str(l.analogy),
      check: { question: str(l.check?.question), answer: str(l.check?.answer) },
      key_points: list(l.key_points).map((x) => str(x)).filter(Boolean),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Interactive tutor                                                   */
/* ------------------------------------------------------------------ */

const TUTOR_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    check_question: { type: "string" },
  },
  required: ["reply"],
};

export async function tutorReply(base44, ctx) {
  const { session, history, message, grade } = ctx;
  const lesson = session.lesson || {};
  const diagnosis = session.diagnosis || {};
  const historyBlock = list(history)
    .map((m) => `${m.role === "student" ? "Student" : "AHA"}: ${m.content}`)
    .join("\n");

  const prompt = `You are AHA, tutoring a high school student inside an interactive lesson. ${gradeLine(grade)}
Concept: ${session.concept} (${session.subject}).
The student's diagnosed gap: ${list(diagnosis.misconceptions).map((m) => m.description).join(" ") || diagnosis.summary || "not yet established"}
The lesson you are teaching: ${lesson.title || session.concept}. Steps covered: ${list(lesson.steps).map((s) => s.heading).join(" | ")}.
${historyBlock ? `Conversation so far:\n${historyBlock}\n` : ""}
Student says: "${message}"

Answer as a tutor, not an answer machine:
- Keep it under 120 words. Conversational, warm, no bullet-point essay.
- Address exactly what they asked, tied to the lesson they are in.
- If they ask for the answer to a problem, give the next step and a question that makes them do it. Do not hand over the final answer.
- If they show a wrong idea, name the specific wrong step, then ask one question that exposes it.
- End with one short check question in "check_question" that moves them forward.
Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, TUTOR_SCHEMA);
  return { reply: str(raw.reply), check_question: str(raw.check_question) };
}

/* ------------------------------------------------------------------ */
/* Phase 4 — Challenge                                                 */
/* ------------------------------------------------------------------ */

const QUESTION_SCHEMA = {
  type: "object",
  properties: {
    prompt: { type: "string" },
    type: { type: "string", enum: ["multiple_choice", "short_answer", "numeric"] },
    options: { type: "array", items: { type: "string" } },
    answer: { type: "string" },
    difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
    concept_tag: { type: "string" },
    hint: { type: "string" },
    explanation: { type: "string" },
  },
  required: ["prompt", "type", "answer", "difficulty", "hint", "explanation"],
};

export async function generateQuestion(base44, ctx) {
  const { session, difficulty, previous, kind, grade } = ctx;
  const diagnosis = session.diagnosis || {};
  const gap = list(diagnosis.misconceptions).map((m) => m.description).join(" ") || "general accuracy";

  const prompt =
    kind === "transfer"
      ? `You are AHA, writing a TRANSFER question to verify real understanding. ${gradeLine(grade)}
Concept: ${session.concept} (${session.subject}). The student's diagnosed gap was: ${gap}.
Questions they have already seen (never reuse or lightly reword these): ${list(previous).map((p) => `"${p}"`).join("; ") || "none"}
Write ONE question that applies the same underlying concept in a genuinely different context (a different scenario, representation or phrasing). It must be solvable without remembering the earlier questions.
- Difficulty: ${DIFFICULTY_LABEL[difficulty] || "standard"}.
- "hint": one nudge that does not reveal the answer.
- "explanation": why the correct answer is correct, in two sentences.
- "concept_tag": the underlying idea being verified.
Return JSON only.`
      : `You are AHA, writing the next CHALLENGE question. ${gradeLine(grade)}
Concept: ${session.concept} (${session.subject}). The student's diagnosed gap was: ${gap}.
Questions already used in this session (never repeat or reword): ${list(previous).map((p) => `"${p}"`).join("; ") || "none"}
Write ONE new problem testing the same underlying concept at ${DIFFICULTY_LABEL[difficulty] || "standard"} difficulty.
- The student must SOLVE or APPLY the concept and give an answer. Never ask them to explain their reasoning or describe a process.
- Prefer numeric or short_answer. Use multiple_choice with exactly 4 options only when the distractors each reveal a real misconception.
- "hint": a single nudge toward the first correct move. Never the answer.
- "explanation": why the answer is right, in two sentences, referring to the student's likely wrong turn.
- "concept_tag": the underlying idea being tested.
Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, QUESTION_SCHEMA);
  const type = ["multiple_choice", "short_answer", "numeric"].includes(raw.type) ? raw.type : "short_answer";
  const options = list(raw.options).map((o) => str(o)).filter(Boolean).slice(0, 6);
  return {
    prompt: str(raw.prompt),
    type: type === "multiple_choice" && options.length < 2 ? "short_answer" : type,
    options: type === "multiple_choice" ? options : [],
    answer: str(raw.answer),
    difficulty: ["easy", "medium", "hard"].includes(raw.difficulty) ? raw.difficulty : difficulty,
    concept_tag: str(raw.concept_tag, session.concept),
    hint: str(raw.hint),
    explanation: str(raw.explanation),
  };
}

const GRADE_SCHEMA = {
  type: "object",
  properties: {
    correct: { type: "boolean" },
    feedback: { type: "string" },
    correct_answer: { type: "string" },
    explanation: { type: "string" },
    misconception: { type: "string" },
  },
  required: ["correct", "feedback", "correct_answer", "explanation", "misconception"],
};

export async function gradeAnswer(base44, ctx) {
  const { question, response, concept, grade } = ctx;
  const prompt = `You are AHA grading one student answer. ${gradeLine(grade)}
Concept: ${concept}
Question: ${question.prompt}
Expected answer: ${question.correct_answer}
Student answered: "${response || "(blank)"}"

Decide whether the student has the right idea, allowing for equivalent forms (2/4 = 0.5, "$3" = "3", case and spacing differences). For short answers, accept a correct idea expressed differently.
- "feedback": one or two sentences addressed to the student. If wrong, name the exact step or assumption that went wrong and what it implies. If right, name what they did correctly. Never say only "incorrect" or "try again".
- "correct_answer": the expected answer, plainly.
- "explanation": why that answer is correct, in one or two sentences.
- "misconception": if the answer reveals a wrong mental model, state it in one sentence. Otherwise an empty string.
Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, GRADE_SCHEMA);
  return {
    correct: !!raw.correct,
    feedback: str(raw.feedback),
    correct_answer: str(raw.correct_answer, question.correct_answer),
    explanation: str(raw.explanation),
    misconception: str(raw.misconception),
  };
}

const HINT_SCHEMA = {
  type: "object",
  properties: { hint: { type: "string" } },
  required: ["hint"],
};

export async function generateHint(base44, ctx) {
  const { question, concept, grade } = ctx;
  const prompt = `You are AHA giving a hint, never the answer. ${gradeLine(grade)}
Concept: ${concept}
Question: ${question.prompt}
Correct answer (never reveal, never state numerically or verbatim): ${question.correct_answer}
Write one hint under 30 words that points at the first correct move and leaves the work to the student. Return JSON only.`;
  const raw = await invokeJSON(base44, prompt, HINT_SCHEMA);
  return { hint: str(raw.hint) };
}

/* ------------------------------------------------------------------ */
/* Phase 5 — Verify                                                    */
/* ------------------------------------------------------------------ */

const VERIFY_SCHEMA = {
  type: "object",
  properties: {
    mastery_score: { type: "number" },
    mastery_status: {
      type: "string",
      enum: ["learning", "needs_improvement", "almost_mastered", "mastered"],
    },
    transfer_correct: { type: "boolean" },
    evidence: { type: "array", items: { type: "string" } },
    remaining_misconceptions: { type: "array", items: { type: "string" } },
    next_steps: { type: "array", items: { type: "string" } },
    prerequisites: { type: "array", items: { type: "string" } },
    summary: { type: "string" },
  },
  required: [
    "mastery_score",
    "mastery_status",
    "transfer_correct",
    "evidence",
    "remaining_misconceptions",
    "next_steps",
    "summary",
  ],
};

export async function evaluateUnderstanding(base44, ctx) {
  const { session, questions, hintsUsed, grade } = ctx;
  const transcript = questions
    .map(
      (q) =>
        `[${q.phase}] ${q.prompt}\n  expected: ${q.correct_answer}\n  student: "${q.student_response || "(blank)"}" → ${
          q.is_correct ? "correct" : "incorrect"
        }`,
    )
    .join("\n");

  const prompt = `You are AHA deciding whether genuine understanding has occurred. ${gradeLine(grade)}
Concept: ${session.concept} (${session.subject}).
The student's original diagnosed gap: ${list(session.diagnosis?.misconceptions).map((m) => m.description).join(" ") || "none recorded"}
Hints used in this session: ${hintsUsed}.

Full transcript:
${transcript}

Judge evidence, not effort:
- Mastery requires the transfer question (phase "transfer") to be correct AND the challenge questions to show independent reasoning. If the transfer answer is wrong or blank, mastery_status can be at most "almost_mastered", and "mastered" is forbidden.
- Heavy hint use (3+) with a correct transfer answer is "almost_mastered" at most.
- mastery_score 0-100: weight the transfer question highest, then challenge accuracy, then hint use. Be conservative; do not inflate.
- "evidence": 2-4 short factual statements about what the student demonstrated (quote their correct reasoning where possible).
- "remaining_misconceptions": only those still visible in the transcript.
- "next_steps": 2-3 concrete things to do next, starting with the most useful.
- "prerequisites": up to 3 prerequisite concepts that this concept depends on.
- "summary": two sentences addressed to the student.
Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, VERIFY_SCHEMA);
  const transferOk = !!raw.transfer_correct;
  let status = ["learning", "needs_improvement", "almost_mastered", "mastered"].includes(raw.mastery_status)
    ? raw.mastery_status
    : "learning";
  // A prompt is not a guarantee: mastery is structurally impossible without
  // independent transfer evidence, whatever the model returns.
  if (!transferOk && status === "mastered") status = "almost_mastered";
  const score = Math.max(0, Math.min(100, Math.round(num(raw.mastery_score, 0))));
  return {
    mastery_score: transferOk ? score : Math.min(score, 84),
    mastery_status: status,
    transfer_correct: transferOk,
    evidence: list(raw.evidence).map((x) => str(x)).filter(Boolean).slice(0, 5),
    remaining_misconceptions: list(raw.remaining_misconceptions).map((x) => str(x)).filter(Boolean),
    next_steps: list(raw.next_steps).map((x) => str(x)).filter(Boolean).slice(0, 4),
    prerequisites: list(raw.prerequisites).map((x) => str(x)).filter(Boolean).slice(0, 3),
    summary: str(raw.summary),
  };
}

/* ------------------------------------------------------------------ */
/* Recommendations + revision                                          */
/* ------------------------------------------------------------------ */

const RECO_SCHEMA = {
  type: "object",
  properties: {
    recommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          subject: { type: "string" },
          concept: { type: "string" },
          reason: { type: "string" },
          focus: { type: "string", enum: ["weak", "review", "extend"] },
        },
        required: ["subject", "concept", "reason", "focus"],
      },
    },
  },
  required: ["recommendations"],
};

export async function generateRecommendations(base44, ctx) {
  const { profile, concepts, sessions, misconceptions } = ctx;
  const conceptBlock = concepts
    .slice(0, 30)
    .map(
      (c) =>
        `- ${c.subject} / ${c.topic || "general"} / ${c.name}: mastery ${Math.round(c.mastery_score || 0)}% (${
          c.mastery_status
        }), ${c.attempts || 0} attempt(s)`,
    )
    .join("\n");
  const sessionBlock = sessions
    .slice(0, 8)
    .map((s) => `- ${s.subject} / ${s.concept}: ${s.status}, mastery ${s.mastery_score || 0}%`)
    .join("\n");
  const misconceptionBlock = misconceptions
    .slice(0, 10)
    .map((m) => `- ${m.concept}: ${m.description}`)
    .join("\n");

  const prompt = `You are AHA recommending what this high school student should learn next.
Grade: ${profile.grade_level || "high school"}. Preferred subjects: ${list(profile.preferred_subjects).join(", ") || "not set"}.
Learning goals: ${profile.learning_goals || "not set"}.

Their concepts:
${conceptBlock || "(none yet)"}

Recent sessions:
${sessionBlock || "(none yet)"}

Open misconceptions:
${misconceptionBlock || "(none)"}

Give 3 recommendations, most valuable first. Rules:
- Prioritise open misconceptions and low-mastery concepts before new material.
- If a concept is weak because its prerequisite is missing, recommend the prerequisite.
- If the student has no history, recommend a first concept from their preferred subjects.
- Each "reason" is one sentence naming the specific evidence (e.g. "Your last attempt scored 34% and the transfer question was wrong").
- "concept" must be a single concept a student can study in one session.
Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, RECO_SCHEMA);
  return {
    recommendations: list(raw.recommendations)
      .map((r) => ({
        subject: str(r?.subject, "General"),
        concept: str(r?.concept),
        reason: str(r?.reason),
        focus: ["weak", "review", "extend"].includes(r?.focus) ? r.focus : "review",
      }))
      .filter((r) => r.concept)
      .slice(0, 3),
  };
}

const REVISION_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          subject: { type: "string" },
          concept: { type: "string" },
          reason: { type: "string" },
          priority: { type: "number" },
        },
        required: ["subject", "concept", "reason", "priority"],
      },
    },
    summary: { type: "string" },
  },
  required: ["items"],
};

export async function generateRevisionPlan(base44, ctx) {
  const { profile, concepts, misconceptions, mistakes } = ctx;
  const conceptBlock = concepts
    .slice(0, 40)
    .map(
      (c) =>
        `- ${c.subject} / ${c.name}: ${Math.round(c.mastery_score || 0)}% (${c.mastery_status}), last reviewed ${
          c.last_reviewed ? c.last_reviewed.slice(0, 10) : "never"
        }`,
    )
    .join("\n");
  const misconceptionBlock = misconceptions
    .slice(0, 12)
    .map((m) => `- ${m.concept}: ${m.description}`)
    .join("\n");
  const mistakeBlock = mistakes
    .slice(0, 12)
    .map((q) => `- ${q.concept}: "${q.prompt}" (student answered "${q.student_response || "blank"}")`)
    .join("\n");

  const prompt = `You are AHA building a personalised revision plan. Today is ${new Date().toISOString().slice(0, 10)}.
Grade: ${profile.grade_level || "high school"}. Preferred subjects: ${list(profile.preferred_subjects).join(", ") || "not set"}.

Concepts:
${conceptBlock || "(none yet)"}

Open misconceptions:
${misconceptionBlock || "(none)"}

Recent wrong answers:
${mistakeBlock || "(none)"}

Order what to revise: unresolved misconceptions first, then low mastery, then concepts not reviewed in over 10 days, then important prerequisites.
Return at most 4 items with priority 1 (highest) to 4, each with one sentence of evidence-based reasoning. "summary" is one sentence describing the plan.
Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, REVISION_SCHEMA);
  return {
    summary: str(raw.summary),
    items: list(raw.items)
      .map((i) => ({
        subject: str(i?.subject, "General"),
        concept: str(i?.concept),
        reason: str(i?.reason),
        priority: Math.max(1, Math.min(9, Math.round(num(i?.priority, 3)))),
      }))
      .filter((i) => i.concept)
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 4),
  };
}

/* ------------------------------------------------------------------ */
/* Document upload                                                     */
/* ------------------------------------------------------------------ */

const MATERIAL_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    topics: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          key_points: { type: "array", items: { type: "string" } },
        },
        required: ["name", "key_points"],
      },
    },
    extracted_text: { type: "string" },
  },
  required: ["title", "summary", "topics", "extracted_text"],
};

export async function extractMaterial(base44, ctx) {
  const { file_uri, file_name } = ctx;
  const prompt = `Read the attached study material ("${file_name}") and return it as usable teaching notes.
- "title": a short human title for the material.
- "summary": 2 sentences describing what it covers.
- "topics": the main topics it teaches, each with 2-4 key points copied faithfully from the content.
- "extracted_text": the readable content, cleaned of headers, page numbers and layout artefacts, preserving the actual explanations, definitions, formulas and examples. Do not invent content that is not in the file. If the file is unreadable, return an empty extracted_text.
Return JSON only.`;

  let raw;
  try {
    raw = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: MATERIAL_SCHEMA,
      file_urls: [file_uri],
      model: MODEL,
    });
  } catch (error) {
    if (!error?.status || error.status >= 500 || [402, 429, 401, 403].includes(error.status)) {
      throw aiError(error);
    }
    throw Object.assign(new Error("We couldn't read that file. Try a PDF or a plain text file."), {
      status: 422,
      cause: error,
    });
  }
  const extracted = str(raw?.extracted_text);
  if (!extracted || extracted.length < 20) {
    throw Object.assign(new Error("That file didn't contain readable text. Try a PDF or a plain text file."), {
      status: 422,
    });
  }
  return {
    title: str(raw?.title, file_name),
    summary: str(raw?.summary),
    topics: list(raw?.topics)
      .map((t) => ({
        name: str(t?.name),
        key_points: list(t?.key_points).map((k) => str(k)).filter(Boolean).slice(0, 5),
      }))
      .filter((t) => t.name)
      .slice(0, 10),
    extracted_text: extracted.slice(0, 14000),
  };
}

/* ------------------------------------------------------------------ */
/* Misconception DNA                                                   */
/* ------------------------------------------------------------------ */

const PATTERN_SCHEMA = {
  type: "object",
  properties: {
    patterns: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          description: { type: "string" },
          reasoning_error: { type: "string" },
          correct_reasoning: { type: "string" },
          concept: { type: "string" },
          related_concepts: { type: "array", items: { type: "string" } },
          prerequisite_gaps: { type: "array", items: { type: "string" } },
          evidence_quote: { type: "string" },
        },
        required: [
          "name",
          "description",
          "reasoning_error",
          "correct_reasoning",
          "concept",
          "evidence_quote",
        ],
      },
    },
  },
  required: ["patterns"],
};

export async function consolidateMisconceptions(base44, ctx) {
  const { subject, concept, grade, observations, existing } = ctx;
  const evidenceBlock = observations
    .map(
      (o, i) =>
        `${i + 1}. Concept: ${o.concept}\n   The student's own answer: "${o.quote}"\n   What AHA observed: ${o.note}`,
    )
    .join("\n");
  const existingBlock = list(existing)
    .slice(0, 12)
    .map((p) => `- ${p.name} (${p.concept}): ${p.description}`)
    .join("\n");

  const prompt = `You are AHA's misconception analyst. You name the wrong mental models a student actually demonstrated. ${gradeLine(grade)}
Subject: ${subject}. Session concept: ${concept}.

Patterns already recorded for this student:
${existingBlock || "(none yet)"}

Evidence from this session, taken from their answers:
${evidenceBlock}

Rules:
- Return 1 to 3 patterns, or an empty list if this evidence does not support a specific wrong model.
- If the same error appears in the existing patterns, reuse that pattern's name EXACTLY so it counts as recurring.
- "name" is a short label in plain student language, at most 6 words (for example "Adds instead of subtracting").
- "description" explains the wrong mental model in one or two plain sentences, addressed to the student.
- "reasoning_error" is the exact step or assumption that broke.
- "correct_reasoning" states what should happen instead, in one sentence.
- "evidence_quote" must be the student's own words from the evidence above, trimmed and verbatim. Never paraphrase it.
- "related_concepts" are concepts that depend on this one (max 3).
- "prerequisite_gaps" are foundations that appear to be missing (max 3).
- Never invent a misconception the evidence does not show. A blank answer supports no pattern.
Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, PATTERN_SCHEMA);
  return {
    patterns: list(raw.patterns)
      .map((p) => ({
        name: str(p?.name),
        description: str(p?.description),
        reasoning_error: str(p?.reasoning_error),
        correct_reasoning: str(p?.correct_reasoning),
        concept: str(p?.concept, concept),
        related_concepts: list(p?.related_concepts).map((x) => str(x)).filter(Boolean).slice(0, 3),
        prerequisite_gaps: list(p?.prerequisite_gaps).map((x) => str(x)).filter(Boolean).slice(0, 3),
        evidence_quote: str(p?.evidence_quote),
      }))
      .filter((p) => p.name && p.description)
      .slice(0, 3),
  };
}

/* ------------------------------------------------------------------ */
/* Explain It Back                                                     */
/* ------------------------------------------------------------------ */

const EXPLAIN_SCHEMA = {
  type: "object",
  properties: {
    accuracy: { type: "number" },
    reasoning: { type: "number" },
    application: { type: "number" },
    clarity: { type: "number" },
    strengths: { type: "array", items: { type: "string" } },
    gaps: { type: "array", items: { type: "string" } },
    missing_reasoning: { type: "array", items: { type: "string" } },
    incorrect_assumptions: { type: "array", items: { type: "string" } },
    feedback: { type: "string" },
  },
  required: [
    "accuracy",
    "reasoning",
    "application",
    "clarity",
    "strengths",
    "gaps",
    "missing_reasoning",
    "incorrect_assumptions",
    "feedback",
  ],
};

export async function evaluateExplanation(base44, ctx) {
  const { subject, concept, grade, response } = ctx;
  const prompt = `You are AHA evaluating a student's written explanation. ${gradeLine(grade)}
Subject: ${subject}. Concept: ${concept}.
The student was asked: "Explain ${concept} in your own words, as if teaching a classmate who is stuck."

Their explanation:
"""
${response}
"""

Score only what they actually wrote:
- accuracy (0-100): is the concept correct? Penalise errors, not brevity.
- reasoning (0-100): do they explain WHY it works, or only state what to do?
- application (0-100): do they use it in a situation, example or worked step?
- clarity (0-100): could a classmate follow it without asking a question?
- "strengths": 1-3 short statements quoting their own words that show real understanding.
- "gaps": 1-3 short statements quoting their own words that need work.
- "missing_reasoning": the steps they skipped, max 3.
- "incorrect_assumptions": wrong claims they made, max 3. Empty if there are none.
- "feedback": three sentences addressed to the student: what works, what is missing, what to do next.
Rules:
- Never praise something they did not write, and never invent a claim they did not make.
- If the explanation is under 25 words, accuracy cannot exceed 40 and the feedback must say it is too thin to judge.
- If they only restate a definition without reasoning, reasoning cannot exceed 30.
Return JSON only.`;

  const raw = await invokeJSON(base44, prompt, EXPLAIN_SCHEMA);
  const accuracy = Math.max(0, Math.min(100, Math.round(num(raw.accuracy, 0))));
  const reasoning = Math.max(0, Math.min(100, Math.round(num(raw.reasoning, 0))));
  const application = Math.max(0, Math.min(100, Math.round(num(raw.application, 0))));
  const clarity = Math.max(0, Math.min(100, Math.round(num(raw.clarity, 0))));
  const overall = Math.round(accuracy * 0.35 + reasoning * 0.25 + application * 0.2 + clarity * 0.2);

  return {
    accuracy,
    reasoning,
    application,
    clarity,
    overall,
    strengths: list(raw.strengths).map((x) => str(x)).filter(Boolean).slice(0, 3),
    gaps: list(raw.gaps).map((x) => str(x)).filter(Boolean).slice(0, 3),
    missing_reasoning: list(raw.missing_reasoning).map((x) => str(x)).filter(Boolean).slice(0, 3),
    incorrect_assumptions: list(raw.incorrect_assumptions).map((x) => str(x)).filter(Boolean).slice(0, 3),
    feedback: str(raw.feedback),
  };
}