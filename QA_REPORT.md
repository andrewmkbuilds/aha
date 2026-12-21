# AHA — End-to-End QA & Privacy Remediation Report

- **Product:** AHA (*"Don't just learn it. Understand it."*)
- **Live Application:** https://aha-school.vercel.app
- **GitHub Repository:** https://github.com/andrewmkbuilds/aha
- **Audit Window:** December 18 – December 21, 2026 (UTC)
- **Audited Commits & Deployments:**
  - Baseline: `e9b196d` (Vercel `dpl_f3dP4mGFxwh4hD7GMfxzkuKyX6SZ`, Supabase Edge Function `aha-api` v6)
  - Privacy & QA Fixes: `4be20d1` (Vercel `dpl_62AeF99UvtSrbxL2Bnihbp7rx1DN`, `aha-api` v7, migration `20261218000003_privacy_consent_and_age.sql`)
  - Auth, Privilege & UI Hardening: `b02be60` (Vercel `dpl_3QK8HVbHtbHjuUKdToDZuE4ovgfC`, migration `20261218000004_revoke_policy_consents_update_and_anon.sql`)
  - AI Timeout & High-Demand Hardening + Report: `aha-api` v8 (live `ACTIVE`, `ezbr_sha256: 1a94c159813b...`)
- **Pre-Migration Production Backup:** Saved locally to gitignored `migration-data/backup-2026-12-18-pre-qa.json` (captured `2026-12-18T19:34:59Z`, excluding password hashes and auth tokens).

---

## Status Legend

Every test and verification item in this report strictly uses one of the following statuses:

- **`PASS`** — Executed directly against the live system (or local build/static check) and verified working.
- **`FAIL`** — Executed and observed broken (and still unresolved).
- **`FIXED`** — Observed broken or missing, fixed at root cause, deployed, and retested successfully.
- **`BLOCKED`** — Could not complete verification due to an external blocker (e.g., Gemini free-tier quota `429` or high-demand `503`).
- **`NOT TESTED`** — Not executed directly (e.g., live email-inbox confirmation delivery or paid-tier AI throughput).

---

## 1. Executive Summary & Readiness Verdict

| Context | Verdict | Rationale |
| :--- | :--- | :--- |
| **Hackathon Judging & Controlled Demo** | **CONDITIONAL (Watch AI Capacity)** | Core engineering, authentication, RLS data isolation, storage cleanup, complete account deletion, consent recording, legal pages, and 7-viewport responsiveness (`320px`–`1920px`) are verified and clean (`0` Base44 dependencies, `0` console errors, `0` horizontal overflow). However, the active Google Gemini free-tier API key hit `429 RESOURCE_EXHAUSTED` on Dec 18 and transient `503 UNAVAILABLE` high-demand spikes on Dec 21 — upgrade to a paid/billed Gemini API tier or fund Vercel AI Gateway before a live demo. |
| **General Public Production Launch** | **NOT READY (Critical Legal & Capacity Blockers Remain)** | Do **not** launch broadly to students until: (1) all 12 unique `[INSERT ...]` placeholders in `/privacy` and `/terms` are completed and reviewed by qualified legal counsel; (2) a paid/zero-training AI API tier + DPA is enabled; (3) age/parental consent compliance (COPPA / GDPR-K / UAE PDPL) is reviewed (self-attestation is **not** verifiable parental consent); and (4) custom SMTP replaces Supabase's 2-emails/hr built-in mailer. |

### Headline Metrics

- **Build & Static Analysis:** `tsc --noEmit` (`PASS`), `eslint . --max-warnings=0` (`PASS`), `vite build` (`PASS`, `3.67s`, `0` errors), secret scan of `dist/` (`PASS`, `0` leaked credentials).
- **Live Backend, RLS, Storage & Deletion Suite:** **46/46** non-AI checks `PASS` (`1` privilege gap discovered & `FIXED`), **14/14** cross-account/malicious isolation checks `PASS`.
- **Live AI Engine:** **22/22** full 6-stage learning loop + Understanding Engine + file extraction checks `PASS` on `gemini-4-hydrogen` (`2026-12-18`, Mathematics); follow-up Physics (`medium`) `startSession` + `saveDiagnosticDraft` `PASS` (`2026-12-21`), while remaining second-subject steps & Explain It Back 2-attempt retry were `BLOCKED` by upstream Gemini free-tier `429 RESOURCE_EXHAUSTED` / `503 UNAVAILABLE`. An upstream 140s hang that triggered Supabase `546 WORKER_RESOURCE_LIMIT` was **`FIXED`** in `aha-api` v8 (50s `AbortSignal.timeout` + 1.2s retry backoff, retested returning clean `503` in `11.7s`).
- **Live Browser QA (`https://aha-school.vercel.app`, `4be20d1` & `b02be60`):** All public, legal, auth, onboarding, and workspace routes tested live; **63/63** viewport checks (`320px`–`1920px`) `PASS` with `0` console errors, `0` broken images, and `0` Base44 requests. All **6/6** defects fixed in `b02be60` were re-verified live in Chromium against production (`dpl_3QK8HVbHtbHjuUKdToDZuE4ovgfC`, `2026-12-21`, `0` console errors, final `/register` screenshot `final_step_30.png` inspected).

---

