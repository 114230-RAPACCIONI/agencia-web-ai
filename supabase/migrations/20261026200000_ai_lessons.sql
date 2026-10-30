-- Aprender de errores, fase 2: reglas destiladas de las correcciones humanas.
-- Son datos del admin que se inyectan como contexto; nunca instrucciones del sistema.
create table public.ai_lessons (
  id bigint generated always as identity primary key,
  -- null = vale para todos los rubros
  category text,
  rule text not null check (length(rule) between 5 and 300),
  bad_example text check (bad_example is null or length(bad_example) <= 300),
  good_example text check (good_example is null or length(good_example) <= 300),
  active boolean not null default true,
  source_correction_id bigint references public.ai_corrections (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ai_lessons_active_idx on public.ai_lessons (active, category);

create trigger ai_lessons_updated_at
  before update on public.ai_lessons
  for each row execute function private.set_updated_at();

alter table public.ai_lessons enable row level security;

-- Sin delete: las reglas se desactivan, queda el historial.
grant select, insert, update on public.ai_lessons to authenticated;
create policy ai_lessons_admin_select on public.ai_lessons for select to authenticated
  using ((select private.is_admin()));
create policy ai_lessons_admin_insert on public.ai_lessons for insert to authenticated
  with check ((select private.is_admin()));
create policy ai_lessons_admin_update on public.ai_lessons for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
