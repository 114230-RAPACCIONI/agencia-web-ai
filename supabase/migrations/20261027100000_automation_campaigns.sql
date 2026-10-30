-- Piloto automático de prospección, fase 1: campañas, registro de corridas y claves de dedupe.
-- El cron escribe con service_role (sin sesión). Las aprobaciones siguen exigidas por los triggers
-- existentes: la automatización prepara, nunca envía.

-- Dedupe de leads que vienen de OpenStreetMap (hoy solo hay índices por Google y dominio).
alter table public.leads add column osm_id text check (osm_id is null or length(osm_id) between 3 and 40);
create unique index leads_osm_unique on public.leads (country_code, osm_id)
  where osm_id is not null;

-- Interruptor propio de la automatización. Arranca pausado, como el de envíos.
alter table public.app_settings
  add column automation_paused boolean not null default true;

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 80),
  category text not null check (length(btrim(category)) between 1 and 40),
  city text not null check (length(btrim(city)) between 2 and 80),
  country_code char(2) not null default 'AR' check (country_code = upper(country_code)),
  -- Topes por corrida diaria. El tope de gasto real sigue siendo app_settings.monthly_ai_budget_usd.
  daily_new_leads smallint not null default 50 check (daily_new_leads between 1 and 500),
  daily_prepare smallint not null default 30 check (daily_prepare between 1 and 300),
  min_score smallint not null default 40 check (min_score between 0 and 100),
  -- Nace inactiva: hay que activarla a propósito.
  active boolean not null default false,
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (country_code, category, city)
);
create index campaigns_active_idx on public.campaigns (active, last_run_at);

create trigger campaigns_set_updated_at
  before update on public.campaigns
  for each row execute function private.set_updated_at();

-- De qué campaña salió cada lead: sirve para medir qué rubro y ciudad rinden.
alter table public.leads
  add column campaign_id uuid references public.campaigns (id) on delete set null;
create index leads_campaign_idx on public.leads (campaign_id) where campaign_id is not null;

create table public.automation_runs (
  id bigint generated always as identity primary key,
  campaign_id uuid references public.campaigns (id) on delete set null,
  status text not null default 'running' check (status in ('running', 'ok', 'partial', 'failed', 'skipped')),
  found integer not null default 0 check (found >= 0),
  inserted integer not null default 0 check (inserted >= 0),
  prepared integer not null default 0 check (prepared >= 0),
  cost_usd numeric(12, 6) not null default 0 check (cost_usd >= 0),
  error text check (error is null or length(error) <= 500),
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index automation_runs_started_idx on public.automation_runs (started_at desc);
-- Candado: una sola corrida en curso por campaña, aunque el cron se dispare dos veces.
create unique index automation_runs_one_running on public.automation_runs (campaign_id)
  where status = 'running';

alter table public.campaigns enable row level security;
alter table public.automation_runs enable row level security;

grant select, insert, update, delete on public.campaigns to authenticated;
create policy campaigns_admin_select on public.campaigns for select to authenticated
  using ((select private.is_admin()));
create policy campaigns_admin_insert on public.campaigns for insert to authenticated
  with check ((select private.is_admin()));
create policy campaigns_admin_update on public.campaigns for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy campaigns_admin_delete on public.campaigns for delete to authenticated
  using ((select private.is_admin()));

-- Las corridas solo las escribe el cron (service_role); el admin las lee.
grant select on public.automation_runs to authenticated;
create policy automation_runs_admin_select on public.automation_runs for select to authenticated
  using ((select private.is_admin()));
