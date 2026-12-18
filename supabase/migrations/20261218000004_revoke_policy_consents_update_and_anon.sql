-- ============================================================================
-- AHA — Defense-in-depth privilege revocation
-- Supabase default privileges on `public` grant ALL to `authenticated` and
-- `anon` for newly created tables. Explicitly revoke UPDATE on `policy_consents`
-- from `authenticated` (so it is truly append-only at the GRANT layer as well
-- as RLS) and revoke unused `anon` grants on private student tables.
-- ============================================================================

revoke update, truncate, references, trigger on public.policy_consents from authenticated;

revoke all on public.profiles from anon;
revoke all on public.uploaded_materials from anon;
revoke all on public.concepts from anon;
revoke all on public.learning_sessions from anon;
revoke all on public.questions from anon;
revoke all on public.misconceptions from anon;
revoke all on public.misconception_patterns from anon;
revoke all on public.learning_progress from anon;
revoke all on public.explanation_attempts from anon;
revoke all on public.genome_snapshots from anon;
