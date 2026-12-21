-- ============================================================================
-- AHA! 2.0 — Adaptive Learning Intelligence Schema, Indexes & Strict RLS
-- Fully additive & backward-compatible with all existing tables and user data.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Backward-compatible column upgrades on existing tables
-- ----------------------------------------------------------------------------

alter table public.uploaded_materials
  add column if not exists lab_analysis jsonb not null default '{}'::jsonb,
  add column if not exists generated_kits jsonb not null default '{}'::jsonb;

alter table public.explanation_attempts
  add column if not exists mode text not null default 'written',
  add column if not exists completeness numeric(5, 2) not null default 0,
  add column if not exists correct_reasoning text[] not null default '{}',
  add column if not exists suggestions text[] not null default '{}';

alter table public.explanation_attempts
  drop constraint if exists explanation_attempts_mode_check;
alter table public.explanation_attempts
  add constraint explanation_attempts_mode_check
  check (mode in ('written', 'voice', 'step_by_step', 'diagram'));

alter table public.explanation_attempts
  drop constraint if exists explanation_attempts_completeness_check;
alter table public.explanation_attempts
  add constraint explanation_attempts_completeness_check
  check (completeness >= 0 and completeness <= 100);

-- ----------------------------------------------------------------------------
-- 2. knowledge_gaps (AI Knowledge Gap Discovery for Neural Map)
-- ----------------------------------------------------------------------------