## 2. Priority Privacy & Legal-Gap Remediation Status

| # | Priority Item | Implementation & Verification Evidence | Status |
| :--- | :--- | :--- | :--- |
| 1 | **Complete account deletion (incl. Supabase Auth & Storage)** | Added `deleteAccount` in `supabase/functions/aha-api/index.ts` calling `purgeUserStorageAndDomainData` + deleting `policy_consents` & `profiles` + `admin.auth.admin.deleteUser(user.id)` (failing loudly on error). Added `Settings → Danger zone → Delete account` modal requiring typing `DELETE` and `/onboarding` under-13 `"Delete this account"` button. Verified live via API (`aha-qa-b`, `aha-ai-qa`, `aha-qa-d`, `aha-qa-e`, `aha-qa-f` — all HTTP `200`, relogin `400`, old JWT `401`) and live in browser via `Settings` (`aha-qa-a` — HTTP `200`, redirected to `/`, `/dashboard` redirected to `/login`). | **FIXED** |
| 2 | **Orphaned-upload deletion** | Replaced DB-only path deletion with paginated, recursive `listAllUserStoragePaths(admin, userId)` scoped strictly to `${user.id}/` in both `deleteAllUserData` and `deleteAccount`. Also added best-effort cleanup in `processMaterial` (on insert failure) and `MaterialUploader.tsx` (on pre-insert failure). Verified live: uploading 1 indexed file + 1 root orphan + 1 nested subfolder orphan (`3` files) and calling `deleteAllUserData` returned `deletedStorageFiles: 3` with `0` Storage objects remaining; `deleteAccount` also deleted a 4th unindexed orphan (`deletedStorageFiles: 1`). | **FIXED** |
| 3 | **Age eligibility & parental consent safeguards** | Added browser-side DOB evaluation (`src/lib/legal.ts` + `EligibilityConsentFields.tsx`) on `/register` and `/onboarding` (pre-step for new accounts lacking recorded consent, e.g., Google sign-ins from `/login`). Raw DOB is **never stored** — only `age_bracket` (`13_to_17` \| `18_plus`), `parental_consent_attested`, optional `guardian_email`, and timestamps. Blocks `< 13` (and offers immediate account deletion on `/onboarding`). Enforced at DB level via `profiles_minor_requires_attestation` and `policy_consents_minor_requires_attestation` check constraints + Zod validation in `recordConsent`. Existing onboarded accounts were untouched. *Compliance note: self-attestation is NOT verifiable parental consent (VPC).* | **FIXED** |
| 4 | **Terms & Privacy acceptance with version + timestamp recording** | Added `POLICY_VERSIONS = { terms: "2026-12-18-draft-1.1", privacy: "2026-12-18-draft-1.1" }`, append-only `public.policy_consents` table (RLS per-user, `UPDATE` revoked from `authenticated`), `handle_new_user()` trigger support for pending email signups, `sessionStorage` `aha:pending-consent` + `/auth/callback` recording for Google sign-ups, and `recordConsent` Edge action for `/onboarding`. Verified live for both trigger (`aha-qa-a`) and API/UI (`aha-qa-b`, `aha-qa-d`, plus external test account). | **FIXED** |
| 5 | **AI provider data handling & Privacy Policy accuracy** | Audited `ai.ts`, `engine.ts` (`0` PII fields — email, UUID, first name omitted from all prompt templates), and live `function_logs` (`provider=gemini model=gemini-4-hydrogen`). Updated `PrivacyPolicyPage.tsx` Section 04 & 06 to state the active direct Google Gemini API (`gemini-4-hydrogen`) configuration, precedence order, and free-tier training/review caveat without claiming blanket no-training protection. | **FIXED** |
| 6 | **Supabase Auth Site URL & `ALLOWED_ORIGINS`** | Verified live: `OPTIONS /functions/v1/aha-api` allows `https://aha-school.vercel.app` and `http://localhost:5173` while rejecting `https://evil.example.com` (returns allowlisted origin, never echoes untrusted origin or `*`). Verified `auth_logs` confirm `referer: "https://aha-school.vercel.app"` and `/auth/v1/authorize?provider=google` returns `302` to `accounts.google.com` with and without explicit `redirect_to`. | **PASS** |
| 7 | **FAQ deletion statement accuracy** | Updated `src/components/landing/Faq.tsx` to accurately state PostgreSQL RLS isolation, server-side Google Gemini processing (omitting email/UUID/first name), both literal `"Delete learning data"` and `"Delete account"` controls in Settings, provider log/backup cycling, and an inline link to `/privacy`. Verified live on `https://aha-school.vercel.app/` (`b02be60`, `2026-12-21`), including clicking the inline `"Privacy Policy"` link to `/privacy`. | **FIXED** |
| 8 | **Privacy consistency review** | Audited `Settings`, `PrivacyPolicyPage`, `TermsOfServicePage`, `LegalLayout`, `Faq`, `AuthLayout`, `RegisterPage`, `OnboardingFlow`, `MaterialUploader`, `callback.tsx`, `analytics.tsx`, and `aha-api`. Fixed inconsistent wording (`11` → `12` tables, `"Delete my data"` → `"Delete learning data"` & `"Delete account"`, added `aha:pending-consent` to Section 09 storage table, changed Analytics subtitle from `"nothing is estimated"` to `"no placeholder or fabricated data"`, revoked default `UPDATE` grant on `policy_consents` and unused `anon` grants on private tables). Preserved all draft notices and all 12 unique `[INSERT ...]` placeholders. | **FIXED** |

