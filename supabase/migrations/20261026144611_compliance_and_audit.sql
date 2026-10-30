-- Bajas globales, auditoría y costo de IA.

-- Lista de bajas: independiente de leads (una baja sobrevive al borrado del lead).
-- Solo hashes: el servidor normaliza y hashea (sha256 con pepper) antes de insertar.
create table public.suppression_list (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('email', 'phone', 'domain')),
  value_hash text not null check (value_hash ~ '^[0-9a-f]{64}$'),
  reason text,
  created_at timestamptz not null default now(),
  unique (kind, value_hash)
);

-- Auditoría append-only.
create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_entity_idx on public.audit_events (entity_type, entity_id, created_at desc);
create index audit_events_created_idx on public.audit_events (created_at desc);

-- Costo de IA por llamada, para el tope mensual y el costo por lead.
create table public.ai_usage (
  id bigint generated always as identity primary key,
  lead_id uuid references public.leads (id) on delete set null,
  purpose text not null,
  model text not null,
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  cost_usd numeric(12, 6) not null default 0 check (cost_usd >= 0),
  created_at timestamptz not null default now()
);
create index ai_usage_created_idx on public.ai_usage (created_at desc);
create index ai_usage_lead_idx on public.ai_usage (lead_id) where lead_id is not null;

alter table public.suppression_list enable row level security;
alter table public.audit_events enable row level security;
alter table public.ai_usage enable row level security;

-- Bajas: el admin las agrega y las ve; quitarlas es una operación manual con service_role.
grant select, insert on public.suppression_list to authenticated;
create policy suppression_admin_select on public.suppression_list for select to authenticated
  using ((select private.is_admin()));
create policy suppression_admin_insert on public.suppression_list for insert to authenticated
  with check ((select private.is_admin()));

-- Auditoría: el admin lee e inserta eventos propios; nadie edita ni borra.
grant select, insert on public.audit_events to authenticated;
create policy audit_admin_select on public.audit_events for select to authenticated
  using ((select private.is_admin()));
create policy audit_admin_insert on public.audit_events for insert to authenticated
  with check ((select private.is_admin()) and actor_id = (select auth.uid()));

-- Uso de IA: solo lectura para el admin; las escrituras las hace el servidor (service_role).
grant select on public.ai_usage to authenticated;
create policy ai_usage_admin_select on public.ai_usage for select to authenticated
  using ((select private.is_admin()));

-- Defensa en profundidad: ni siquiera service_role puede editar o borrar la auditoría.
create or replace function private.audit_append_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_events is append-only' using errcode = '42501';
end;
$$;
create trigger audit_events_append_only
  before update or delete on public.audit_events
  for each row execute function private.audit_append_only();
