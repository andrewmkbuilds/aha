-- ============================================================================
-- AHA — Independent PostgreSQL Schema, Indexes, Triggers & Row Level Security
-- Migrated from Base44 entities to native Supabase PostgreSQL (Postgres 17)
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ----------------------------------------------------------------------------
-- Utility trigger functions (private search_path, no unintended public access)
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public;

-- ----------------------------------------------------------------------------
-- 1. profiles (1:1 with auth.users)
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  grade_level text not null default '',
  preferred_subjects text[] not null default '{}',
  explanation_style text not null default 'simple'
    check (explanation_style in ('simple', 'step_by_step', 'real_world', 'visual', 'analogy')),
  learning_goals text not null default '',
  onboarded boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''),
      nullif(split_part(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ' ', 1), ''),
      ''
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. uploaded_materials
-- ----------------------------------------------------------------------------

create table if not exists public.uploaded_materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  file_type text not null default '',
  storage_path text not null,
  title text not null default '',
  subject text not null default '',
  summary text not null default '',
  topics jsonb not null default '[]'::jsonb,
  extracted_content text not null default '',
  extraction_status text not null default 'processing'
    check (extraction_status in ('processing', 'ready', 'failed')),
  error_message text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_uploaded_materials_user_created
  on public.uploaded_materials (user_id, created_at desc);

drop trigger if exists trg_uploaded_materials_updated_at on public.uploaded_materials;
create trigger trg_uploaded_materials_updated_at
  before update on public.uploaded_materials
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. concepts
-- ----------------------------------------------------------------------------

create table if not exists public.concepts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  topic text not null default '',
  name text not null,
  mastery_score numeric(5, 2) not null default 0
    check (mastery_score >= 0 and mastery_score <= 100),
  mastery_status text not null default 'learning'
    check (mastery_status in ('not_started', 'learning', 'needs_improvement', 'almost_mastered', 'mastered')),
  attempts integer not null default 0 check (attempts >= 0),
  last_reviewed timestamptz,
  prerequisites text[] not null default '{}',
  summary text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists uq_concepts_user_subject_name
  on public.concepts (user_id, lower(trim(subject)), lower(trim(name)));

create index if not exists idx_concepts_user_mastery
  on public.concepts (user_id, mastery_score desc);

create index if not exists idx_concepts_user_updated
  on public.concepts (user_id, updated_at desc);

drop trigger if exists trg_concepts_updated_at on public.concepts;
create trigger trg_concepts_updated_at
  before update on public.concepts
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. learning_sessions
-- ----------------------------------------------------------------------------