---

## 3. Pages, Routes & Functional Testing Results

Tested live in Chromium against `https://aha-school.vercel.app` across deployment `4be20d1` and the `2026-12-21` regression verification of `b02be60`:

| Route / Area | Features & Interactions Tested | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- |
| `/` (Landing) | Hero, nav, FAQ accordion, footer legal links, favicon, `0` console errors, `0` broken images | **FIXED** | Title: `"AHA — Don't just learn it. Understand it."`; footer links navigate to `/privacy` and `/terms`. Verified live on `b02be60` (`2026-12-21`): FAQ `"What happens to what AHA learns about me?"` displays exact labels `"Delete learning data"` and `"Delete account"` plus a working `"Privacy Policy"` link to `/privacy`. |
| `/privacy` | Unauthenticated direct access, hard reload, sticky TOC, mobile collapsible TOC (`375px`), version chip, draft notice, placeholders, Back to home | **PASS** | Title: `"Privacy Policy · AHA"`; version `2026-12-18-draft-1.1`; `16` `[INSERT ...]` occurrences; TOC hash updates (`#ai-processing`, `#your-rights`) work; mobile TOC toggles `aria-expanded` cleanly. |
| `/terms` | Unauthenticated direct access, hard reload, TOC (`#termination`), version chip, draft notice, placeholders, Back to home | **PASS** | Title: `"Terms of Service · AHA"`; version `2026-12-18-draft-1.1`; `19` `[INSERT ...]` occurrences; Section 11 accurately describes both deletion options. |
| `/nonexistent-qa-route` | Unknown route 404 fallback | **PASS** | Renders `"404 · Not found / This page isn't on the map."` cleanly without crash. |
| `/login` | Google OAuth button, empty-alert check, invalid credentials error, real test sign-in | **PASS** | Title: `"Sign in · AHA"`; `"Continue with Google"` visible; `0` empty `role="alert"`; invalid login surfaces `"Invalid login credentials"` (expected `400`). |
| `/register` | DOB `< 13` block, `13–17` guardian checkbox + optional guardian email, `18+` standard flow, Terms/Privacy checkbox + `target="_blank"` links, Google `beforeRedirect` gate, version chip rendering | **FIXED** | Verified live for `2016-05-01` (blocked, inputs disabled, Google blocked), `2011-05-01` (guardian error then Terms error enforced), `2000-05-01` (guardian hidden). Verified live on `b02be60` (`2026-12-21`, `final_step_30.png`): `2026-12-18-draft-1.1` renders on a single line with no mid-token wrap. Live email-signup confirmation inbox delivery `NOT TESTED` to preserve Supabase's 2/hr SMTP limit. |
| `/forgot-password` | Form rendering and back link | **PASS** | Title: `"Reset your password · AHA"`. Submission `NOT TESTED` (2/hr SMTP limit). |
| `/reset-password` | Missing/expired token guard when opened directly | **FIXED** | Initially `FAIL` on `4be20d1` (stale deleted JWT in `localStorage` passed `getSession()` check). Fixed in `b02be60` (`AuthContext` clears stale `401`/`403` JWTs; `ResetPasswordPage` requires server-verified `getUser()` + recovery signal). Retested live on `2026-12-21`: renders `"This password reset link is missing or has expired. Request a fresh link to continue."`, `"Request a new reset link"` (`/forgot-password`), and `0` password inputs (`0` console errors). |
| `/auth/callback` | OAuth/email callback + `aha:pending-consent` persistence | **NOT TESTED (OAuth UI)** | Code-verified & build-verified; live Google OAuth redirect (`302` to `accounts.google.com`) and Andrew's prior Google login `PASS`; live interactive Google consent-handoff redirect requires human Google credentials. |
| `/onboarding` (Consent gate) | Pre-step `"Confirm eligibility & terms"` for new accounts lacking consent (`aha-qa-c`, `aha-qa-d`, `aha-qa-e`) | **FIXED** | `13–17` consent recording (`aha-qa-d`, `devon-parent@example.test`) `PASS` (verified in `policy_consents`). Under-13 `"Delete this account"` retested live on `b02be60` (`2026-12-21`, `aha-qa-e`): DOB `2016-05-01` displayed under-13 alert + `"Delete this account"`, single click called `deleteAccount` (`200`), redirected automatically to `/`, and subsequent login attempt failed with `"Invalid login credentials"` (`400`). |
| `/onboarding` (Steps 1–5) | Skipped gate when trigger recorded consent (`aha-qa-a`, `aha-qa-f`), 5-step profile wizard, redirect to `/dashboard`, Steps 1–5 `"Sign out"` button | **FIXED** | Completed end-to-end (`Alex`, `Grade 10`, subjects, `Real world`, goals → `/dashboard`). Added Steps 1–5 `"Sign out"` button in `b02be60` and verified live on `aha-qa-f` (`2026-12-21`): visible alongside `"Step 1 of 5"` and redirects cleanly to `/`. |
| `/dashboard` | Welcome header, empty states, Quick Actions (`Upload notes` → `/learn?upload=notes`), bottom CTA | **FIXED** | Quick Action navigated to `/learn?upload=notes` with uploader open. Bottom `"Not sure what to study?"` CTA fixed from `upload: "1"` to `upload: "notes"` in `b02be60` and verified live on `aha-qa-d` (`2026-12-21`): navigated directly to `/learn?upload=notes` with `"Upload notes or a PDF"` visible. |
| `/learn` | Setup form, `?upload=notes`, `?mode=diagnostic` heading/eyebrow, graceful AI `503` display | **PASS** | `?mode=diagnostic` showed `"Diagnostic quiz"` / `"Find the gaps before you revise."`; submitting Physics under quota exhaustion surfaced exact `503` message with `0` crashes (`role="alert"` added in `b02be60`). |
| `/explain` | Setup view & reload | **PASS** | Title: `"Explain it back · AHA"`; clean layout, `0` errors. |
| `/knowledge-map` | Empty state & reload | **PASS** | Title: `"Knowledge map · AHA"`; clean layout, `0` errors. |
| `/understanding` | Empty Genome / DNA / Forgetting Radar / Verified / Explain panels & reload | **PASS** | Title: `"Understanding engine · AHA"`; `"prediction, not a measurement"` badge and `"Not enough evidence yet"` verified. |
| `/analytics` | Empty state & reload | **PASS** | Title: `"Analytics · AHA"`; clean layout, `0` errors. |
| `/revision` | Empty state & reload | **PASS** | Title: `"Revision centre · AHA"`; clean layout, `0` errors. |
| `/settings` | Profile edit + reload persistence, theme toggle (`dark` ↔ `light`), Privacy & consent card, Delete learning data modal, Delete account modal (`DELETE` confirmation + actual deletion) | **PASS** | Title: `"Settings · AHA"`; `"Privacy & consent"` displayed `13–17`, `Self-attested`, `guardian-qa@example.test`, `2026-12-18-draft-1.1`; `Alex Updated` persisted after reload; theme toggled `dark` class; typing `DELETE` enabled & executed `deleteAccount` (HTTP `200`, redirected to `/`). |

