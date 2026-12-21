# AHA! 2.0

**Don't just learn it. Understand it.**

AHA! 2.0 is an Adaptive Intelligence & Personal Learning System built for ForgeHacks December 2026. Moving far beyond passive review or generic AI chat, AHA diagnoses how a student actually thinks, visualizes multi-subject knowledge networks with hidden gap discovery, builds a non-clinical Cognitive Twin, adapts live tutoring across 8 pedagogical modes with real-time understanding detection, analyzes multimodal diagrams & handwritten notes, runs timed rubric-graded Exam Simulations, and gives educators anonymized classroom intelligence.

> **For Judges:** Visit **`/demo`** (or click **Try Judge Demo** on the home page) to explore every AHA 2.0 capability immediately in an isolated sandbox (`Maya Lin, Grade 11`) with zero sign-up or API keys required.

---

## Product Capabilities (AHA 1.0 + 2.0 + Visual Learning Revolution)

- **AHA Visual Lab & Drag-Drop-Build Studio** (`/visual-lab`): Visual-first interactive laboratories across **Physics** (Newton's Laws, Friction & Planetary Gravity, Series/Parallel Circuits, Animated DC Motor, Waves & Snell's Law Optics), **Chemistry** (Atom Builder & Periodic Table, Chemical Bonding `H₂O`/`NaCl`/`CO₂`/`CH₄`, Particle Kinetics & Equation Balancer), **Biology** (Photosynthesis Plant, Animated 4-Chamber Human Heart, DNA Replication Fork), **Mathematics** (Quadratic Parabola Lab, Unit Circle & Live Sine Wave, Monte Carlo Probability & Fractions), **Geography & Space** (Three.js 3D / 2D Solar System, Water Cycle & Tectonic Plates), and **Computer Science** (Sorting Algorithm Visualizer, Logic Gates & 8-Bit Binary), plus a 6-subject **Drag, Drop & Build** workbench.
- **Interactive Concept Explorer & 6-Stage Visual Path** (`/explore`): Guides learners through `Discover → Explore → Experiment → Understand → Apply → Master` (`Show First · Explain Second · Test Third`) using validated structured visual specs (never executing raw AI HTML/JS).
- **AI Visual Whiteboard** (`/whiteboard`): Dual-layer board combining clickable AI step-by-step proofs/flowcharts/diagrams with a freehand HTML5 sketch canvas and visual AI sketch review (`VisualFeedbackCard` with side-by-side step comparisons).
- **Visual-First Upgrades Across AHA**: Live AI Tutor inline visual explanations (`/tutor`), Interactive Visual Exam mode with inclined-plane manipulation, diagram labelling & curve construction (`/exam`), Visual Memory Landscape & interactive flashcards (`/understanding`), Knowledge Map "Explore visually" launch (`/knowledge-map`), and Visual-First Companion during Rebuild (`/learn`).
- **Six-Stage Learning Loop** (`/learn`): Diagnose → Identify Misconceptions → Rebuild Understanding → Adaptive Challenge → Unseen Transfer Verification → Track Mastery (mastery is strictly locked behind verified transfer).
- **AHA Neural Map + AI Knowledge Gap Discovery** (`/knowledge-map`): Interactive zoomable/pannable multi-subject Knowledge Universe with 7 distinct node states (Mastered, Partially understood, Currently learning, Weak, Misconception detected, At risk of forgetting, Unexplored / Gap), animated prerequisite & cross-subject bridges, historical session inspection, and evidence-backed AI discovery of unseen knowledge gaps.
- **AHA Cognitive Twin** (`/cognitive-twin`): Evidence-based thinking profile separating deterministic observed metrics (response pacing, fast-miss rushing signals, diagnostic→transfer gap, hint reliance, difficulty progression, explanation trend) from AI working hypotheses — strictly non-clinical (never claims intelligence or psychological diagnoses).
- **AHA Live AI Tutor + Voice Learning** (`/tutor` & in-lesson tutor): 8 pedagogical modes (`Explain Like I'm 10`, `Step-by-Step Teacher`, `Real-World Examples`, `Visual Thinker`, `Socratic Questioning`, `Exam Preparation`, `Challenge Me`, `Teach Me From Zero`), real-time **Live Understanding Detection** (`understands`, `partial`, `guessing`, `memorised`, `misconception`, `needs_reexplanation`), source grounding, and browser Web Speech API voice input/output with seamless text fallback.
- **AHA Multimodal Learning Lab** (`/lab`): Upload PDFs, diagrams, screenshots, handwritten notes, or text; runs **Diagram Understanding** (labeled components, relationships, suspected label errors, component questions), **Handwritten Notes Audit** (concepts, definitions, equations, errors, missing steps), **Material-to-Learning Conversion** (flashcards, concept maps, practice prompts, mock exam seed), and **Source-Grounded Q&A** citing real document sections.
- **AHA Exam Simulator + Exam Intelligence Report** (`/exam`): Custom timed exams across MCQs, short-answer, long-answer, numerical, structured, and application questions with server-locked marking rubrics (`exam_answer_keys`), partial-credit AI grading, topic/difficulty charts, time-management analysis, and evidence-based readiness notes (clearly distinguished from official predicted grades).
- **AHA Understanding Engine & Forgetting Radar 2.0** (`/understanding`): Learning Genome, Misconception DNA, plus Forgetting Radar 2.0 featuring a 14-day projected retention timeline, Daily Memory Missions, smart review scheduling, and prerequisite Knowledge Recovery.
- **AHA Explain It Back 2.0** (`/explain`): Written, voice-recorded, step-by-step, and diagram-based explanations scored across 5 rubric dimensions (conceptual accuracy, logical reasoning, application, completeness, clarity) plus quoted unsupported assumptions and an Explanation Quality Timeline.
- **AHA Knowledge Arena** (`/arena`): Weakness-targeted Daily Challenges, multi-stage Boss Battles connecting concepts, Subject Missions, verified-outcome streaks, and outcome-based Achievements.
- **AHA AI Study Planner & What-If Simulator** (`/planner`, `/what-if`): Dynamic 7-day schedules that adapt to exam dates, missed tasks, and forgetting risk with manual editing, paired with a What-If Learning Simulator displaying explicit assumptions, baseline-vs-projected ranges, and uncertainty disclosures.
- **AHA AI Teacher Hub** (`/teacher`): Classroom creation with shareable join codes, topic assignments, and an anonymized classroom intelligence dashboard (mastery distribution, misunderstood concepts, common misconception hotspots, class trend) enforcing strict database-level student privacy.
- **AHA Insight Engine** (`/dashboard` & `/understanding`): Unified cross-platform intelligence layer connecting signals across sessions, exams, explanations, misconceptions, forgetting radar, and live tutor threads with traceable evidence and direct action links.
- **ForgeHacks Judge Demo Sandbox** (`/demo`): Isolated client-side interactive sandbox transparently distinguishing pre-generated sample data from live AI execution, with zero access to real student accounts.

