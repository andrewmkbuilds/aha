# AHA — Demo Video Script (2:40 target)

**Format:** screen recording of the live site at https://aha-school.vercel.app.
**Voice:** calm, direct, student-first. Short sentences.
**Recording note:** the deployed AI provider was returning an HTTP 503 quota error during screenshot capture on 19 December 2026. Record the real end-to-end session after AI capacity is restored. If capacity is still unavailable on recording day, use the landing-page interactive preview (labelled "simulated example" on screen) for the diagnosis scenes, and say clearly in the voiceover that it is the built-in preview, not a live AI run. Do not imply that an untested flow works.

## Before you record

1. Sign in with a clean demo student account (not a personal account), dark theme, 1920 × 1080 capture, browser at 100% zoom.
2. Close DevTools, notifications, other tabs, and any window that shows an email address, API key, or another student's data.
3. Check that `/learn`, `/explain`, `/understanding`, and `/knowledge-map` load, and that the demo account has one completed session with a verified mastery entry so the dashboard and Understanding Engine are not empty.
4. Stop the recording if the AI quota error appears. Do not cut around it to make it look like a result.

## Scene-by-scene plan

| Time | Scene | Screen direction | Voiceover |
| --- | --- | --- | --- |
| 0:00–0:12 | Hook | Open on the landing hero. Let the 3D tile animation play. Slowly scroll past the headline "Understanding changes everything." | "A wrong answer is a symptom. It is not a diagnosis. Most study tools stop at the mark. AHA asks a harder question: why did the reasoning break?" |
| 0:12–0:27 | The problem | Scroll to "Six phases. Every session. No shortcuts." Hover the six phase cards in order: Diagnose, Identify, Rebuild, Challenge, Verify, Track. | "Students repeat the same mistakes because nobody names the wrong mental model behind the answer. AHA is built for grades nine to twelve. Every session runs the same six-stage loop." |
| 0:27–0:47 | Diagnose | Open `/learn`. Show the filled session setup (Mathematics, linear equations with inverse operations, Standard, Step by step). Click "Start diagnosis." Show the first diagnostic question. | "I bring one concept I do not understand. I pick a subject, a concept, a difficulty, and how I want explanations. AHA writes four diagnostic questions that probe how I think, not what I memorised." |
| 0:47–1:05 | Identify the misconception | Show the Identify step. Point at the named reasoning error and the quoted student answer. | "Then AHA names the exact step where my reasoning broke. Not 'try again.' It shows my own answer as evidence, and records the misconception in my profile." |
| 1:05–1:25 | Rebuild understanding | Show the Rebuild lesson: numbered steps, worked example, analogy, key points. Open the tutor chat and ask one question. Show the hint-style reply. | "The lesson is rebuilt around my gap, in my preferred explanation style: simple, step by step, real world, visual, or analogy. The tutor gives hints before answers, so the reasoning stays mine." |
| 1:25–1:42 | Challenge with adaptive difficulty | Show a challenge question, answer it. Show the feedback and the next question. | "New problems follow. Difficulty rises when I get them right and drops when I struggle. Hints stay available, and every answer is graded with a reason." |
| 1:42–2:00 | Verify with a transfer question | Show the Verify step. Read the transfer question. Answer it independently. Show the mastery result. | "Here is the differentiator. Finishing the lesson does not earn mastery. One unseen transfer question does. AHA checks whether understanding holds in a new context. Only then does it update my mastery." |
| 2:00–2:25 | The Understanding Engine | Open `/understanding`. Scroll through Learning Genome, Misconception DNA, Forgetting Radar, and Verified Mastery. Then open `/knowledge-map` and hover a concept node. | "Every answer feeds the Understanding Engine. Learning Genome scores five deterministic dimensions: Conceptual, Application, Retention, Reasoning, and Consistency. Misconception DNA tracks patterns that are active, recurring, or resolved, with the evidence attached. Forgetting Radar predicts what will fade next. The Knowledge Map shows concepts and their prerequisites." |
| 2:25–2:37 | Explain It Back | Open `/explain`, show the composer and one scored explanation result. Show the rubric and quoted assumptions. | "Explain It Back tests the hardest level: can I teach it? AHA scores conceptual accuracy, reasoning, application, and clarity, and quotes my unsupported assumptions back to me." |
| 2:37–2:40 | Close | Cut to the landing hero or hold on the dashboard. | "Diagnose the misconception. Rebuild the reasoning. Verify the transfer. AHA. Don't just learn it. Understand it." |

## Feature emphasis

- **Most screen time:** Identify (misconception analysis) and Verify (transfer question). These are the main differentiators.
- **Second priority:** Rebuild with the Socratic tutor, and the Understanding Engine (Misconception DNA, Learning Genome, Forgetting Radar).
- **Brief but visible:** Explain It Back and Knowledge Map.
- **Do not overclaim:** do not say the AI never makes mistakes, do not claim mastery proves permanent knowledge, and do not claim teacher or school dashboards (AHA does not have them).

## Closing statement (voiceover and on-screen text)

"Don't just learn it. Understand it."

## Honest claims reference

Say only what is in the product:

- Six-stage loop per session: Diagnose, Identify, Rebuild, Challenge, Verify, Track.
- Verified mastery requires an independently answered transfer question.
- Five explanation styles: simple, step by step, real world, visual, analogy.
- Understanding Engine dimensions: Conceptual, Application, Retention, Reasoning, Consistency.
- Five engine views: Learning Genome, Misconception DNA, Forgetting Radar, Explain It Back, Knowledge Map.
- AI runs server-side; API keys are never sent to the browser.
- Account deletion, learning-data deletion, private per-user file storage, and consent records exist in Settings.