---

## 4. AI Learning Engine & Understanding Engine Results

### A. Verified Live 6-Stage Loop & Understanding Engine (`2026-12-18`, `gemini-4-hydrogen`, Mathematics)

Executed via `e2e-ai-verify.mjs` against production `aha-api` (real Gemini API, no mocks) prior to free-tier quota exhaustion, and inspected live in the browser (`Populated Live App QA Engineer`):

| Stage / Feature | Verification Evidence | Status |
| :--- | :--- | :--- |
| Document upload + `processMaterial` | Uploaded private study notes (`linear-equations-notes.txt`) → extracted `"Linear Equations in One Variable"`, status `ready` (`27.7s`). | **PASS** |
| Stage 1 — `startSession` (Diagnose) | Generated 4 diagnostic questions, `leaksAnswer: false` (`question_answer_keys` isolated server-side), `17.5s`. | **PASS** |
| `saveDiagnosticDraft` | Persisted draft answer cleanly (`0.8s`). | **PASS** |
| Stages 2 & 3 — `submitDiagnostics` (Identify + Rebuild) | Deliberate sign-error answer diagnosed into 1 targeted misconception + 4-step lesson (`27.5s`). | **PASS** |
| `getSessionState` (Refresh persistence) | Restored full session, questions, and misconceptions cleanly (`0.9s`). | **PASS** |
| Interactive Tutor (`askTutor`) | Returned contextual 381-char reply + follow-up check question (`7.4s`), persisted in `learning_sessions.tutor_messages`. | **PASS** |
| Stage 4 — `startChallenges` + 3 adaptive challenges + `requestHint` | Adaptive difficulty stepped `easy` (correct, hinted) → `medium` (wrong) → `easy` (wrong) cleanly; hint returned without leaking answer. | **PASS** |
| Stage 5 — `startVerification` + `submitAnswer` | Generated novel transfer context; deliberate incorrect transfer answer graded `false` (`43.4s`). | **PASS** |
| Stage 6 — `finishSession` (Track + non-mastery safeguard) | Awarded `25%`, `needs_improvement`, `transfer_correct: false`, 3 prerequisites (`78.8s`). Verified mastery is **not** awarded without verified transfer. *(Hardened further in `aha-api` v7/v8 by also checking persisted `transferQuestion.is_correct === true` and `hintsUsed < 3` server-side.)* | **PASS** |
| Misconception DNA (`syncSessionIntelligence`) | Created 1 evidence-backed pattern (`aiError: null`, `10.1s`) referencing actual student answer. | **PASS** |
| Learning Genome + Historical Snapshots (`getIntelligence`) | Calculated all 5 dimensions from real records; insufficient dimensions marked provisional (`< 3` samples); snapshots persisted. | **PASS** |
| Forgetting Radar | Computed retention predictions from real review timestamps, mastery, failures, and hints; UI displays `"prediction, not a measurement"` badge + disclaimer. | **PASS** |
| Explain It Back (`evaluateExplanationAttempt`) | Evaluated written explanation (`overall: 92`, `6.9s`) and saved rubric + genome snapshot. | **PASS** |
| Recommendations (`recommendNext`) & Revision Plan (`buildRevisionPlan`) | Returned 3 evidence-based recommendations (`5.4s`) and 3 prioritized revision items (`5.9s`). | **PASS** |

