# AHA — Screenshot Index

All screenshots were captured on 19 December 2026 from the deployed site at https://aha-school.vercel.app in a 1920 × 1080 Chromium viewport. No mockups or generated images were used. No passwords, API keys, or personal data appear in the screenshots. The demo account used the display name "Alex" and the non-personal email address `aha.qa.1234@yopmail.com`; the email is only visible in the Settings screenshot.

## Captured screenshots

| File | What it shows | Where it belongs on Devpost |
| --- | --- | --- |
| `01-landing-hero.png` | Landing page hero: AHA branding, "Understanding changes everything.", value proposition, Start learning button, Three.js tile scene | Hero / first screenshot |
| `02-landing-learning-loop-diagnose.png` | Landing interactive preview, Diagnose phase | Product overview (secondary) |
| `03-landing-learning-loop-identify.png` | Landing interactive preview, Identify phase, showing a named reasoning error | Product overview / misconception analysis (landing preview, simulated example label visible) |
| `04-landing-learning-loop-rebuild.png` | Landing interactive preview, Rebuild phase | Product overview (secondary) |
| `05-landing-learning-loop-challenge.png` | Landing interactive preview, Challenge phase | Product overview (secondary) |
| `06-landing-learning-loop-verify.png` | Landing interactive preview, Verify phase | Product overview (secondary) |
| `07-landing-learning-loop-track.png` | Landing interactive preview, Track phase | Product overview (secondary) |
| `08-landing-six-phases.png` | Landing section: "Six phases. Every session. No shortcuts." with all six stages explained | How it works |
| `09-landing-features.png` | Landing capabilities grid (misconceptions, adaptive explanations, verified mastery, knowledge map, own material, revision, prerequisites, hints) | Features |
| `10-landing-knowledge-map-demo.png` | Landing Knowledge Map section with sample prerequisite graph and mastery legend | Knowledge Map (marketing view) |
| `11-landing-faq.png` | Landing FAQ section | Supporting (optional) |
| `11b-landing-footer.png` | Landing footer with product statement and legal links | Supporting (optional) |
| `12-login.png` | Sign-in page (email and password, Google button, links) | Setup / authentication (optional) |
| `13-onboarding-profile-step.png` | Onboarding step 1 of 5: first name | Setup (optional) |
| `14-onboarding-subjects.png` | Onboarding step 3 of 5: preferred subjects | Setup (optional) |
| `15-onboarding-goals.png` | Onboarding step 5 of 5: learning goals | Setup (optional) |
| `16-student-dashboard.png` | Student dashboard for a new account: greeting, overview stats, continue learning, quick actions, knowledge map preview, recommendations, Understanding Engine card, sidebar navigation | Student dashboard |
| `17-learn-session-setup.png` | Learning workspace session setup (empty form) | Learning workspace |
| `18-learn-session-setup-filled.png` | Learning workspace session setup with Mathematics, linear equations, standard difficulty, step-by-step style, and the "What happens next" six-phase panel | Learning workspace / AI learning workspace |
| `19-explain-it-back-setup.png` | Explain It Back concept selection page with the "What AHA looks for" rubric list | Explain It Back |
| `20-explain-it-back-composer.png` | Explain It Back written-response composer for "Solving linear equations with inverse operations" | Explain It Back |
| `21-understanding-engine.png` | Understanding Engine top view: verified mastery, open patterns, needs attention, explanations counters; Learning Genome panel; Misconception DNA panel start | Understanding Engine / Learning Genome / Misconception DNA |
| `21b-understanding-misconception-dna.png` | Understanding Engine scrolled to Misconception DNA | Misconception DNA |
| `21c-understanding-forgetting-radar.png` | Understanding Engine scrolled to Forgetting Radar | Forgetting Radar |
| `21d-understanding-verified-mastery.png` | Understanding Engine scrolled to Verified Mastery | Learning tracking (optional) |
| `22-knowledge-map.png` | Knowledge Map page with filters (All, Weak, Mastered, Graph, Topics) and the new-account empty state | Knowledge Map (screen exists; data is empty for a new account) |
| `23-analytics.png` | Analytics page for a new account | Analytics (optional) |
| `24-revision-centre.png` | Revision centre page for a new account | Revision (optional) |
| `25-settings.png` | Settings: profile, appearance, uploaded materials, Privacy &amp; consent section start | Account and privacy (optional) |
| `26-privacy-policy.png` | Privacy Policy page showing version `2026-12-18-draft-1.1` and the pre-launch implementation draft notice | Legal / privacy (optional; draft notices are intentional) |
| `27-terms-of-service.png` | Terms of Service page | Legal (optional) |

## Requested screens that could NOT be captured with live data

The deployed AI provider was returning HTTP 503 (`AHA has reached its AI usage limit right now`) on 19 December 2026. Because of that, no live learning session could be created or completed, and no AI evaluation or learning data existed for the demo account. The following requested screens are therefore **not** captured as populated application screens:

| Requested screenshot | Status | Why | What exists instead |
| --- | --- | --- | --- |
| Diagnostic questions (live session) | NOT CAPTURED | Starting a session requires an AI call, which currently returns 503 | `02-landing-learning-loop-diagnose.png` shows the labelled simulated preview only |
| Misconception analysis (live session) | NOT CAPTURED | Requires AI diagnosis of submitted answers | `03-landing-learning-loop-identify.png` shows the labelled simulated preview only |
| Adaptive teaching / Rebuild lesson (live session) | NOT CAPTURED | Requires AI lesson generation | `04-landing-learning-loop-rebuild.png` shows the labelled simulated preview only |
| Learning challenges (live session) | NOT CAPTURED | Requires AI question generation | `05-landing-learning-loop-challenge.png` shows the labelled simulated preview only |
| Transfer verification (live session) | NOT CAPTURED | Requires AI question generation and grading | `06-landing-learning-loop-verify.png` shows the labelled simulated preview only |
| Misconception DNA with real patterns | NOT CAPTURED | No session data exists without AI | `21b-understanding-misconception-dna.png` shows the empty state; the page and counters are real |
| Learning Genome with scored dimensions | NOT CAPTURED | No graded answers or explanation attempts exist without AI | `21-understanding-engine.png` shows the empty state and the calculation explanation |
| Forgetting Radar with predictions | NOT CAPTURED | Requires studied concepts | `21c-understanding-forgetting-radar.png` shows the empty state |
| Explain It Back with feedback | NOT CAPTURED | Evaluating an explanation returns 503 | `20-explain-it-back-composer.png` shows the real composer |
| Knowledge Map with concept nodes | NOT CAPTURED | Requires completed sessions | `22-knowledge-map.png` shows the empty state; `10-landing-knowledge-map-demo.png` shows the landing illustration |

**Honest note for the Devpost gallery:** use only the captured files. Replace the empty-state app screenshots with populated ones only after a real AI-backed session is completed on the demo account, for example by adding those screens after AI capacity is restored. Do not edit screenshots to add data.
