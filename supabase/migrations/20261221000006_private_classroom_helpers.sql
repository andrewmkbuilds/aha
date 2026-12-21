-- ============================================================================
-- Move classroom RLS helper functions out of exposed public schema into private
-- schema so they are not callable directly via PostgREST /rest/v1/rpc/*.
-- ============================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_classroom_teacher(p_classroom_id uuid)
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

create or replace function private.is_classroom_member(p_classroom_id uuid)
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

revoke all on function private.is_classroom_teacher(uuid) from public, anon;
grant execute on function private.is_classroom_teacher(uuid) to authenticated;

revoke all on function private.is_classroom_member(uuid) from public, anon;
grant execute on function private.is_classroom_member(uuid) to authenticated;

drop policy if exists classrooms_select_visible on public.classrooms;
create policy classrooms_select_visible on public.classrooms
  for select to authenticated
  using (
    (select auth.uid()) = teacher_id
    or private.is_classroom_member(id)
  );

drop policy if exists classroom_assignments_select_visible on public.classroom_assignments;
create policy classroom_assignments_select_visible on public.classroom_assignments
  for select to authenticated
  using (
    (select auth.uid()) = teacher_id
    or private.is_classroom_member(classroom_id)
  );

drop policy if exists classroom_assignments_insert_teacher on public.classroom_assignments;
create policy classroom_assignments_insert_teacher on public.classroom_assignments
  for insert to authenticated
  with check (
    (select auth.uid()) = teacher_id
    and private.is_classroom_teacher(classroom_id)
  );

drop function if exists public.is_classroom_teacher(uuid);
drop function if exists public.is_classroom_member(uuid);
