-- Leads e investigación. País agnóstico (country_code); arranca en AR.

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  business_name text not null check (length(btrim(business_name)) > 0),
  category text,
  country_code char(2) not null default 'AR' check (country_code = upper(country_code)),
  region text,
  city text,
  address text,
  phone text,
  email text,
  website_url text,
  domain text check (domain is null or domain = lower(domain)),
  google_place_id text,
  source text not null default 'manual',
  has_website boolean,
  status text not null default 'new' check (status in (
    'new', 'validated', 'discarded', 'demo_ready',
    'contacted', 'replied', 'negotiating', 'won', 'lost'
  )),
  score smallint check (score between 0 and 100),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Evita duplicados: mismo lugar de Google o mismo dominio.
create unique index leads_place_unique on public.leads (country_code, google_place_id)
  where google_place_id is not null;
create unique index leads_domain_unique on public.leads (domain)
  where domain is not null;
create index leads_status_idx on public.leads (status, created_at desc);

create trigger leads_set_updated_at
  before update on public.leads
  for each row execute function private.set_updated_at();

create table public.lead_research (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  -- Salida de la IA ya validada con Zod. Contenido de terceros = dato no confiable.
  data jsonb not null default '{}'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  model text,
  created_at timestamptz not null default now()
);
create index lead_research_lead_idx on public.lead_research (lead_id, created_at desc);

alter table public.leads enable row level security;
alter table public.lead_research enable row level security;

grant select, insert, update, delete on public.leads to authenticated;
grant select, insert, delete on public.lead_research to authenticated;

create policy leads_admin_select on public.leads for select to authenticated
  using ((select private.is_admin()));
create policy leads_admin_insert on public.leads for insert to authenticated
  with check ((select private.is_admin()));
create policy leads_admin_update on public.leads for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy leads_admin_delete on public.leads for delete to authenticated
  using ((select private.is_admin()));

create policy lead_research_admin_select on public.lead_research for select to authenticated
  using ((select private.is_admin()));
create policy lead_research_admin_insert on public.lead_research for insert to authenticated
  with check ((select private.is_admin()));
create policy lead_research_admin_delete on public.lead_research for delete to authenticated
  using ((select private.is_admin()));
