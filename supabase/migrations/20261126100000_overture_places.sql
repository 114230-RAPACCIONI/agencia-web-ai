-- Etapa B: leads de Overture Maps (places) y revisión «web vieja».
-- Mismo patrón que osm_id: un id estable de la fuente con índice único por país para que
-- reimportar sea idempotente. Las coordenadas permiten deduplicar entre fuentes por cercanía.

-- GERS id de Overture (estable entre releases).
alter table public.leads
  add column overture_id text check (overture_id is null or overture_id ~ '^[A-Za-z0-9-]{8,64}$');
create unique index leads_overture_unique on public.leads (country_code, overture_id)
  where overture_id is not null;

-- Ubicación del negocio según la fuente (WGS84). Van juntas o no van.
alter table public.leads
  add column lat double precision check (lat is null or lat between -90 and 90),
  add column lon double precision check (lon is null or lon between -180 and 180),
  add constraint leads_lat_lon_together check ((lat is null) = (lon is null));

-- Procedencia del registro (release, fuentes y licencias por aporte) para poder atribuir.
-- Overture publica places bajo CDLA Permissive 2.0 / Apache 2.0 / CC0 según la fuente.
alter table public.leads
  add column source_record jsonb check (
    source_record is null or (jsonb_typeof(source_record) = 'object' and pg_column_size(source_record) <= 8192)
  );

-- Revisión opcional de webs propias dentro del piloto automático: 0 = apagada.
alter table public.campaigns
  add column daily_site_audits smallint not null default 0 check (daily_site_audits between 0 and 50);
alter table public.automation_runs
  add column audited integer not null default 0 check (audited >= 0);

-- Vocabulario del detector de web vieja (src/lib/leads/site-audit.ts).
insert into public.signal_codes (code, label, value_kind) values
  ('old_site_score', 'Web vieja (0-100)', 'num'),
  ('old_site_signal', 'Señal de web vieja', 'text')
on conflict (code) do nothing;