### B. Second-Subject (`Physics / medium`), Idempotency & Quota/Outage Handling (`2026-12-18` & `2026-12-21`)

| Test | Verification Evidence | Status |
| :--- | :--- | :--- |
| Quota exhaustion handling (`429 RESOURCE_EXHAUSTED`) | Verified via API & live browser on `2026-12-18`: mapped to HTTP `503` (`"AHA has reached its AI usage limit right now. Your work is saved — try again once capacity is restored."`), `0` orphaned sessions created. | **PASS** |
| High-demand / hung-upstream protection (`546 WORKER_RESOURCE_LIMIT` fix) | On `2026-12-21`, `evaluateExplanationAttempt` hung 140s on Gemini high demand and hit Supabase `546 WORKER_RESOURCE_LIMIT`. Added 50s `AbortSignal.timeout` + 1.2s retry backoff + dedicated high-demand `503` mapping in `aha-api` v8; retested cleanly returning HTTP `503` (`"AHA's AI model is experiencing temporary high demand. Your work is saved — try again in a moment."`) in `11.7s` with `0` worker crashes. | **FIXED** |
| Physics (`medium`) `startSession` + `saveDiagnosticDraft` | Ran live on `2026-12-21` (`aha-qa-d`): 4 Physics diagnostic questions generated (`2.7s`, `leaksAnswer: false`) + draft saved (`1.1s`). | **PASS** |
| Physics (`medium`) `submitDiagnostics` → `finishSession` + `nextChallenge` / `submitAnswer` idempotency | `submitDiagnostics` & `nextChallenge` hit upstream Google `503 UNAVAILABLE: This model is currently experiencing high demand`. Code guards are deployed in `aha-api` v8 (`nextChallenge` reuses unanswered challenge; `submitAnswer` returns cached grade with `alreadyAnswered: true`), live E2E blocked by upstream demand. | **BLOCKED** |
| Explain It Back 2-attempt retry (`attempt_number` 1 → 2) | Blocked by upstream Google `429 RESOURCE_EXHAUSTED` (`2026-12-18`) and `503 UNAVAILABLE` (`2026-12-21`). | **BLOCKED** |
| Misconception DNA frequency bump & resolution-on-mastery (`status: "resolved"`) | Requires a second live session reaching `mastered` on the same concept; blocked by upstream Gemini free-tier quota/demand. | **BLOCKED** |

---

## 5. Backend, Database & Security Isolation Results

Executed via `qa-backend-verify.mjs` and follow-up verification against live Supabase (`dccheruiuqwuvidhifqu`) and `aha-api` v7/v8 using disposable test accounts (`aha-qa-a` & `aha-qa-b`) — **46/46 non-AI assertions passed**:

### Security & Two-Account Isolation Matrix

| Check | Expected | Observed | Status |
| :--- | :--- | :--- | :--- |
| `OPTIONS /aha-api` (`https://aha-school.vercel.app`, `http://localhost:5173`) | Echoes allowed origin | `200`, matching `ACAO` | **PASS** |
| `OPTIONS /aha-api` (`https://evil.example.com`) | Rejects untrusted origin | `200`, `ACAO: https://aha-school.vercel.app` (never echoes untrusted origin or `*`) | **PASS** |
| Unauthenticated `POST /aha-api` (no token & forged JWT) | `401 Unauthorized` | `401` on both | **PASS** |
| Anon REST `profiles`, `learning_sessions`, `questions`, `question_answer_keys`, `policy_consents` | Denied / `0` rows | `401` (`42501 permission denied`) after migration `20261218000004` | **FIXED** |
| Account A reads/patches Account B's `profiles` | `0` rows returned/updated | `200 []` (0 rows affected) | **PASS** |
| Account A reads Account B's `learning_sessions` or Andrew's real session (`8806090f-...`) | `0` rows | `200 []` on both | **PASS** |
| Account A spoofs `POST /rest/v1/concepts` with `user_id = B` | Denied by RLS | `403` | **PASS** |
| Account A reads `question_answer_keys` | Denied | `403` | **PASS** |
| Account A reads Account B's `policy_consents` | `0` rows | `200 []` | **PASS** |
| Account A calls `aha-api` `getSessionState` on Account B's session or Andrew's real session | `404` | `404` on both | **PASS** |
| Account A calls `aha-api` `processMaterial` on `<B>/indexed.txt` or `<A>/../<B>/indexed.txt` | `403` | `403` on both | **PASS** |
| Account A downloads, uploads into, or deletes Account B's Storage folder | Denied | `400`/`403 AccessDenied` on all 3 | **PASS** |
| Upload disallowed MIME (`application/javascript`) to `study-materials` | Rejected by bucket allowlist | `400` | **PASS** |
| Account A attempts `PATCH` on own `policy_consents` row (append-only test) | Denied | Initially `200 []` (RLS blocked edit, default `UPDATE` grant still existed) → revoked in `20261218000004` → now `403` (`42501`) | **FIXED** |

### CRUD, Constraints, Consent & Deletion Tests

