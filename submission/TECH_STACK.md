# AHA — Technology Stack Audit

This audit lists only technologies with evidence in the repository at commit `b02be60` or in the deployed site at https://aha-school.vercel.app. Evidence comes from `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `vercel.json`, `supabase/config.toml`, `supabase/functions/aha-api/deno.json`, source imports, and live tests run on 19 December 2026.

## Core technologies

| Category | Technology / API / Model | How AHA uses it | Verification |
| --- | --- | --- | --- |
| UI framework | React 19 (`react`, `react-dom`) | Builds the whole single-page application | `package.json` dependencies; all files in `src/components`, `src/routes` |
| Language | TypeScript 5.8 (strict mode) | Frontend app and Edge Function code; `npm run build` runs `tsc --noEmit` | `package.json`, `tsconfig.json` (`"strict": true`) |
| Build tool | Vite 8 with `@vitejs/plugin-react` | Production build to `dist/`; code splitting; route generation | `package.json`, `vite.config.ts` |
| Routing | TanStack Router 1.171 (`@tanstack/router-plugin`) | File-based routes in `src/routes`; generated route tree; auth-gated `/_authed` layout | `vite.config.ts` (`TanStackRouterVite`), `src/routeTree.gen.ts`, `src/routes/_authed.tsx` |
| Server state | TanStack Query 5.90 | Caching, refetching and loading states for API/DB data | `src/lib/query-client.ts`, `useQuery` calls across `src/routes/_authed/*` |
| Styling | Tailwind CSS 3.4 + `tailwindcss-animate` + `postcss` + `autoprefixer` | Utility-first styling, dark/light themes via CSS variables | `tailwind.config.js`, `postcss.config.js`, `src/index.css` |
| UI primitives | Radix UI (`@radix-ui/react-accordion`, `react-alert-dialog`, `react-label`, `react-slot`) + `class-variance-authority`, `clsx`, `tailwind-merge` | Accessible dialogs, accordion FAQ, labels, button variants | `package.json`; imports in `src/components/ui/*`, `src/components/landing/Faq.tsx`, `src/routes/_authed/settings.tsx` |
| Animation | Framer Motion 12 | Hero/section transitions, route phase animations, mobile nav | `package.json`; imports in `ProductPreview.tsx`, `LearnWorkspace.tsx`, `AppShell.tsx`, `OnboardingFlow.tsx` |
| Icons | Lucide React 0.511 | UI icons across the app | `package.json`; imports in components |
| Charts | Recharts 2.15 | Trend/radar/bar charts in analytics and Learning Genome | `package.json`; `src/components/analytics/*`, `src/components/understanding/GenomePanel.tsx` |
| 3D | Three.js 0.171 | Landing-page hero tile canvas (`mountTileScene`) | `package.json`; `src/lib/tileScene.ts`, lazy-loaded by `src/components/landing/RisingTileHero.tsx` |
| Toasts | Sonner 2.0 | Toast notifications (for example after account actions) | `package.json`; `OnboardingFlow.tsx`, settings |
| Fonts | Google Fonts: Inter, JetBrains Mono | Typography | `index.html` preconnect + stylesheet link |

## AI models and APIs

| Category | Technology / API / Model | How AHA uses it | Verification |
| --- | --- | --- | --- |
| AI provider (primary) | Google Gemini API — `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` | Server-side structured JSON generation for 12 learning actions; sends prompts and optional PDF/image/text attachments as inline parts; requests `application/json` with a JSON schema response | `supabase/functions/aha-api/ai.ts` (`callGemini`, `resolveProvider`); `engine.ts` prompts |
| AI model (default) | `gemini-4-hydrogen` | Default Gemini model when `AI_MODEL` is unset or blank | `ai.ts`: `model: normalizedModel \|\| "gemini-4-hydrogen"`; `.env.example` (`AI_MODEL=gemini-4-hydrogen`); deployed Privacy Policy section 04 |
| AI model (production statement) | `gemini-4-hydrogen` | The deployed Privacy Policy states production routes directly to Google Gemini with model `gemini-4-hydrogen` | Live https://aha-school.vercel.app/privacy section 04 (`Active AI provider architecture`) |
| Model selection | Server environment variables `AI_PROVIDER`, `AI_MODEL`, `AI_BASE_URL` | Resolved on each Edge Function request. Precedence when `AI_PROVIDER` is unset: Gemini (if `GEMINI_API_KEY` set), then Vercel AI Gateway, then OpenAI. Selection never happens in the browser | `ai.ts` `resolveProvider()`; `.env.example` |
| AI provider (alternate, configured-only) | Vercel AI Gateway — `https://ai-gateway.vercel.sh/v1/chat/completions`, default model `google/gemini-2.5-flash` | OpenAI-compatible fallback path in the same function, used only when `AI_PROVIDER=gateway` or Gemini is not configured and `AI_GATEWAY_API_KEY` is set | `ai.ts` `callOpenAiCompatible`, `resolveProvider`, `.env.example` |
| AI provider (alternate, configured-only) | OpenAI API — `https://api.openai.com/v1/chat/completions`, default model `gpt-4o-mini` | OpenAI-compatible fallback path, used only when `AI_PROVIDER=openai` or earlier providers are unset and `OPENAI_API_KEY` is set | `ai.ts` `callOpenAiCompatible`, `resolveProvider`, `.env.example` |
| AI runtime location | Server-side only (Supabase Edge Function, Deno) | Client calls `POST {SUPABASE_URL}/functions/v1/aha-api` with the user's Supabase JWT; no AI key appears in `src/` | `src/services/ahaApi.ts`, `supabase/functions/aha-api/index.ts`; grep of `src` for AI providers found none |

