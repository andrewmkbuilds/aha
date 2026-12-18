/**
 * AHA pedagogical AI engine.
 * Preserves every diagnostic, teaching, challenge, grading, transfer verification,
 * recommendation, revision, study-material extraction, Misconception DNA consolidation,
 * and Explain It Back prompt with strict JSON schema normalization.
 */

import { AiServiceError, invokeStructuredJSON } from "./ai.ts";
import type {
  AttachedFile,
  ConceptRow,
  DiagnosisData,
  Difficulty,
  ExplanationStyle,
  LearningSessionRow,
  LessonData,
  MisconceptionPatternRow,
  MisconceptionRow,
  ProfileRow,
  QuestionRow,
  TutorMessage,
  UploadedMaterialRow,
  VerificationData,
} from "./types.ts";

const str = (v: unknown, d = ""): string => (typeof v === "string" ? v.trim() : d);
const num = (v: unknown, d = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : d);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const STYLES: Record<ExplanationStyle, string> = {
  simple: "plain, beginner-friendly language. Short sentences, no jargon, define any term you must use",
  step_by_step: "a strict numbered sequence, one small move per step, showing the reasoning between steps",
  real_world:
    "concrete real-world situations the student would recognise, with the maths or logic embedded in them",
  visual:
    "a spatial, structured description: tables, columns, before/after states and 'picture this' framing that can be sketched",
  analogy:
    "a single strong analogy carried consistently through the whole explanation, mapped back to the real concept at the end",
};

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "foundation",
  medium: "standard",
  hard: "challenge",
};

function styleLine(style?: string): string {
  return STYLES[(style as ExplanationStyle) || "simple"] || STYLES.simple;
}

function gradeLine(grade?: string): string {
  return grade ? `The student is in ${grade}.` : "The student is in high school.";
}

