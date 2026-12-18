-- ============================================================================
-- AHA — Age Eligibility, Guardian Attestation & Versioned Policy Consent
-- Non-destructive migration: existing user profiles remain valid (nullable
-- consent columns) so onboarded accounts and learning records are unaffected.
-- ============================================================================

alter table public.profiles
  add column if not exists age_bracket text,
  add column if not exists parental_consent_attested boolean not null default false,
  add column if not exists parental_consent_attested_at timestamptz,
  add column if not exists guardian_email text not null default '',
  add column if not exists accepted_terms_version text,
  add column if not exists accepted_terms_at timestamptz,
  add column if not exists accepted_privacy_version text,
  add column if not exists accepted_privacy_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_age_bracket_check'
  ) then
    alter table public.profiles
      add constraint profiles_age_bracket_check
      check (age_bracket is null or age_bracket in ('13_to_17', '18_plus'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_minor_requires_attestation'
  ) then
    alter table public.profiles
      add constraint profiles_minor_requires_attestation
      check (age_bracket is distinct from '13_to_17' or parental_consent_attested = true);
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- 12. policy_consents (append-only audit log of Terms & Privacy acceptances)
-- ----------------------------------------------------------------------------

create table if not exists public.policy_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  terms_version text not null check (length(trim(terms_version)) between 1 and 80),
  privacy_version text not null check (length(trim(privacy_version)) between 1 and 80),
  age_bracket text not null check (age_bracket in ('13_to_17', '18_plus')),
  parental_consent_attested boolean not null default false,
  guardian_email text not null default '' check (length(guardian_email) <= 254),
  source text not null default 'signup_email'
    check (source in ('signup_email', 'signup_google', 'onboarding', 'settings')),
  accepted_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  constraint policy_consents_minor_requires_attestation
    check (age_bracket <> '13_to_17' or parental_consent_attested = true)
);

create index if not exists idx_policy_consents_user_accepted
  on public.policy_consents (user_id, accepted_at desc);

revoke all on public.policy_consents from public, anon;
-- Append-only for authenticated users: no UPDATE grant or policy
grant select, insert, delete on public.policy_consents to authenticated;

alter table public.policy_consents enable row level security;

drop policy if exists "policy_consents_select_own" on public.policy_consents;
create policy "policy_consents_select_own" on public.policy_consents
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "policy_consents_insert_own" on public.policy_consents;
create policy "policy_consents_insert_own" on public.policy_consents
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "policy_consents_delete_own" on public.policy_consents;
create policy "policy_consents_delete_own" on public.policy_consents
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- Update handle_new_user() to record consent metadata supplied at email signup
-- (while email confirmation is still pending and no session exists yet).
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_first_name text;
  v_age_bracket text;
  v_parental boolean := false;
  v_guardian_email text := '';
  v_terms_version text;
  v_privacy_version text;
  v_source text;
  v_accepted_at timestamptz := timezone('utc', now());
  v_has_valid_consent boolean := false;
begin
  v_first_name := left(
    coalesce(
      nullif(trim(v_meta ->> 'first_name'), ''),
      nullif(split_part(trim(coalesce(v_meta ->> 'full_name', '')), ' ', 1), ''),
      ''
    ),
    40
  );

  v_age_bracket := nullif(trim(coalesce(v_meta ->> 'age_bracket', '')), '');
  if v_age_bracket not in ('13_to_17', '18_plus') then
    v_age_bracket := null;
  end if;

  v_parental := lower(coalesce(v_meta ->> 'parental_consent_attested', '')) = 'true';
  if v_age_bracket = '13_to_17' and not v_parental then
    v_age_bracket := null;
  end if;

  v_guardian_email := left(trim(coalesce(v_meta ->> 'guardian_email', '')), 254);
  if v_age_bracket is distinct from '13_to_17' then
    v_parental := false;
    v_guardian_email := '';
  end if;

  v_terms_version := left(nullif(trim(coalesce(v_meta ->> 'accepted_terms_version', '')), ''), 80);
  v_privacy_version := left(nullif(trim(coalesce(v_meta ->> 'accepted_privacy_version', '')), ''), 80);
  v_source := trim(coalesce(v_meta ->> 'consent_source', 'signup_email'));
  if v_source not in ('signup_email', 'signup_google', 'onboarding', 'settings') then
    v_source := 'signup_email';
  end if;

  if v_age_bracket is not null and v_terms_version is not null and v_privacy_version is not null then
    begin
      if nullif(trim(coalesce(v_meta ->> 'accepted_at', '')), '') is not null then
        v_accepted_at := (v_meta ->> 'accepted_at')::timestamptz;
      end if;
    exception when others then
      v_accepted_at := timezone('utc', now());
    end;
    v_has_valid_consent := true;
  end if;

  if v_has_valid_consent then
    insert into public.profiles (
      id,
      first_name,
      age_bracket,
      parental_consent_attested,
      parental_consent_attested_at,
      guardian_email,
      accepted_terms_version,
      accepted_terms_at,
      accepted_privacy_version,
      accepted_privacy_at
    )
    values (
      new.id,
      v_first_name,
      v_age_bracket,
      v_parental,
      case when v_parental then v_accepted_at else null end,
      v_guardian_email,
      v_terms_version,
      v_accepted_at,
      v_privacy_version,
      v_accepted_at
    )
    on conflict (id) do nothing;

    insert into public.policy_consents (
      user_id,
      terms_version,
      privacy_version,
      age_bracket,
      parental_consent_attested,
      guardian_email,
      source,
      accepted_at
    )
    values (
      new.id,
      v_terms_version,
      v_privacy_version,
      v_age_bracket,
      v_parental,
      v_guardian_email,
      v_source,
      v_accepted_at
    );
  else
    insert into public.profiles (id, first_name)
    values (new.id, v_first_name)
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;