What the evidence can and cannot prove about the deployed AI setup:

- **Verified from code and live behavior:** AI requests are processed by the `aha-api` Supabase Edge Function, never in the browser. On 19 December 2026 a live call to the deployed function (`evaluateExplanationAttempt`) returned HTTP `503` with the quota fallback message `"AHA has reached its AI usage limit right now. Your work is saved — try again once capacity is restored."`, which `ai.ts` produces when the provider returns HTTP 402 or a quota/credit error.
- **Verified from deployed text:** the live Privacy Policy names Google Gemini (`gemini-4-hydrogen`) as the active production provider.
- **Cannot be verified externally:** the actual production `AI_PROVIDER` and `AI_MODEL` secrets. If `AI_MODEL` is set in Supabase secrets, it overrides the default. Treat `gemini-4-hydrogen` as the documented default, not an observed API response model name.

### Features that use AI (all through `invokeStructuredJSON`)

1. Diagnostic question generation — `generateDiagnosticQuestions`
2. Diagnosis, misconceptions, and tailored lesson — `analyseAndTeach`
3. Socratic tutor chat reply — `tutorReply`
4. Challenge and transfer question generation — `generateQuestion`
5. Answer grading — `gradeAnswer`
6. Hints (first hint generated on demand) — `generateHint`
7. Mastery verification after the transfer question — `evaluateUnderstanding`
8. Next-concept recommendations — `generateRecommendations`
9. Personalised revision plan — `generateRevisionPlan`
10. Misconception pattern consolidation — `consolidateMisconceptions`
11. Explain It Back rubric evaluation — `evaluateExplanation`
12. Study-material extraction from uploaded files — `extractMaterial`

### Features that do NOT use AI

- Learning Genome scores and history — deterministic functions in `supabase/functions/aha-api/intelligence.ts` (`computeGenome`, `genomeHistory`).
- Forgetting Radar retention prediction — deterministic `computeForgetting` in `intelligence.ts`.
- Authentication, profile, consent, storage, deletion, and RLS enforcement.

## Backend and infrastructure

