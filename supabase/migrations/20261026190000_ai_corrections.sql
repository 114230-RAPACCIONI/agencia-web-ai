-- Aprender de errores, fase 1 (captar): borrador de la IA y corrección humana al revisar.
-- Solo campos de redacción (bajada, sobre el negocio, servicios, botón): sin teléfono ni dirección.
alter table public.demos
  add column ai_draft jsonb;

create table public.ai_corrections (
  id bigint generated always as identity primary key,
  demo_id uuid not null unique references public.demos (id) on delete cascade,
  category text,
  original jsonb not null,
  final jsonb not null,
  edited boolean not null,
  reason text check (reason is null or length(reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ai_corrections_category_idx on public.ai_corrections (category, created_at desc);

create trigger ai_corrections_updated_at
  before update on public.ai_corrections
  for each row execute function private.set_updated_at();

alter table public.ai_corrections enable row level security;

grant select, insert, update on public.ai_corrections to authenticated;
create policy ai_corrections_admin_select on public.ai_corrections for select to authenticated
  using ((select private.is_admin()));
create policy ai_corrections_admin_insert on public.ai_corrections for insert to authenticated
  with check ((select private.is_admin()));
create policy ai_corrections_admin_update on public.ai_corrections for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