function materialBlock(material?: UploadedMaterialRow | null): string {
  if (!material?.extracted_content) return "";
  return `\nThe student uploaded study material called "${material.title || material.file_name}". Base your teaching on this content where it is relevant:\n---\n${material.extracted_content.slice(0, 6000)}\n---\n`;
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

export async function generateDiagnosticQuestions(ctx: {
  subject: string;
  concept: string;
  question: string;
  difficulty: Difficulty;
  grade?: string;
  material?: UploadedMaterialRow | null;
}) {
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

  const raw = await invokeStructuredJSON(prompt, DIAGNOSTIC_SCHEMA);
  const questions = list(raw.questions)
    .map((item) => {
      const q = (item ?? {}) as Record<string, unknown>;
      const rawType = str(q.type);
      const validType = (
        ["multiple_choice", "short_answer", "numeric"].includes(rawType) ? rawType : "short_answer"
      ) as "multiple_choice" | "short_answer" | "numeric";
      const options = list(q.options)
        .map((o) => str(o))
        .filter(Boolean)
        .slice(0, 6);
      const finalType = validType === "multiple_choice" && options.length < 2 ? "short_answer" : validType;
      const rawDiff = str(q.difficulty);
      const finalDiff = (["easy", "medium", "hard"].includes(rawDiff) ? rawDiff : "medium") as Difficulty;
      return {
        prompt: str(q.prompt),
        type: finalType,
        options: finalType === "multiple_choice" ? options : [],
        answer: str(q.answer),
        tests: str(q.tests),
        difficulty: finalDiff,
      };
    })
    .filter((q) => q.prompt && q.answer)
    .slice(0, 5);

  return { questions };
}

/* ------------------------------------------------------------------ */
/* Phase 2 + 3 — Identify misconception, then rebuild                  */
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

export async function analyseAndTeach(ctx: {
  subject: string;
  concept: string;
  grade?: string;
  style: ExplanationStyle;
  difficulty: Difficulty;
  material?: UploadedMaterialRow | null;
  pairs: Array<{
    id: string;
    prompt: string;
    answer: string;
    response: string;
    tests: string;
    timeSpent: number;
  }>;
}): Promise<{ topic: string; diagnosis: DiagnosisData; lesson: LessonData }> {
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

  const raw = await invokeStructuredJSON(prompt, TEACH_SCHEMA);
  const d = (raw.diagnosis ?? {}) as Record<string, unknown>;
  const l = (raw.lesson ?? {}) as Record<string, unknown>;
  const ex = (l.example ?? {}) as Record<string, unknown>;
  const ck = (l.check ?? {}) as Record<string, unknown>;

  return {
    topic: str(raw.topic),
    diagnosis: {
      summary: str(d.summary),
      understood: list(d.understood)
        .map((x) => str(x))
        .filter(Boolean),
      gaps: list(d.gaps)
        .map((x) => str(x))
        .filter(Boolean),
      misconceptions: list(d.misconceptions)
        .map((item) => {
          const m = (item ?? {}) as Record<string, unknown>;
          return {
            concept: str(m.concept, concept),
            description: str(m.description),
            evidence: str(m.evidence),
          };
        })
        .filter((m) => m.description),
      per_question: list(d.per_question).map((item) => {
        const p = (item ?? {}) as Record<string, unknown>;
        return {
          index: num(p.index, 0),
          correct: Boolean(p.correct),
          note: str(p.note),
        };
      }),
    },
    lesson: {
      title: str(l.title, concept),
      why: str(l.why),
      steps: list(l.steps)
        .map((item) => {
          const s = (item ?? {}) as Record<string, unknown>;
          return { heading: str(s.heading), body: str(s.body) };
        })
        .filter((s) => s.heading || s.body)
        .slice(0, 6),
      example: { prompt: str(ex.prompt), walkthrough: str(ex.walkthrough) },
      analogy: str(l.analogy),
      check: { question: str(ck.question), answer: str(ck.answer) },
      key_points: list(l.key_points)
        .map((x) => str(x))
        .filter(Boolean),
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

export async function tutorReply(ctx: {
  session: LearningSessionRow;
  history: TutorMessage[];
  message: string;
  grade?: string;
}) {
  const { session, history, message, grade } = ctx;
  const lesson = session.lesson;
  const diagnosis = session.diagnosis;
  const historyBlock = history
    .map((m) => `${m.role === "student" ? "Student" : "AHA"}: ${m.content}`)
    .join("\n");

  const prompt = `You are AHA, tutoring a high school student inside an interactive lesson. ${gradeLine(grade)}
Concept: ${session.concept} (${session.subject}).
The student's diagnosed gap: ${(diagnosis?.misconceptions ?? []).map((m) => m.description).join(" ") || diagnosis?.summary || "not yet established"}
The lesson you are teaching: ${lesson?.title || session.concept}. Steps covered: ${(lesson?.steps ?? []).map((s) => s.heading).join(" | ")}.
${historyBlock ? `Conversation so far:\n${historyBlock}\n` : ""}
Student says: "${message}"

Answer as a tutor, not an answer machine:
- Keep it under 120 words. Conversational, warm, no bullet-point essay.
- Address exactly what they asked, tied to the lesson they are in.
- If they ask for the answer to a problem, give the next step and a question that makes them do it. Do not hand over the final answer.
- If they show a wrong idea, name the specific wrong step, then ask one question that exposes it.
- End with one short check question in "check_question" that moves them forward.
Return JSON only.`;

  const raw = await invokeStructuredJSON(prompt, TUTOR_SCHEMA);
  return { reply: str(raw.reply), check_question: str(raw.check_question) };
}

/* ------------------------------------------------------------------ */
/* Phase 4 — Challenge & Phase 5 — Transfer question generation        */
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

export async function generateQuestion(ctx: {
  session: LearningSessionRow;
  difficulty: Difficulty;
  previous: string[];
  kind: "challenge" | "transfer";
  grade?: string;
}) {
  const { session, difficulty, previous, kind, grade } = ctx;
  const gap =
    (session.diagnosis?.misconceptions ?? []).map((m) => m.description).join(" ") || "general accuracy";

  const prompt =
    kind === "transfer"
      ? `You are AHA, writing a TRANSFER question to verify real understanding. ${gradeLine(grade)}
Concept: ${session.concept} (${session.subject}). The student's diagnosed gap was: ${gap}.
Questions they have already seen (never reuse or lightly reword these): ${previous.map((p) => `"${p}"`).join("; ") || "none"}
Write ONE question that applies the same underlying concept in a genuinely different context (a different scenario, representation or phrasing). It must be solvable without remembering the earlier questions.
- Difficulty: ${DIFFICULTY_LABEL[difficulty] || "standard"}.
- "hint": one nudge that does not reveal the answer.
- "explanation": why the correct answer is correct, in two sentences.
- "concept_tag": the underlying idea being verified.
Return JSON only.`
      : `You are AHA, writing the next CHALLENGE question. ${gradeLine(grade)}
Concept: ${session.concept} (${session.subject}). The student's diagnosed gap was: ${gap}.
Questions already used in this session (never repeat or reword): ${previous.map((p) => `"${p}"`).join("; ") || "none"}
Write ONE new problem testing the same underlying concept at ${DIFFICULTY_LABEL[difficulty] || "standard"} difficulty.
- The student must SOLVE or APPLY the concept and give an answer. Never ask them to explain their reasoning or describe a process.
- Prefer numeric or short_answer. Use multiple_choice with exactly 4 options only when the distractors each reveal a real misconception.
- "hint": a single nudge toward the first correct move. Never the answer.
- "explanation": why the answer is right, in two sentences, referring to the student's likely wrong turn.
- "concept_tag": the underlying idea being tested.
Return JSON only.`;

  const raw = await invokeStructuredJSON(prompt, QUESTION_SCHEMA);
  const rawType = str(raw.type);
  const validType = (
    ["multiple_choice", "short_answer", "numeric"].includes(rawType) ? rawType : "short_answer"
  ) as "multiple_choice" | "short_answer" | "numeric";
  const options = list(raw.options)
    .map((o) => str(o))
    .filter(Boolean)
    .slice(0, 6);
  const finalType = validType === "multiple_choice" && options.length < 2 ? "short_answer" : validType;
  const rawDiff = str(raw.difficulty);
  const finalDiff = (["easy", "medium", "hard"].includes(rawDiff) ? rawDiff : difficulty) as Difficulty;

  return {
    prompt: str(raw.prompt),
    type: finalType,
    options: finalType === "multiple_choice" ? options : [],
    answer: str(raw.answer),
    difficulty: finalDiff,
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

export async function gradeAnswer(ctx: {
  questionPrompt: string;
  correctAnswer: string;
  response: string;
  concept: string;
  grade?: string;
}) {
  const { questionPrompt, correctAnswer, response, concept, grade } = ctx;
  const prompt = `You are AHA grading one student answer. ${gradeLine(grade)}
Concept: ${concept}
Question: ${questionPrompt}
Expected answer: ${correctAnswer}
Student answered: "${response || "(blank)"}"

Decide whether the student has the right idea, allowing for equivalent forms (2/4 = 0.5, "$3" = "3", case and spacing differences). For short answers, accept a correct idea expressed differently.
- "feedback": one or two sentences addressed to the student. If wrong, name the exact step or assumption that went wrong and what it implies. If right, name what they did correctly. Never say only "incorrect" or "try again".
- "correct_answer": the expected answer, plainly.
- "explanation": why that answer is correct, in one or two sentences.
- "misconception": if the answer reveals a wrong mental model, state it in one sentence. Otherwise an empty string.
Return JSON only.`;

  const raw = await invokeStructuredJSON(prompt, GRADE_SCHEMA);
  return {
    correct: Boolean(raw.correct),
    feedback: str(raw.feedback),
    correct_answer: str(raw.correct_answer, correctAnswer),
    explanation: str(raw.explanation),
    misconception: str(raw.misconception),
  };
}

const HINT_SCHEMA = {
  type: "object",
  properties: { hint: { type: "string" } },
  required: ["hint"],
};

export async function generateHint(ctx: {
  questionPrompt: string;
  correctAnswer: string;
  concept: string;
  grade?: string;
}) {
  const { questionPrompt, correctAnswer, concept, grade } = ctx;
  const prompt = `You are AHA giving a hint, never the answer. ${gradeLine(grade)}
Concept: ${concept}
Question: ${questionPrompt}
Correct answer (never reveal, never state numerically or verbatim): ${correctAnswer}
Write one hint under 30 words that points at the first correct move and leaves the work to the student. Return JSON only.`;
  const raw = await invokeStructuredJSON(prompt, HINT_SCHEMA);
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

export async function evaluateUnderstanding(ctx: {
  session: LearningSessionRow;
  questions: Array<QuestionRow & { correct_answer: string }>;
  hintsUsed: number;
  grade?: string;
}): Promise<VerificationData> {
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
The student's original diagnosed gap: ${(session.diagnosis?.misconceptions ?? []).map((m) => m.description).join(" ") || "none recorded"}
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

  const raw = await invokeStructuredJSON(prompt, VERIFY_SCHEMA);
  const transferQuestion = [...questions].reverse().find((q) => q.phase === "transfer");
  const transferOk = Boolean(raw.transfer_correct) && transferQuestion?.is_correct === true;
  const rawStatus = str(raw.mastery_status);
  let status = (
    ["learning", "needs_improvement", "almost_mastered", "mastered"].includes(rawStatus)
      ? rawStatus
      : "learning"
  ) as VerificationData["mastery_status"];

  // Structural guarantee: mastery is impossible without verified independent transfer.
  if ((!transferOk || hintsUsed >= 3) && status === "mastered") status = "almost_mastered";
  const score = Math.max(0, Math.min(100, Math.round(num(raw.mastery_score, 0))));

  return {
    mastery_score: transferOk ? score : Math.min(score, 84),
    mastery_status: status,
    transfer_correct: transferOk,
    evidence: list(raw.evidence)
      .map((x) => str(x))
      .filter(Boolean)
      .slice(0, 5),
    remaining_misconceptions: list(raw.remaining_misconceptions)
      .map((x) => str(x))
      .filter(Boolean),
    next_steps: list(raw.next_steps)
      .map((x) => str(x))
      .filter(Boolean)
      .slice(0, 4),
    prerequisites: list(raw.prerequisites)
      .map((x) => str(x))
      .filter(Boolean)
      .slice(0, 3),
    summary: str(raw.summary),
  };
}

/* ------------------------------------------------------------------ */
/* Recommendations + Revision                                          */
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

export async function generateRecommendations(ctx: {
  profile: ProfileRow;
  concepts: ConceptRow[];
  sessions: LearningSessionRow[];
  misconceptions: MisconceptionRow[];
}) {
  const { profile, concepts, sessions, misconceptions } = ctx;
  const conceptBlock = concepts
    .slice(0, 30)
    .map(
      (c) =>
        `- ${c.subject} / ${c.topic || "general"} / ${c.name}: mastery ${Math.round(Number(c.mastery_score) || 0)}% (${
          c.mastery_status
        }), ${c.attempts || 0} attempt(s)`,
    )
    .join("\n");
  const sessionBlock = sessions
    .slice(0, 8)
    .map((s) => `- ${s.subject} / ${s.concept}: ${s.status}, mastery ${Number(s.mastery_score) || 0}%`)
    .join("\n");
  const misconceptionBlock = misconceptions
    .slice(0, 10)
    .map((m) => `- ${m.concept}: ${m.description}`)
    .join("\n");

  const prompt = `You are AHA recommending what this high school student should learn next.
Grade: ${profile.grade_level || "high school"}. Preferred subjects: ${(profile.preferred_subjects || []).join(", ") || "not set"}.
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

  const raw = await invokeStructuredJSON(prompt, RECO_SCHEMA);
  return {
    recommendations: list(raw.recommendations)
      .map((item) => {
        const r = (item ?? {}) as Record<string, unknown>;
        const focus = str(r.focus);
        return {
          subject: str(r.subject, "General"),
          concept: str(r.concept),
          reason: str(r.reason),
          focus: (["weak", "review", "extend"].includes(focus) ? focus : "review") as
            "weak" | "review" | "extend",
        };
      })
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

export async function generateRevisionPlan(ctx: {
  profile: ProfileRow;
  concepts: ConceptRow[];
  misconceptions: MisconceptionRow[];
  mistakes: QuestionRow[];
}) {
  const { profile, concepts, misconceptions, mistakes } = ctx;
  const conceptBlock = concepts
    .slice(0, 40)
    .map(
      (c) =>
        `- ${c.subject} / ${c.name}: ${Math.round(Number(c.mastery_score) || 0)}% (${c.mastery_status}), last reviewed ${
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
Grade: ${profile.grade_level || "high school"}. Preferred subjects: ${(profile.preferred_subjects || []).join(", ") || "not set"}.

Concepts:
${conceptBlock || "(none yet)"}

Open misconceptions:
${misconceptionBlock || "(none)"}

Recent wrong answers:
${mistakeBlock || "(none)"}

Order what to revise: unresolved misconceptions first, then low mastery, then concepts not reviewed in over 10 days, then important prerequisites.
Return at most 4 items with priority 1 (highest) to 4, each with one sentence of evidence-based reasoning. "summary" is one sentence describing the plan.
Return JSON only.`;

  const raw = await invokeStructuredJSON(prompt, REVISION_SCHEMA);
  return {
    summary: str(raw.summary),
    items: list(raw.items)
      .map((item) => {
        const i = (item ?? {}) as Record<string, unknown>;
        return {
          subject: str(i.subject, "General"),
          concept: str(i.concept),
          reason: str(i.reason),
          priority: Math.max(1, Math.min(9, Math.round(num(i.priority, 3)))),
        };
      })
      .filter((i) => i.concept)
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 4),
  };
}

/* ------------------------------------------------------------------ */
/* Study Material Extraction (PDF / Image / Text / Markdown)           */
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

export async function extractMaterial(file: AttachedFile) {
  const prompt = `Read the attached study material ("${file.fileName}") and return it as usable teaching notes.
- "title": a short human title for the material.
- "summary": 2 sentences describing what it covers.
- "topics": the main topics it teaches, each with 2-4 key points copied faithfully from the content.
- "extracted_text": the readable content, cleaned of headers, page numbers and layout artefacts, preserving the actual explanations, definitions, formulas and examples. Do not invent content that is not in the file. If the file is unreadable, return an empty extracted_text.
Return JSON only.`;

  const raw = await invokeStructuredJSON(prompt, MATERIAL_SCHEMA, file);
  const extracted = str(raw.extracted_text);
  if (!extracted || extracted.length < 20) {
    throw new AiServiceError("That file didn't contain readable text. Try a PDF or a plain text file.", 422);
  }

  return {
    title: str(raw.title, file.fileName),
    summary: str(raw.summary),
    topics: list(raw.topics)
      .map((item) => {
        const t = (item ?? {}) as Record<string, unknown>;
        return {
          name: str(t.name),
          key_points: list(t.key_points)
            .map((k) => str(k))
            .filter(Boolean)
            .slice(0, 5),
        };
      })
      .filter((t) => t.name)
      .slice(0, 10),
    extracted_text: extracted.slice(0, 14000),
  };
}

/* ------------------------------------------------------------------ */
/* Misconception DNA Consolidation                                     */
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

export async function consolidateMisconceptions(ctx: {
  subject: string;
  concept: string;
  grade?: string;
  observations: Array<{ concept: string; quote: string; note: string }>;
  existing: MisconceptionPatternRow[];
}) {
  const { subject, concept, grade, observations, existing } = ctx;
  const evidenceBlock = observations
    .map(
      (o, i) =>
        `${i + 1}. Concept: ${o.concept}\n   The student's own answer: "${o.quote}"\n   What AHA observed: ${o.note}`,
    )
    .join("\n");
  const existingBlock = existing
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

  const raw = await invokeStructuredJSON(prompt, PATTERN_SCHEMA);
  return {
    patterns: list(raw.patterns)
      .map((item) => {
        const p = (item ?? {}) as Record<string, unknown>;
        return {
          name: str(p.name),
          description: str(p.description),
          reasoning_error: str(p.reasoning_error),
          correct_reasoning: str(p.correct_reasoning),
          concept: str(p.concept, concept),
          related_concepts: list(p.related_concepts)
            .map((x) => str(x))
            .filter(Boolean)
            .slice(0, 3),
          prerequisite_gaps: list(p.prerequisite_gaps)
            .map((x) => str(x))
            .filter(Boolean)
            .slice(0, 3),
          evidence_quote: str(p.evidence_quote),
        };
      })
      .filter((p) => p.name && p.description)
      .slice(0, 3),
  };
}

/* ------------------------------------------------------------------ */
/* Explain It Back Evaluation                                          */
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

export async function evaluateExplanation(ctx: {
  subject: string;
  concept: string;
  grade?: string;
  response: string;
}) {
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

  const raw = await invokeStructuredJSON(prompt, EXPLAIN_SCHEMA);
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
    strengths: list(raw.strengths)
      .map((x) => str(x))
      .filter(Boolean)
      .slice(0, 3),
    gaps: list(raw.gaps)
      .map((x) => str(x))
      .filter(Boolean)
      .slice(0, 3),
    missing_reasoning: list(raw.missing_reasoning)
      .map((x) => str(x))
      .filter(Boolean)
      .slice(0, 3),
    incorrect_assumptions: list(raw.incorrect_assumptions)
      .map((x) => str(x))
      .filter(Boolean)
      .slice(0, 3),
    feedback: str(raw.feedback),
  };
}
