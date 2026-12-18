-- Add covering indexes for nullable foreign key columns referenced by ON DELETE SET NULL
create index if not exists idx_explanation_attempts_session
  on public.explanation_attempts (session_id)
  where session_id is not null;

create index if not exists idx_learning_progress_session
  on public.learning_progress (session_id)
  where session_id is not null;

create index if not exists idx_learning_sessions_material
  on public.learning_sessions (material_id)
  where material_id is not null;