create table if not exists public.learning_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  topic text not null default '',
  concept text not null,
  question text not null default '',
  difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard')),
  explanation_style text not null default 'simple'
    check (explanation_style in ('simple', 'step_by_step', 'real_world', 'visual', 'analogy')),
  status text not null default 'diagnosing'
    check (status in ('diagnosing', 'identifying', 'rebuilding', 'challenging', 'verifying', 'completed', 'abandoned')),
  grade_level text not null default '',
  material_id uuid references public.uploaded_materials(id) on delete set null,
  started_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  mastery_score numeric(5, 2) not null default 0
    check (mastery_score >= 0 and mastery_score <= 100),
  mastery_status text not null default '',
  question_count integer not null default 0 check (question_count >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  hint_count integer not null default 0 check (hint_count >= 0),
  diagnosis jsonb,
  lesson jsonb,
  verification jsonb,
  tutor_messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_learning_sessions_user_created
  on public.learning_sessions (user_id, created_at desc);

create index if not exists idx_learning_sessions_user_concept
  on public.learning_sessions (user_id, subject, concept, created_at desc);

drop trigger if exists trg_learning_sessions_updated_at on public.learning_sessions;
create trigger trg_learning_sessions_updated_at
  before update on public.learning_sessions
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. questions + 6. question_answer_keys (server-only answer key isolation)
-- ----------------------------------------------------------------------------

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.learning_sessions(id) on delete cascade,
  phase text not null default 'diagnostic'
    check (phase in ('diagnostic', 'challenge', 'transfer')),
  prompt text not null,
  type text not null default 'short_answer'
    check (type in ('multiple_choice', 'short_answer', 'numeric')),
  options jsonb not null default '[]'::jsonb,
  student_response text not null default '',
  is_correct boolean,
  feedback text not null default '',
  hint text not null default '',
  hints_used integer not null default 0 check (hints_used >= 0),
  difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard')),
  concept text not null default '',
  tests text not null default '',
  explanation text not null default '',
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_questions_session_order
  on public.questions (session_id, order_index);

create index if not exists idx_questions_user_created
  on public.questions (user_id, created_at desc);

create index if not exists idx_questions_user_incorrect
  on public.questions (user_id, created_at desc)
  where is_correct = false;

-- Server-only table: keeps unanswered solutions strictly inaccessible from browser clients
create table if not exists public.question_answer_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_answer text not null,
  created_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 7. misconceptions
-- ----------------------------------------------------------------------------

create table if not exists public.misconceptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.learning_sessions(id) on delete cascade,
  subject text not null default '',
  concept text not null,
  description text not null,
  evidence text not null default '',
  resolved boolean not null default false,
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_misconceptions_user_created
  on public.misconceptions (user_id, created_at desc);

create index if not exists idx_misconceptions_session
  on public.misconceptions (session_id);

create index if not exists idx_misconceptions_user_open
  on public.misconceptions (user_id)
  where resolved = false;

-- ----------------------------------------------------------------------------
-- 8. misconception_patterns (Misconception DNA)
-- ----------------------------------------------------------------------------

create table if not exists public.misconception_patterns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  key text not null default '',
  description text not null default '',
  reasoning_error text not null default '',
  correct_reasoning text not null default '',
  subject text not null default '',
  concept text not null,
  related_concepts text[] not null default '{}',
  prerequisite_gaps text[] not null default '{}',
  frequency integer not null default 1 check (frequency >= 1),
  first_identified timestamptz not null default timezone('utc', now()),
  last_observed timestamptz not null default timezone('utc', now()),
  resolved_at timestamptz,
  origin text not null default 'diagnosis'
    check (origin in ('diagnosis', 'ai')),
  status text not null default 'active'
    check (status in ('active', 'recurring', 'resolved')),
  evidence jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_misconception_patterns_user_freq
  on public.misconception_patterns (user_id, frequency desc);

create index if not exists idx_misconception_patterns_user_key
  on public.misconception_patterns (user_id, key);

drop trigger if exists trg_misconception_patterns_updated_at on public.misconception_patterns;
create trigger trg_misconception_patterns_updated_at
  before update on public.misconception_patterns
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. learning_progress
-- ----------------------------------------------------------------------------

create table if not exists public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  concept text not null,
  previous_mastery numeric(5, 2) not null default 0,
  current_mastery numeric(5, 2) not null default 0,
  session_id uuid references public.learning_sessions(id) on delete set null,
  mastery_status text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_learning_progress_user_created
  on public.learning_progress (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 10. explanation_attempts (Explain It Back)
-- ----------------------------------------------------------------------------

create table if not exists public.explanation_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null default '',
  concept text not null,
  prompt text not null default '',
  response text not null,
  accuracy numeric(5, 2) not null default 0 check (accuracy >= 0 and accuracy <= 100),
  reasoning numeric(5, 2) not null default 0 check (reasoning >= 0 and reasoning <= 100),
  application numeric(5, 2) not null default 0 check (application >= 0 and application <= 100),
  clarity numeric(5, 2) not null default 0 check (clarity >= 0 and clarity <= 100),
  overall numeric(5, 2) not null default 0 check (overall >= 0 and overall <= 100),
  strengths text[] not null default '{}',
  gaps text[] not null default '{}',
  missing_reasoning text[] not null default '{}',
  incorrect_assumptions text[] not null default '{}',
  feedback text not null default '',
  attempt_number integer not null default 1 check (attempt_number >= 1),
  session_id uuid references public.learning_sessions(id) on delete set null,
  evaluated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_explanation_attempts_user_concept
  on public.explanation_attempts (user_id, concept, created_at desc);

create index if not exists idx_explanation_attempts_user_created
  on public.explanation_attempts (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 11. genome_snapshots (Learning Genome History)
-- ----------------------------------------------------------------------------

create table if not exists public.genome_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  captured_at timestamptz not null default timezone('utc', now()),
  trigger text not null default 'session'
    check (trigger in ('session', 'explanation')),
  conceptual numeric(5, 2),
  application numeric(5, 2),
  retention numeric(5, 2),
  reasoning numeric(5, 2),
  consistency numeric(5, 2),
  samples jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_genome_snapshots_user_captured
  on public.genome_snapshots (user_id, captured_at desc);

-- ============================================================================
-- Permissions & Strict Row Level Security (RLS)
-- ============================================================================

grant usage on schema public to authenticated;

-- Explicit least-privilege table grants
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.uploaded_materials to authenticated;
grant select, insert, update, delete on public.concepts to authenticated;
grant select, insert, update, delete on public.learning_sessions to authenticated;
grant select, insert, update, delete on public.questions to authenticated;
grant select, insert, update, delete on public.misconceptions to authenticated;
grant select, insert, update, delete on public.misconception_patterns to authenticated;
grant select, insert, update, delete on public.learning_progress to authenticated;
grant select, insert, update, delete on public.explanation_attempts to authenticated;
grant select, insert, update, delete on public.genome_snapshots to authenticated;

-- Answer keys are strictly server-only (Edge Functions using service_role)
revoke all on public.question_answer_keys from public, anon, authenticated;

-- Enable RLS on EVERY table in public
alter table public.profiles enable row level security;
alter table public.uploaded_materials enable row level security;
alter table public.concepts enable row level security;
alter table public.learning_sessions enable row level security;
alter table public.questions enable row level security;
alter table public.question_answer_keys enable row level security;
alter table public.misconceptions enable row level security;
alter table public.misconception_patterns enable row level security;
alter table public.learning_progress enable row level security;
alter table public.explanation_attempts enable row level security;
alter table public.genome_snapshots enable row level security;

-- profiles policies (keyed by id = auth.uid())
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "profiles_delete_own" on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

-- Helper DO block to create strict per-user CRUD policies on all user_id tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'uploaded_materials',
    'concepts',
    'learning_sessions',
    'questions',
    'misconceptions',
    'misconception_patterns',
    'learning_progress',
    'explanation_attempts',
    'genome_snapshots'
  ]
  loop
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id);',
      tbl || '_select_own', tbl
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id);',
      tbl || '_insert_own', tbl
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);',
      tbl || '_update_own', tbl
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id);',
      tbl || '_delete_own', tbl
    );
  end loop;
end
$$;

-- ============================================================================
-- Private Storage Bucket: study-materials
-- Each user can access ONLY files stored under "<user_id>/*"
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'study-materials',
  'study-materials',
  false,
  15728640,
  array['application/pdf', 'text/plain', 'text/markdown', 'image/png', 'image/jpeg']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 15728640,
  allowed_mime_types = array['application/pdf', 'text/plain', 'text/markdown', 'image/png', 'image/jpeg'];

create policy "study_materials_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "study_materials_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "study_materials_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "study_materials_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