---

## Technology Stack

| Layer | Implementation |
| --- | --- |
| **Frontend** | React 19, TypeScript (strict mode), Vite 8, TanStack Router, TanStack Query |
| **Styling & Motion** | Tailwind CSS, Radix UI primitives, Framer Motion, Lucide React, Recharts, Three.js (hero scene), Sonner |
| **Backend & Database** | Supabase (PostgreSQL 17, Row Level Security, Supabase Auth, Private Supabase Storage) |
| **Serverless API & AI** | Three modular Supabase Edge Functions (`aha-api`, `aha-intel`, `aha-studio`) running on Deno, supporting Google Gemini (`GEMINI_API_KEY`), OpenAI (`OPENAI_API_KEY`), or Vercel AI Gateway (`AI_GATEWAY_API_KEY`) strictly server-side |
| **Hosting** | Vercel (static SPA with SPA rewrite and security headers in `vercel.json`) |
| **Code Quality** | TypeScript (`tsc --noEmit`), ESLint 9 (`typescript-eslint`), Prettier |

---

## Architecture Overview

```text
├── public/                     # Owned static assets (favicon.svg, og-image.svg)
├── scripts/
│   ├── import-base44-export.mjs # Idempotent JSON -> Supabase importer (--dry-run supported)
│   └── verify-rls.mjs           # Automated two-user RLS & Storage isolation test suite
├── supabase/
│   ├── config.toml              # Local Supabase CLI project config
│   ├── migrations/              # Versioned PostgreSQL schema, triggers, RLS, Storage policies
│   └── functions/aha-api/       # Authenticated Deno Edge Function (all 18 server actions + 12 AI prompts)
├── src/
│   ├── components/
│   │   ├── analytics/           # Recharts dashboards & session tables
│   │   ├── app/                 # AppShell, BrandMark, PageHeader, EmptyState, loaders
│   │   ├── auth/                # Supabase Auth pages, OAuth/email flows, route guards
│   │   ├── dashboard/           # OverviewStats, ContinueLearning, QuickActions, Recommendations
│   │   ├── explain/             # Explain It Back composer, rubric scorecards, attempt list
│   │   ├── landing/             # Marketing site, Three.js hero, interactive cycle preview, FAQ
│   │   ├── learn/               # 6-stage learning workspace, AI tutor chat, material uploader
│   │   ├── map/                 # SVG prerequisite dependency graph & concept inspector
│   │   ├── onboarding/          # 3-step student profile & preference wizard
│   │   ├── ui/                  # Shared accessible Radix/Tailwind primitives
│   │   └── understanding/       # Learning Genome, Misconception DNA, Forgetting Radar
│   ├── lib/                     # Supabase client, AuthContext, theme, design tokens, formatting
│   ├── routes/                  # File-based TanStack Router routes (public + /_authed/*)
│   ├── services/                # Centralised Supabase DB client (ahaDb) & Edge API client (ahaApi)
│   └── types/                   # Strict TypeScript database & API contracts
├── .env.example                 # Frontend & backend environment variable reference
└── vercel.json                  # SPA routing & security headers for Vercel deployment
```