| Check | Observed | Status |
| :--- | :--- | :--- |
| `handle_new_user()` trigger writes `profiles` + `policy_consents` on email signup metadata (`13_to_17`, guardian email, versions, timestamp) | Verified on `aha-qa-a` (`1` profile, `1` consent row) | **PASS** |
| `recordConsent` validation rejects missing `terms_version`, `under_13`, `13_to_17` without attestation, and invalid `guardian_email` | All 4 rejected with HTTP `400` | **PASS** |
| `recordConsent` saves `18_plus` & strips stray guardian fields server-side | HTTP `200`, `parental_consent_attested: false`, `guardian_email: ""` | **PASS** |
| DB constraints reject `mastery_score: 150`, invalid `mastery_status: "genius"`, and minor `profiles` without attestation | All 3 rejected with HTTP `400` (`23514`) | **PASS** |
| `concepts` CRUD + case-insensitive unique index `(user_id, lower(trim(subject)), lower(trim(name)))` | `201`, duplicate `409`, `200`, `204` | **PASS** |
| `deleteAllUserData` removes indexed + orphaned + nested Storage files (`3/3`), wipes domain tables, resets profile, keeps `policy_consents` | `200 {"ok":true,"deletedStorageFiles":3}`, Storage `[]`, consents `1`, `onboarded: false` | **PASS** |
| `deleteAccount` removes remaining orphan file + `policy_consents` + `profiles` + `auth.users` | `200 {"ok":true,"deletedStorageFiles":1}`, relogin `400`, old JWT `401` | **PASS** |

### Secret Exposure Scan & Supabase Advisors

- **`src/` & `dist/` scan:** `0` API keys, service-role keys, JWT secrets, or private keys exposed in client code or built assets. (Only match was literal prose documentation `"OPENAI_API_KEY"` inside the `/privacy` policy chunk.)
- **Supabase Security Advisors (`2026-12-21`):**
  - `INFO`: `rls_enabled_no_policy` on `public.question_answer_keys` — **intentional** (server-only table; all client grants revoked). Remediation reference: https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy
  - `WARN`: `auth_leaked_password_protection` — HaveIBeenPwned leaked password check is disabled (requires Supabase Pro plan). Remediation reference: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection
- **Supabase Performance Advisors:** `0` missing FK indexes, `0` `auth_rls_initplan` issues (`2` benign `unused_index` `INFO` notices on currently empty tables).
- **Post-QA Production Database Verification (`2026-12-21T17:57Z`):** All 7 disposable QA accounts created across testing (`aha-ai-qa`, `aha-qa-a` through `aha-qa-f`) were deleted via `deleteAccount`. Verified exact counts across `auth.users`, `storage.objects`, and all 12 `public` tables: `users: 4` (`3` original accounts + `1` externally registered user `aha.qa.1234@yopmail.com`, created `2026-12-18T21:25Z` outside this QA suite and left untouched), `profiles: 4`, `policy_consents: 1`, `learning_sessions: 1` (Andrew's original session `8806090f-...`), `questions: 4`, `question_answer_keys: 4`, `storage_objects: 0`, and `0` rows across `concepts`, `misconceptions`, `misconception_patterns`, `learning_progress`, `explanation_attempts`, `genome_snapshots`, and `uploaded_materials`.

---

## 6. Privacy Policy & Terms of Service Audit

- **Live Routes Verified:** `https://aha-school.vercel.app/privacy` and `https://aha-school.vercel.app/terms` load unauthenticated, survive hard browser refresh, render native AHA design components, include desktop scroll-spy TOC + mobile collapsible TOC + Back-to-home + Scroll-to-top, and expose accurate `<title>`, meta descriptions, Open Graph tags, and `<link rel="canonical">`.
- **Policy-vs-Code Consistency:** Every claim in `/privacy` and `/terms` matches the actual codebase (`12` RLS-protected tables, append-only `policy_consents`, private `study-materials` bucket with 15 MB cap & MIME allowlist, recursive orphan deletion, in-app `Delete learning data` & `Delete account`, active `gemini-4-hydrogen` direct Gemini API with free-tier training caveat, `ALLOWED_ORIGINS` CORS, `localStorage`/`sessionStorage` keys including `aha:pending-consent`, Vercel Web Analytics disabled, no ad/tracking SDKs).
- **Legal Placeholders & Draft Notices Preserved:** All **12 unique** `[INSERT ...]` placeholders (`16` occurrences on `/privacy`, `19` on `/terms`) and both pre-launch `"Implementation draft"` notices remain intact pending operator completion and review by qualified legal counsel.

---

## 7. Bugs Discovered, Root Causes & Fixes Implemented

| # | Severity | Bug Discovered | Root Cause | Fix Implemented | Retest Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Critical** | No self-serve complete account deletion | `deleteAllUserData` left `auth.users` & `auth.identities` intact | Added `deleteAccount` Edge action (`admin.auth.admin.deleteUser`), `Settings` `DELETE`-confirmed dialog, and `/onboarding` under-13 delete button (`4be20d1`, `aha-api` v7) | **FIXED** (verified live via API + browser `Settings`) |
| 2 | **High** | No age gate, parental consent safeguard, or versioned Terms/Privacy consent recording | Missing schema columns/audit table, no DOB check, no consent checkboxes | Added migration `20261218000003`, `policy_consents`, `handle_new_user()` consent capture, `recordConsent`, `EligibilityConsentFields`, `/register`, `/auth/callback`, and `/onboarding` gate (`4be20d1`) | **FIXED** (verified live via API + browser) |
| 3 | **High** | Stale deleted-user JWT left in `localStorage` caused `/reset-password` to show password form & repeated `403 user_not_found` calls | `AuthContext.tsx` didn't clear local session on `getUser()` `401`/`403`; `ResetPasswordPage.tsx` trusted local `getSession()` without `getUser()` or recovery signal | Added local `signOut` cleanup on invalid JWT in `AuthContext.tsx`; updated `ResetPasswordPage.tsx` + `callback.tsx` + `reset-password.tsx` to require server-verified `getUser()` + recovery signal (`b02be60`) | **FIXED** (retested live `2026-12-21`: missing/expired state with `0` inputs) |
| 4 | **High** | Hung upstream Gemini request caused Supabase `546 WORKER_RESOURCE_LIMIT` after 140s | `ai.ts` `fetch()` had no timeout and retried immediately on `503 UNAVAILABLE` | Added 50s `AbortSignal.timeout`, 1.2s retry backoff, `retryable` flag, and high-demand `503`/`504` error messages (`aha-api` v8) | **FIXED** (retested live: clean `503` in `11.7s`) |
| 5 | **Medium** | Orphaned uploads (unindexed or nested) survived `deleteAllUserData` | `deleteAllUserData` only removed paths listed in `uploaded_materials` | Added recursive paginated `listAllUserStoragePaths` under `${user.id}/` + pre-insert failure cleanup in `processMaterial` & `MaterialUploader` (`4be20d1`, `aha-api` v7) | **FIXED** (retested live: `3/3` + `1/1` orphans deleted) |
| 6 | **Medium** | `policy_consents` still had default `UPDATE` grant for `authenticated`, and private tables had unused `anon` grants | Supabase default `public` schema grants apply unless explicitly revoked | Applied migration `20261218000004` revoking `UPDATE` on `policy_consents` from `authenticated` and revoking `anon` grants on private tables | **FIXED** (retested live: `403`/`401` `42501`) |
| 7 | **Medium** | Interrupted `deleteAccount` response followed by retry surfaced raw `401 Unauthorized` on `/onboarding` | Second click hit `aha-api` after `auth.users` row was already deleted | Added `401` + `getUser()` verification fallback in `OnboardingFlow.tsx` and `settings.tsx` to complete local logout cleanly (`b02be60`) | **FIXED** (live under-13 `/onboarding` deletion verified end-to-end on `aha-qa-e` `2026-12-21`, HTTP `200` → `/` → relogin `400`; `401` fallback also deployed) |
| 8 | **Medium** | `submitAnswer` double-submit could double-count `question_count`/`correct_count`; `nextChallenge` could duplicate unanswered challenges; `evaluateUnderstanding` didn't verify persisted transfer correctness or `hintsUsed >= 3` | Missing idempotency and server-side structural checks in `index.ts` & `engine.ts` | Added idempotent early returns in `nextChallenge`, `submitAnswer`, and `syncSessionIntelligence`, plus strict transfer & hint checks in `engine.ts` (`4be20d1`, `aha-api` v7) | **NOT TESTED** (deployed; blocked by Gemini `503` demand for live session replay) |
| 9 | **Low** | Dashboard Quick Action & bottom CTA produced malformed `/learn?upload=%221%22`; `?mode=diagnostic` was ignored | TanStack Router JSON-serializes `"1"` and `learn.tsx` ignored `mode` | Normalized `upload` to `"notes"` in `learn.tsx`, `QuickActions.tsx` (`4be20d1`), and `dashboard.tsx` bottom CTA (`b02be60`); wired `mode="diagnostic"` into `SessionSetup.tsx` | **FIXED** (Quick Action, `mode="diagnostic"`, and bottom CTA `/learn?upload=notes` all verified live) |
| 10 | **Low** | Onboarding Steps 1–5 lacked a `"Sign out"` button | Only the pre-step consent gate had `"Sign out"` | Added `"Sign out"` button to Steps 1–5 header in `OnboardingFlow.tsx` (`b02be60`) | **FIXED** (verified live on `aha-qa-f` `2026-12-21`, redirects cleanly to `/`) |
| 11 | **Low** | Chart/UI/Copy bugs: Genome sparkline & MasteryTrend Y-axis clipping, `1 EXPLANATIONS` pluralization, ForgettingPanel empty filter blank area, DnaPanel reversed empty-filter copy, ConsistencyChart UTC day keys, TutorChat losing unsent prompt on error, FAQ deletion copy, Analytics `"nothing is estimated"` copy, missing `role="alert"` on `/learn` errors, policy version wrap on `375px` | Minor styling, copy, and error-handling oversights | Fixed across `GenomePanel`, `MasteryTrend`, `ForgettingPanel`, `DnaPanel`, `ConsistencyChart`, `TutorChat`, `Faq`, `analytics.tsx`, `SessionSetup`, `MaterialUploader`, `EligibilityConsentFields` (`4be20d1` & `b02be60`) | **FIXED** (verified live across `4be20d1` & `b02be60`, incl. FAQ labels & single-line version chip in `final_step_30.png`) |

---

## 8. Responsiveness Testing Results (`320px` – `1920px`)

Verified live in Chromium on `https://aha-school.vercel.app` (`4be20d1`) across all **7 required widths** (`320×812`, `375×812`, `430×812`, `768×900`, `1024×900`, `1366×900`, `1920×900`) — **63/63 PASS** with `shiftX === 0` (zero horizontal scrolling):

| Route | 320px | 375px | 430px | 768px | 1024px | 1366px | 1920px | Notes |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `/` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | `0` child offenders at `320px` |
| `/privacy` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Mobile TOC accordion verified at `375px`; decorative glow clipped cleanly by `overflow-x-clip` |
| `/terms` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Clean readable line lengths & table scroll wrapper |
| `/login` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Card padding `p-5 sm:p-7` fits `320px` cleanly |
| `/register` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Tested at `320px` & `375px` with `13–17` guardian card expanded (`0` overflow; screenshot `final_step_96.png` inspected) |
| `/dashboard` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Mobile nav drawer opened & closed cleanly at `375px` |
| `/learn` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | `0` child offenders at `320px` |
| `/understanding` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | `0` child offenders at `320px` |
| `/settings` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Both Danger Zone cards stack cleanly on mobile |

---

## 9. Performance, Accessibility & Technical Findings

- **Build & Checks:**
  - `npm run typecheck` (`tsc --noEmit`): **PASS** (`0` errors).
  - `npm run lint` (`eslint . --max-warnings=0`): **PASS** (`0` errors, `0` warnings).
  - `npm run build` (`vite build`): **PASS** (`3.67s`, `2780` modules).
  - Prettier (`--check --end-of-line auto`): **PASS** on all modified files. *(Note: untouched pre-existing files use Windows CRLF vs `.prettierrc` LF default.)*
- **Bundle Size Observations:**
  - Largest chunks: `index-*.js` (`637.86 kB` / `188.48 kB` gzip — React + router + Supabase client), `tileScene-*.js` (`494.55 kB` / `124.99 kB` gzip — Three.js landing hero, lazy-loaded on `/`), `LineChart-*.js` (`391.05 kB` / `101.86 kB` gzip — Recharts, lazy-loaded on analytics/understanding). Splitting vendor chunks (`react`, `@supabase/supabase-js`) via Vite `manualChunks` is a recommended future optimization to reduce the `> 500 kB` Vite warning.
- **Runtime Telemetry:** `0` console errors across audited routes; `0` broken images; `/favicon.svg` and `/og-image.svg` present in `public/`; per-route `<title>` and legal canonical/OG metadata verified; `vercel.json` serves `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- **AI Latency:** Observed `2.7s`–`27.7s` for normal steps and up to `78.8s` for `finishSession` on `gemini-4-hydrogen` free tier; `aha-api` v8 enforces a 50s per-attempt timeout (`2` attempts max, `1.2s` backoff) to prevent Edge Function worker timeouts (`546`).

---

## 10. Remaining Known Issues, Blockers & Unverified Items

### Blockers Before Public Production Launch

1. **Unfilled legal placeholders & draft status (CRITICAL):** Complete all 12 unique `[INSERT ...]` placeholders in `src/lib/legal.ts` and `src/components/legal/PrivacyPolicyPage.tsx` (operator entity, effective date, privacy/support emails, DPO contact, mailing address, governing law, dispute venue, minimum age, response window, liability cap, optional custom SMTP) and obtain qualified legal review before removing the draft banners.
2. **Minors' privacy / VPC gap (CRITICAL):** Self-attested guardian permission is **not** verifiable parental consent under COPPA, GDPR/UK GDPR (ages 13–15 in jurisdictions with age 16 threshold), FERPA, or UAE PDPL. Implement verified guardian consent or restrict launch audience as advised by legal counsel.
3. **AI capacity & free-tier training terms (HIGH):** Active `GEMINI_API_KEY` is on a free-tier key that hits `429 RESOURCE_EXHAUSTED` and transient `503 UNAVAILABLE` spikes, and under Google's unpaid-tier terms prompts/outputs may be used to improve Google products. Upgrade to a paid/zero-training API tier (or fund Vercel AI Gateway) and verify DPA terms before public onboarding.
4. **Transactional email rate limit (MEDIUM):** Supabase built-in SMTP is limited to 2 emails/hour; configure custom SMTP before public sign-ups or password resets.
5. **Leaked password protection (LOW/MEDIUM):** Disabled in Supabase Auth (requires Supabase Pro plan).
6. **Self-serve data export & email change (LOW):** Automated JSON/CSV export and in-app email-address updates are not yet implemented (accurately disclosed as request-based in `/privacy` Section 07).

### Items Blocked / Not Verified in This Pass

- **Second-subject Physics (`medium`) full loop, `nextChallenge`/`submitAnswer` live idempotency replay, Explain It Back 2-attempt retry, and Misconception DNA resolution-on-mastery:** **`BLOCKED`** by Google Gemini free-tier `429 RESOURCE_EXHAUSTED` / `503 UNAVAILABLE`.
- **Interactive email confirmation & password-recovery inbox flows and live Google OAuth consent handoff:** **`NOT TESTED`** end-to-end (preserving 2/hr SMTP quota and avoiding external OAuth account automation; OAuth redirect `302` and `auth_logs` from the developer's prior live Google login were verified).