| Category | Technology / API / Model | How AHA uses it | Verification |
| --- | --- | --- | --- |
| Backend platform | Supabase | Managed backend for database, auth, file storage, and edge functions | `src/lib/supabase.ts`, `supabase/` folder, `VITE_SUPABASE_URL` usage |
| Database | PostgreSQL 17 (Supabase) | 12 public tables: `profiles`, `uploaded_materials`, `concepts`, `learning_sessions`, `questions`, `question_answer_keys`, `misconceptions`, `misconception_patterns`, `learning_progress`, `explanation_attempts`, `genome_snapshots`, `policy_consents` | `supabase/migrations/*.sql`, `supabase/config.toml` (`major_version = 17`), Privacy Policy |
| Data security | Row Level Security on all student tables; `question_answer_keys` revoked from `public`, `anon`, `authenticated`; `policy_consents` UPDATE/anon revoked | Per-user isolation `(select auth.uid()) = user_id`; only the service-role Edge Function reads answer keys | Migrations `20261217000001`, `20261218000004`; live QA verified a user JWT gets HTTP 403 `42501` on `PATCH policy_consents` and anonymous `GET` gets 401 |
| Auth | Supabase Auth (`@supabase/supabase-js` 2.120.1) | Email/password sign-in and sign-up, Google OAuth button (enabled in UI; provider availability controlled in Supabase), email confirmation, password reset, session persistence in `localStorage`, PKCE callback route | `src/lib/AuthContext.tsx`, `src/components/auth/*`, `src/routes/auth/callback.tsx`, live login test |
| File storage | Supabase Storage, private bucket `study-materials` | Per-user uploads under `${user_id}/...`; PDF, TXT, MD, PNG, JPG up to 15 MB (`supabase/config.toml` `file_size_limit = "15MiB"`); storage RLS policies per user; cleanup on deletion | `src/components/learn/MaterialUploader.tsx`, migrations, `processMaterial` action, `purgeUserStorageAndDomainData` |
| Serverless function | Supabase Edge Functions (Deno) — `supabase/functions/aha-api` | Single authenticated API endpoint with 20 actions; validates caller JWT with `auth.getUser()`; uses service-role client for answer keys and account deletion | `supabase/functions/aha-api/index.ts`, `deno.json`, `supabase/config.toml` (`verify_jwt = false`, JWT checked inside) |
| Server libraries | `@supabase/supabase-js` 2.120.1 (npm), `zod` ^3.24.2 (npm) | Supabase clients; request validation for every action | `supabase/functions/aha-api/deno.json`, `index.ts` |
| Server actions (20) | `startSession`, `saveDiagnosticDraft`, `submitDiagnostics`, `askTutor`, `startChallenges`, `nextChallenge`, `submitAnswer`, `requestHint`, `startVerification`, `finishSession`, `getSessionState`, `recommendNext`, `buildRevisionPlan`, `processMaterial`, `getIntelligence`, `syncSessionIntelligence`, `evaluateExplanationAttempt`, `recordConsent`, `deleteAllUserData`, `deleteAccount` | Authenticated API surface for the app | `index.ts` `switch (action)` cases |
| Hosting (frontend) | Vercel | Static hosting of the Vite build, SPA rewrites to `/index.html`, HTTP security headers and asset caching | `vercel.json`; live site returns 200 on all SPA routes with `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` |
| Database hosting | Supabase PostgreSQL, AWS eu-west-1 (Ireland) | Managed database location stated by AHA | Deployed Privacy Policy section 05 |
| CORS | Custom `corsHeaders` with `ALLOWED_ORIGINS` env | Restricts edge responses to allowed origins | `supabase/functions/aha-api/cors.ts` |
| PWA/meta | Static `favicon.svg`, `og-image.svg`, Open Graph and Twitter meta tags | Branding and link previews | `public/`, `index.html` |

## Supporting libraries and tools

| Category | Technology / API / Model | How AHA uses it | Verification |
| --- | --- | --- | --- |
| Linting | ESLint 9 + `typescript-eslint` + `eslint-plugin-react-hooks` + `globals` | `npm run lint` with zero-warning policy | `package.json`, `eslint.config.js` |
| Formatting | Prettier 3.5 | Code formatting scripts | `package.json` |
| Database CLI config | Supabase CLI project config | Local Supabase ports and settings | `supabase/config.toml` |
| Node tooling | Node.js scripts using `@supabase/supabase-js` | `scripts/verify-rls.mjs` (RLS and storage isolation tests), `scripts/import-base44-export.mjs` (idempotent legacy data import) | Files in `scripts/` |
| Legacy migration | Base44 JSON export importer | Historical data import into the current Supabase schema | `scripts/import-base44-export.mjs`; README |
| Accessibility | Radix UI primitives, semantic labels, `aria-*` attributes | Dialog, accordion, and navigation accessibility | Components in `src/components/ui`, `AppShell.tsx` |

## Concise technology list for Devpost

```text
React 19, TypeScript, Vite 8, TanStack Router, TanStack Query, Tailwind CSS, Radix UI, Framer Motion, Lucide React, Recharts, Three.js, Sonner, Supabase (PostgreSQL 17, Row Level Security, Supabase Auth, Supabase Storage, Edge Functions on Deno), Google Gemini API (default model gemini-4-hydrogen; Vercel AI Gateway and OpenAI paths exist as optional server-side fallbacks), Vercel, ESLint, Prettier
```

## Explicit exclusions

These were checked and are **not** used: Next.js, Vue, Angular, Svelte, Electron, Firebase, Base44 runtime (only a one-time import script remains for legacy data), Stripe or other payments, analytics/ad SDKs (the Privacy Policy states no ad networks, tracking pixels, or analytics SDKs are installed, and Vercel Web Analytics is disabled), and any client-side AI SDK. No AI provider key is present in frontend code.