create table if not exists public.knowledge_gaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  concept text not null,
  severity text not null default 'medium'
    check (severity in ('high', 'medium', 'low')),
  confidence text not null default 'moderate'
    check (confidence in ('high', 'moderate', 'exploratory')),
  why_identified text not null,
  evidence jsonb not null default '[]'::jsonb,
  weak_prerequisites text[] not null default '{}',
  blocked_concepts text[] not null default '{}',
  recommended_action text not null default '',
  status text not null default 'open'
    check (status in ('open', 'addressed', 'dismissed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_knowledge_gaps_user_status
  on public.knowledge_gaps (user_id, status, created_at desc);

drop trigger if exists trg_knowledge_gaps_updated_at on public.knowledge_gaps;
create trigger trg_knowledge_gaps_updated_at
  before update on public.knowledge_gaps
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. cognitive_profiles (AHA Cognitive Twin)
-- ----------------------------------------------------------------------------

create table if not exists public.cognitive_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  observed_metrics jsonb not null default '{}'::jsonb,
  ai_synthesis jsonb not null default '{}'::jsonb,
  evidence_counts jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_cognitive_profiles_user_generated
  on public.cognitive_profiles (user_id, generated_at desc);

-- ----------------------------------------------------------------------------
-- 4. tutor_threads (AHA Live AI Tutor with 8 modes + live understanding state)
-- ----------------------------------------------------------------------------

create table if not exists public.tutor_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null default 'General',
  concept text not null,
  mode text not null default 'socratic'
    check (mode in (
      'eli10',
      'step_by_step',
      'real_world',
      'visual',
      'socratic',
      'exam_prep',
      'challenge_me',
      'from_zero'
    )),
  material_id uuid references public.uploaded_materials(id) on delete set null,
  latest_understanding text not null default 'unassessed'
    check (latest_understanding in (
      'unassessed',
      'understands',
      'partial',
      'guessing',
      'memorised',
      'misconception',
      'needs_reexplanation'
    )),
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_tutor_threads_user_updated
  on public.tutor_threads (user_id, updated_at desc);

create index if not exists idx_tutor_threads_material
  on public.tutor_threads (material_id)
  where material_id is not null;

drop trigger if exists trg_tutor_threads_updated_at on public.tutor_threads;
create trigger trg_tutor_threads_updated_at
  before update on public.tutor_threads
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. exam_attempts + server-only exam_answer_keys (AHA Exam Simulator)
-- ----------------------------------------------------------------------------

create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text not null,
  topics text[] not null default '{}',
  difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard')),
  duration_minutes integer not null default 20 check (duration_minutes >= 5 and duration_minutes <= 180),
  question_types text[] not null default '{}',
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed')),
  questions jsonb not null default '[]'::jsonb,
  answers jsonb not null default '{}'::jsonb,
  report jsonb,
  overall_score numeric(5, 2) check (overall_score is null or (overall_score >= 0 and overall_score <= 100)),
  total_marks integer not null default 0 check (total_marks >= 0),
  earned_marks numeric(6, 2) not null default 0 check (earned_marks >= 0),
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  started_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_exam_attempts_user_created
  on public.exam_attempts (user_id, created_at desc);

drop trigger if exists trg_exam_attempts_updated_at on public.exam_attempts;
create trigger trg_exam_attempts_updated_at
  before update on public.exam_attempts
  for each row execute function public.set_updated_at();

-- Server-only exam marking rubrics & model answers
create table if not exists public.exam_answer_keys (
  exam_id uuid primary key references public.exam_attempts(id) on delete cascade,
  rubrics jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 6. arena_progress + arena_runs (AHA Knowledge Arena)
-- ----------------------------------------------------------------------------

create table if not exists public.arena_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  verified_streak integer not null default 0 check (verified_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_verified_date date,
  difficulty_tier text not null default 'beginner'
    check (difficulty_tier in ('beginner', 'intermediate', 'advanced', 'mastery')),
  bosses_defeated integer not null default 0 check (bosses_defeated >= 0),
  daily_completed integer not null default 0 check (daily_completed >= 0),
  weekly_completed integer not null default 0 check (weekly_completed >= 0),
  achievements jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_arena_progress_updated_at on public.arena_progress;
create trigger trg_arena_progress_updated_at
  before update on public.arena_progress
  for each row execute function public.set_updated_at();

create table if not exists public.arena_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  run_type text not null
    check (run_type in ('daily_challenge', 'boss_battle', 'subject_mission', 'weekly_challenge')),
  title text not null,
  subject text not null default 'General',
  concepts text[] not null default '{}',
  difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard')),
  stages jsonb not null default '[]'::jsonb,
  current_stage integer not null default 0 check (current_stage >= 0),
  status text not null default 'active'
    check (status in ('active', 'won', 'failed')),
  score numeric(5, 2) not null default 0 check (score >= 0 and score <= 100),
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_arena_runs_user_created
  on public.arena_runs (user_id, created_at desc);

drop trigger if exists trg_arena_runs_updated_at on public.arena_runs;
create trigger trg_arena_runs_updated_at
  before update on public.arena_runs
  for each row execute function public.set_updated_at();

-- Server-only arena answer keys
create table if not exists public.arena_answer_keys (
  run_id uuid primary key references public.arena_runs(id) on delete cascade,
  answers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 7. what_if_scenarios (AHA What-If Learning Simulator)
-- ----------------------------------------------------------------------------

create table if not exists public.what_if_scenarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scenario_prompt text not null,
  scenario_summary text not null default '',
  assumptions jsonb not null default '[]'::jsonb,
  outcomes jsonb not null default '[]'::jsonb,
  recommended_actions jsonb not null default '[]'::jsonb,
  confidence_level text not null default 'moderate'
    check (confidence_level in ('low', 'moderate', 'high')),
  uncertainty_note text not null default '',
  baseline_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_what_if_scenarios_user_created
  on public.what_if_scenarios (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 8. study_plans + study_plan_items (AHA AI Study Planner)
-- ----------------------------------------------------------------------------

create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  exam_date date,
  subjects text[] not null default '{}',
  topics text[] not null default '{}',
  daily_minutes integer not null default 45 check (daily_minutes >= 10 and daily_minutes <= 480),
  goals text not null default '',
  strategy_summary text not null default '',
  adaptation_log jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_plans_user_active
  on public.study_plans (user_id, active, created_at desc);

drop trigger if exists trg_study_plans_updated_at on public.study_plans;
create trigger trg_study_plans_updated_at
  before update on public.study_plans
  for each row execute function public.set_updated_at();

create table if not exists public.study_plan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.study_plans(id) on delete cascade,
  scheduled_date date not null,
  subject text not null,
  topic text not null default '',
  concept text not null,
  activity_type text not null default 'learn'
    check (activity_type in ('learn', 'revise', 'explain', 'exam', 'arena', 'tutor')),
  duration_minutes integer not null default 20 check (duration_minutes >= 5 and duration_minutes <= 240),
  priority integer not null default 2 check (priority >= 1 and priority <= 5),
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'missed')),
  rationale text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_plan_items_plan_date
  on public.study_plan_items (plan_id, scheduled_date, sort_order);

create index if not exists idx_study_plan_items_user_date
  on public.study_plan_items (user_id, scheduled_date);

drop trigger if exists trg_study_plan_items_updated_at on public.study_plan_items;
create trigger trg_study_plan_items_updated_at
  before update on public.study_plan_items
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. learning_insights (AHA Insight Engine)
-- ----------------------------------------------------------------------------

create table if not exists public.learning_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'synthesis'
    check (category in ('transfer_gap', 'prerequisite_bottleneck', 'retention_risk', 'reasoning_pattern', 'momentum', 'synthesis')),
  severity text not null default 'info'
    check (severity in ('high', 'medium', 'info')),
  title text not null,
  explanation text not null,
  evidence jsonb not null default '[]'::jsonb,
  recommended_action jsonb not null default '{}'::jsonb,
  related_concepts text[] not null default '{}',
  origin text not null default 'deterministic'
    check (origin in ('deterministic', 'ai')),
  dismissed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_learning_insights_user_active
  on public.learning_insights (user_id, dismissed, created_at desc);

-- ----------------------------------------------------------------------------
-- 10. classrooms, classroom_members, classroom_assignments (AHA Teacher Hub)
-- ----------------------------------------------------------------------------

create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  subject text not null,
  grade_level text not null default '',
  description text not null default '',
  join_code text not null unique,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_classrooms_teacher
  on public.classrooms (teacher_id, created_at desc);

drop trigger if exists trg_classrooms_updated_at on public.classrooms;
create trigger trg_classrooms_updated_at
  before update on public.classrooms
  for each row execute function public.set_updated_at();

create table if not exists public.classroom_members (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default timezone('utc', now()),
  unique (classroom_id, student_id)
);

create index if not exists idx_classroom_members_classroom
  on public.classroom_members (classroom_id);

create index if not exists idx_classroom_members_student
  on public.classroom_members (student_id);

create table if not exists public.classroom_assignments (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text not null,
  topic text not null default '',
  concept text not null,
  description text not null default '',
  activity_type text not null default 'learn'
    check (activity_type in ('learn', 'explain', 'exam')),
  due_date date,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_classroom_assignments_classroom
  on public.classroom_assignments (classroom_id, created_at desc);

create index if not exists idx_classroom_assignments_teacher
  on public.classroom_assignments (teacher_id);

-- Helper functions for non-recursive classroom RLS
create or replace function public.is_classroom_teacher(p_classroom_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.classrooms
    where id = p_classroom_id
      and teacher_id = (select auth.uid())
  );
$$;

create or replace function public.is_classroom_member(p_classroom_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.classroom_members
    where classroom_id = p_classroom_id
      and student_id = (select auth.uid())
  );
$$;

revoke all on function public.is_classroom_teacher(uuid) from public, anon;
grant execute on function public.is_classroom_teacher(uuid) to authenticated;

revoke all on function public.is_classroom_member(uuid) from public, anon;
grant execute on function public.is_classroom_member(uuid) to authenticated;

-- ============================================================================
-- Permissions & Strict Row Level Security (RLS)
-- ============================================================================

-- Revoke any default anon/public grants on all new tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'knowledge_gaps',
    'cognitive_profiles',
    'tutor_threads',
    'exam_attempts',
    'exam_answer_keys',
    'arena_progress',
    'arena_runs',
    'arena_answer_keys',
    'what_if_scenarios',
    'study_plans',
    'study_plan_items',
    'learning_insights',
    'classrooms',
    'classroom_members',
    'classroom_assignments'
  ]
  loop
    execute format('revoke all on public.%I from public, anon;', tbl);
    execute format('alter table public.%I enable row level security;', tbl);
  end loop;
end
$$;

-- Server-only answer keys: strictly inaccessible to client roles
revoke all on public.exam_answer_keys from authenticated;
revoke all on public.arena_answer_keys from authenticated;

-- Per-user student tables: least-privilege authenticated grants + strict user_id RLS
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'knowledge_gaps',
    'cognitive_profiles',
    'tutor_threads',
    'exam_attempts',
    'arena_progress',
    'arena_runs',
    'what_if_scenarios',
    'study_plans',
    'study_plan_items',
    'learning_insights'
  ]
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated;', tbl);
    execute format(
      'drop policy if exists %I on public.%I; create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id);',
      tbl || '_select_own', tbl, tbl || '_select_own', tbl
    );
    execute format(
      'drop policy if exists %I on public.%I; create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id);',
      tbl || '_insert_own', tbl, tbl || '_insert_own', tbl
    );
    execute format(
      'drop policy if exists %I on public.%I; create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);',
      tbl || '_update_own', tbl, tbl || '_update_own', tbl
    );
    execute format(
      'drop policy if exists %I on public.%I; create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id);',
      tbl || '_delete_own', tbl, tbl || '_delete_own', tbl
    );
  end loop;
end
$$;

-- Classroom permissions & role-scoped RLS (teachers never see raw student tables directly!)
grant select, insert, update, delete on public.classrooms to authenticated;
grant select, insert, delete on public.classroom_members to authenticated;
grant select, insert, update, delete on public.classroom_assignments to authenticated;

drop policy if exists classrooms_select_visible on public.classrooms;
create policy classrooms_select_visible on public.classrooms
  for select to authenticated
  using (
    (select auth.uid()) = teacher_id
    or public.is_classroom_member(id)
  );

drop policy if exists classrooms_insert_teacher on public.classrooms;
create policy classrooms_insert_teacher on public.classrooms
  for insert to authenticated
  with check ((select auth.uid()) = teacher_id);

drop policy if exists classrooms_update_teacher on public.classrooms;
create policy classrooms_update_teacher on public.classrooms
  for update to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

drop policy if exists classrooms_delete_teacher on public.classrooms;
create policy classrooms_delete_teacher on public.classrooms
  for delete to authenticated
  using ((select auth.uid()) = teacher_id);

-- Students see only their own membership; teachers see member count via Edge Function / RPC only (never student_id list in client!)
drop policy if exists classroom_members_select_own on public.classroom_members;
create policy classroom_members_select_own on public.classroom_members
  for select to authenticated
  using ((select auth.uid()) = student_id);

drop policy if exists classroom_members_insert_own on public.classroom_members;
create policy classroom_members_insert_own on public.classroom_members
  for insert to authenticated
  with check ((select auth.uid()) = student_id);

drop policy if exists classroom_members_delete_own on public.classroom_members;
create policy classroom_members_delete_own on public.classroom_members
  for delete to authenticated
  using ((select auth.uid()) = student_id);

-- Assignments: visible to teacher and enrolled students; writable only by classroom teacher
drop policy if exists classroom_assignments_select_visible on public.classroom_assignments;
create policy classroom_assignments_select_visible on public.classroom_assignments
  for select to authenticated
  using (
    (select auth.uid()) = teacher_id
    or public.is_classroom_member(classroom_id)
  );

drop policy if exists classroom_assignments_insert_teacher on public.classroom_assignments;
create policy classroom_assignments_insert_teacher on public.classroom_assignments
  for insert to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and public.is_classroom_teacher(classroom_id)
  );

drop policy if exists classroom_assignments_update_teacher on public.classroom_assignments;
create policy classroom_assignments_update_teacher on public.classroom_assignments
  for update to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

drop policy if exists classroom_assignments_delete_teacher on public.classroom_assignments;
create policy classroom_assignments_delete_teacher on public.classroom_assignments
  for delete to authenticated
  using ((select auth.uid()) = teacher_id);