### Security & Data Isolation Model

1. **Row Level Security (RLS) on every public table**: All 10 student data tables (`profiles`, `uploaded_materials`, `concepts`, `learning_sessions`, `questions`, `misconceptions`, `misconception_patterns`, `learning_progress`, `explanation_attempts`, `genome_snapshots`) enforce `TO authenticated` policies scoped strictly to `(select auth.uid()) = user_id` (or `id` on `profiles`).
2. **Server-only answer keys**: `question_answer_keys` stores correct answers and model explanations with `REVOKE ALL` from `PUBLIC`, `anon`, and `authenticated`. Only the `aha-api` Edge Function (`service_role`) can read them during grading, preventing students from inspecting unanswered solutions in browser DevTools.
3. **Private file storage**: Study materials are stored in the private `study-materials` bucket under `${user_id}/...` with Storage RLS policies enforcing per-user read, upload, update, and delete isolation.
4. **Zero exposed AI keys**: No LLM API keys are referenced or bundled in `src/`. Every AI request is authenticated with the user's Supabase JWT and executed inside `supabase/functions/aha-api`.

---

## Local Development

### Prerequisites

- Node.js 20+ and npm 10+
- A Supabase project (cloud or local via Supabase CLI)
- An AI provider API key (`GEMINI_API_KEY` recommended, or `OPENAI_API_KEY`, or `AI_GATEWAY_API_KEY`) configured as a Supabase Edge Function secret

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:

```bash
cp .env.example .env.local
```

Required frontend variables (`.env.local`):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_APP_URL=http://localhost:5173
```

### 3. Apply Database Schema & Deploy Edge Function

Apply the migration in `supabase/migrations/20261217000001_aha_initial_schema.sql` to your Supabase project, set your Edge Function secrets, and deploy `aha-api`:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase secrets set GEMINI_API_KEY=your-key-here AI_PROVIDER=gemini ALLOWED_ORIGINS=http://localhost:5173
supabase functions deploy aha-api --no-verify-jwt
```

> Note: `aha-api` validates every caller's Supabase JWT explicitly inside `supabase/functions/aha-api/index.ts` via `auth.getUser()` so browser CORS preflight (`OPTIONS`) succeeds reliably while unauthorized requests return `401`.

### 4. Run the Development Server

```bash
npm run dev
```

AHA will be available at `http://localhost:5173`.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server with automatic TanStack route tree generation |
| `npm run build` | Run strict TypeScript typecheck (`tsc --noEmit`) followed by production Vite build |
| `npm run preview` | Preview the production `dist/` bundle locally |
| `npm run typecheck` | Run strict TypeScript checks without emitting files |
| `npm run lint` | Run ESLint across `src/` and `scripts/` |
| `npm run format` | Format codebase with Prettier |
| `npm run format:check` | Verify Prettier formatting |

---

## Verifying Row Level Security & Data Migration

- **RLS isolation check** (creates two disposable test users, verifies cross-user read/write/delete lockout, `question_answer_keys` lockout, and Storage isolation, then cleans up):

  ```bash
  SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/verify-rls.mjs
  ```

- **Importing legacy Base44 JSON exports** (dry-run first, then live import; expects JSON files in `./migration-data/` or `MIGRATION_DATA_DIR`):

  ```bash
  MIGRATION_DATA_DIR=./migration-data TARGET_USER_ID=YOUR_AUTH_USER_UUID SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/import-base44-export.mjs --dry-run
  MIGRATION_DATA_DIR=./migration-data TARGET_USER_ID=YOUR_AUTH_USER_UUID SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/import-base44-export.mjs
  ```

---

## Production Deployment (Vercel + Supabase)

1. **Supabase**:
   - Ensure `supabase/migrations/20261217000001_aha_initial_schema.sql` is applied.
   - Set `ALLOWED_ORIGINS` on `aha-api` to include your production URL (e.g. `https://your-app.vercel.app`).
   - In **Supabase Dashboard → Authentication → URL Configuration**, add your production domain to **Site URL** and **Redirect URLs** (`https://your-app.vercel.app/**`).
2. **Vercel**:
   - Connect the GitHub repository to Vercel (framework preset: **Vite**, build command: `npm run build`, output directory: `dist`).
   - Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_APP_URL` in Vercel Project Environment Variables.
   - `vercel.json` automatically handles SPA route rewrites and HTTP security headers.

---

## License

Copyright © Andrew Mathews. All rights reserved.
