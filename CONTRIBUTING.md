# Contributing to AHA

Thank you for contributing to **AHA**. Follow these guidelines to keep the codebase clean, type-safe, and secure.

## Engineering Standards

- **TypeScript strict mode**: Every new file under `src/` must be `.ts` or `.tsx` and pass `npm run typecheck` with zero errors.
- **No secrets in frontend code**: Only public variables prefixed with `VITE_` belong in `src/`. AI API keys and Supabase `service_role` credentials must live strictly in Supabase Edge Function secrets or local developer environment variables excluded by `.gitignore`.
- **Server-side AI & grading**: All LLM prompts, answer key lookups, and mastery calculations must run inside `supabase/functions/aha-api/`. Never expose `question_answer_keys` to browser clients.
- **Database changes via migrations**: Add new SQL schema changes as timestamped files in `supabase/migrations/`. Every table in `public` must enable Row Level Security (`ENABLE ROW LEVEL SECURITY`) with explicit `TO authenticated` policies using `(select auth.uid())`.

## Workflow

1. Create a feature or fix branch from `main`:
   ```bash
   git checkout -b feat/short-description
   ```
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Before opening a pull request, run all checks:
   ```bash
   npm run typecheck
   npm run lint
   npm run format:check
   npm run build
   ```
4. If your change touches RLS policies, tables, or Storage rules, run `scripts/verify-rls.mjs` against a staging/dev Supabase project and include the output in your PR description.

## Directory Conventions

- `src/components/ui/`: Generic accessible UI primitives (Radix + Tailwind).
- `src/components/<domain>/`: Feature components scoped to a domain (`learn`, `map`, `understanding`, `analytics`, `explain`, `dashboard`, `auth`, `landing`).
- `src/services/`: Data access layer (`ahaDb.ts` for RLS-protected Supabase reads/writes, `ahaApi.ts` for authenticated Edge Function calls).
- `src/types/`: Shared TypeScript interfaces mirroring the PostgreSQL schema and Edge API responses.
