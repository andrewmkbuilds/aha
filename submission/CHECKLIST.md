# AHA — Final Devpost Submission Checklist

Status legend: `[x]` done by the assistant in this repository; `[ ]` requires your action.

## 1. Prepared in this package (done by the assistant)

- [x] Inspected the repository (`package.json`, lockfile, config, migrations, Edge Function, source imports) and the live site.
- [x] Wrote final project title, tagline, short description, full description, problem statement, target audience, solution, differentiators, technology list, and AI model list in `SUBMISSION.md`.
- [x] Wrote the verified technology and AI audit in `TECH_STACK.md`.
- [x] Wrote the 2:40 demo video script with timestamps and screen directions in `VIDEO_SCRIPT.md`.
- [x] Captured real screenshots from https://aha-school.vercel.app at 1920 × 1080 into `submission/screenshots/` (31 files).
- [x] Wrote `SCREENSHOTS_INDEX.md`, including the list of screens that could not be captured with live data.
- [x] Left the demo video URL and Ryze Submission ID as blank placeholders in `SUBMISSION.md`.
- [x] Did not register, submit, or publish anything. Did not change application code or design.

## 2. Your actions on Ryze

- [ ] Register the team on Ryze Hacks 2026 (if not already registered).
- [ ] Save the Ryze Submission ID exactly as Ryze shows it.
- [ ] Confirm the project is associated with Ryze Hacks 2026.

## 3. Your actions on Devpost

- [ ] Join Ryze Hacks 2026 on Devpost.
- [ ] Create or open the AHA project page.
- [ ] Add the project title: **AHA — Don't Just Learn It. Understand It.**
- [ ] Add the tagline: **Don't just learn it. Understand it.**
- [ ] Paste the short description and the full description from `SUBMISSION.md`.
- [ ] Paste the technology list from `TECH_STACK.md` (copy-paste block at the end).
- [ ] Paste the AI provider and model list from `TECH_STACK.md` and `SUBMISSION.md`.
- [ ] Add the GitHub repository URL: https://github.com/andrewmkbuilds/aha
- [ ] Add the live demo URL: https://aha-school.vercel.app
- [ ] Enter the Ryze Submission ID in the field Ryze/Devpost requires. Copy it from Ryze; do not guess it.
- [ ] Upload the screenshots you want in the gallery. Use files from `submission/screenshots/` and follow `SCREENSHOTS_INDEX.md`.

## 4. Your actions for the demo video

- [ ] Restore AI provider capacity (the deployed function returned HTTP 503 `AHA has reached its AI usage limit right now` on 19 December 2026).
- [ ] Sign in with a clean demo account that has at least one completed, verified session so the dashboard, Understanding Engine, and Knowledge Map show real data.
- [ ] Record the demo following `VIDEO_SCRIPT.md` (target 2:40, maximum 3:00).
- [ ] Confirm the recording shows only the real application, with no API keys, passwords, or personal data.
- [ ] Upload the video to YouTube or Vimeo (public or unlisted as allowed by the hackathon rules).
- [ ] Add the video URL to Devpost and to `SUBMISSION.md` (replace the placeholder).
- [ ] Optional: replace the empty-state screenshots (`21`, `21b`, `21c`, `21d`, `22`, `23`, `24`) with populated captures from the real demo session.

## 5. Final review before submitting

- [ ] Confirm the project title, tagline, and links are correct and spelled exactly as in `SUBMISSION.md`.
- [ ] Confirm the video URL opens without signing in (if the rules require a public or unlisted video).
- [ ] Confirm the GitHub repository is public (or shared with judges as the hackathon requires) and that the `submission/` folder is pushed to GitHub.
- [ ] Check that no file in the repository contains real secrets (`.env.local` is gitignored; `.env.example` has placeholders only).
- [ ] Review the legal pages note: the live Privacy Policy and Terms of Service still contain draft banners and bracketed placeholders. That is intentional for now. Fill them before public launch; it does not block the hackathon submission unless the rules require final legal policies.
- [ ] Submit on Devpost before the Ryze Hacks 2026 deadline. The assistant did not submit anything.

## Current known limitations (report honestly if judges ask)

- **AI capacity:** on 19 December 2026 a live call to `evaluateExplanationAttempt` returned HTTP 503 with the friendly usage-limit message. The app handles this without a fake success, but live AI features cannot be demonstrated until capacity returns.
- **Screenshot data:** learning sessions, misconception patterns, genome scores, forgetting predictions, and explanation feedback could not be populated without AI, so those screenshots show real empty states or the labelled landing preview.
- **AI model name:** the code default and the deployed Privacy Policy state `gemini-4-hydrogen` on Google Gemini. The production `AI_MODEL` secret cannot be read from outside, so the exact runtime model is documented, not independently observed.
- **Edge CORS:** during earlier production QA, the deployed Edge Function returned the production origin header for disallowed origins. Browsers still block the response, so it is not exploitable, but a stricter fail-closed fix exists locally and is not deployed. Do not claim a CORS fix that is not live.
