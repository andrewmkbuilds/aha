# AHA — Devpost Submission Content

## Project title

**AHA — Don't Just Learn It. Understand It.**

## Tagline

Don't just learn it. Understand it.

## Short description (about 50 words)

AHA is an AI learning system for high-school students. It diagnoses why an answer is wrong, names the misconception behind it, rebuilds understanding in the student's preferred style, and verifies mastery with an unseen transfer question. AHA tracks learning through Misconception DNA, Learning Genome, Forgetting Radar, Explain It Back, and a Knowledge Map.

## Full project description

Most study tools measure activity: videos watched, cards reviewed, questions completed. When a student gets something wrong, they usually see a mark and maybe a correct answer. That does not reveal which mental model failed, so the same error often comes back.

AHA is an AI-powered learning intelligence system for high-school students (grades 9–12). Each session runs a six-stage loop:

1. **Diagnose** — adaptive diagnostic questions probe how the student thinks about one concept.
2. **Identify** — AHA names the specific reasoning error and records the student's own answer as evidence.
3. **Rebuild** — a targeted explanation matched to the student's preferred style (simple, step-by-step, real-world, visual, or analogy), plus a Socratic tutor that gives hints before answers.
4. **Challenge** — fresh problems whose difficulty adapts to accuracy.
5. **Verify** — an unseen transfer question. Mastery is awarded only when the student answers it independently; completion alone never earns it.
6. **Track** — mastery, prerequisites, and resolved misconceptions update the student's learning record.

The **Understanding Engine** turns those records into evidence-based views:

- **Misconception DNA** deduplicates and tracks active, recurring, and resolved reasoning-error patterns, each with the student's answer as evidence.
- **Learning Genome** computes five dimensions — Conceptual, Application, Retention, Reasoning, and Consistency — from recorded answers, sessions, and explanations, with historical snapshots.
- **Forgetting Radar** predicts which concepts are likely to fade, based on mastery, verification status, attempts, and time since review.
- **Explain It Back** scores a written explanation on conceptual accuracy, reasoning, application, and clarity, and quotes unsupported assumptions back to the student.
- **Knowledge Map** shows concepts as a prerequisite dependency graph and topic hierarchy, linked to session history.

Students and independent learners benefit directly. Teachers and tutors can interpret the evidence behind each mastery status. What separates AHA from a general AI chatbot is the enforced flow: diagnose first, teach the specific gap, then require independent proof before marking a concept mastered. All AI calls run server-side in a Supabase Edge Function; API keys never reach the browser.

## Problem statement

A wrong answer is a symptom, not a diagnosis. Common study tools tell students that an answer is wrong or show the correct solution, but they rarely identify the reasoning that produced the error. Without that, students repeat the same misconception, rely on hints, and mistake completion for understanding.

## Target audience

- High-school students in grades 9–12 who want to understand difficult concepts.
- Independent learners preparing for exams.
- Teachers, tutors, and parents who want evidence of what a student actually understands.

## Our solution

AHA combines a six-stage diagnostic learning loop with an Understanding Engine that keeps evidence of how a student's reasoning changes over time. Every concept ends in an unseen transfer question, so mastery is verified rather than assumed.

## How it works

- The student names a subject and concept in the learning workspace (`/learn`).
- An authenticated serverless action (`aha-api` Edge Function) asks the AI provider for diagnostic questions, stores them, and keeps correct answers in a server-only table that browser clients cannot read.
- After diagnosis, AHA analyses the student's answers, names misconceptions, builds a tailored lesson, and stores the evidence.
- The student works through challenge questions with adaptive difficulty, then one unseen transfer question.
- A final evaluation records mastery, updates the Knowledge Map and Understanding Engine, and queues revision.
- Explain It Back and file uploads (PDF, TXT, MD, PNG, JPG up to 15 MB, stored privately per user) reuse the same server-side AI layer.

## What makes AHA different

- **It diagnoses reasoning, not just answers.** Feedback names the step that broke, backed by the student's own response.
- **Mastery is verified, not assumed.** Only an independently answered transfer question awards mastery.
- **The AI is one part of a larger system.** Learning Genome and Forgetting Radar are deterministic calculations over recorded evidence, not AI guesses.
- **It keeps an evidence trail.** Misconception DNA, verified mastery, and explanation history can be inspected in one place.
- **It is built with privacy controls.** Row Level Security on every student table, private per-user file storage, server-only answer keys, consent versioning, age gating, and in-app deletion of learning data or the whole account.

## Technologies used

React 19, TypeScript, Vite 8, TanStack Router, TanStack Query, Tailwind CSS, Radix UI primitives, Framer Motion, Lucide React, Recharts, Three.js, Sonner, Supabase (PostgreSQL 17, Row Level Security, Supabase Auth, Supabase Storage, Edge Functions on Deno), Google Gemini API (Generative Language API) via a server-side Edge Function, Vercel (static SPA hosting, SPA rewrites, security headers), ESLint, Prettier.

See `TECH_STACK.md` for the full verified audit and evidence.

## AI models and APIs used

- **Primary provider:** Google Gemini API (`generativelanguage.googleapis.com`, `generateContent`), called only from the `aha-api` Supabase Edge Function.
- **Default model:** `gemini-4-hydrogen` (code default; the server can override it with the `AI_MODEL` secret).
- **Production statement:** the deployed Privacy Policy states the active production deployment routes AI requests directly to the Google Gemini API with model `gemini-4-hydrogen`. The exact runtime model cannot be verified externally because the server secret is not public.
- **Built-in fallback providers (only used if configured or if Gemini is unset):** Vercel AI Gateway (`ai-gateway.vercel.sh`, default `google/gemini-2.5-flash`) and OpenAI (`api.openai.com`, default `gpt-4o-mini`).
- **Model selection:** dynamic on the server through `AI_PROVIDER`, `AI_MODEL`, and `AI_BASE_URL`. It is not selected in the browser.
- **Features that call AI:** diagnostic question generation, diagnosis and lesson generation, Socratic tutor reply, challenge and transfer question generation, answer grading, hints, mastery verification, learning recommendations, revision plans, misconception consolidation, written-explanation evaluation, and study-material extraction.
- **Features that are deterministic (no AI):** Learning Genome dimensions, genome history, Forgetting Radar retention prediction, and concept dependency graph layout.

## Links

- **GitHub repository:** https://github.com/andrewmkbuilds/aha
- **Live demo:** https://aha-school.vercel.app
- **Demo video:** `[PASTE YOUR VIDEO URL HERE AFTER UPLOAD]`
- **Ryze Submission ID:** `[PASTE YOUR RYZE SUBMISSION ID HERE]`
- **Team / registration:** not registered or submitted by this submission package. Complete this on Ryze and Devpost yourself.
