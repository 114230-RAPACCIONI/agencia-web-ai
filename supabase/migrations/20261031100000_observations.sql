-- Observaciones: toda señal aprendida sobre un lead es una fila con confianza y evidencia,
-- nunca una columna nueva en leads. Repetir la observación en el tiempo es historial gratis
-- («dejó a su agencia el mes pasado»), el vocabulario lo gobierna signal_codes y una señal
-- nueva es un INSERT, no una migración. El perfil completo sigue en lead_research.data;
-- las observaciones se escriben en paralelo (doble escritura) hasta migrar las lecturas.

create table public.signal_codes (
  code text primary key check (code ~ '^[a-z0-9_]{2,40}$'),
  label text not null unique,
  value_kind text not null check (value_kind in ('bool', 'num', 'text'))
);

create table public.observations (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  signal_code text not null references public.signal_codes (code),
  value_bool boolean,
  value_num numeric,
  value_text text,
  -- Solo lo que se pudo verificar o estimar: 'invalid' no es un dato.
  confidence text not null check (confidence in ('verified', 'guess')),
  evidence_url text,
  observed_at timestamptz not null default now(),
  -- Exactamente un valor por fila.
  check (
    (case when value_bool is not null then 1 else 0 end) +
    (case when value_num is not null then 1 else 0 end) +
    (case when value_text is not null then 1 else 0 end) = 1
  )
);

create index observations_lead_signal_idx
  on public.observations (lead_id, signal_code, observed_at desc);

alter table public.signal_codes enable row level security;
alter table public.observations enable row level security;

grant select on public.signal_codes to authenticated;
grant select, insert, delete on public.observations to authenticated;

-- El vocabulario es de solo lectura para la app: se agrega desde una migración.
create policy signal_codes_admin_select on public.signal_codes for select to authenticated
  using ((select private.is_admin()));
create policy observations_admin_select on public.observations for select to authenticated
  using ((select private.is_admin()));
create policy observations_admin_insert on public.observations for insert to authenticated
  with check ((select private.is_admin()));
create policy observations_admin_delete on public.observations for delete to authenticated
  using ((select private.is_admin()));

-- Señales que hoy emite el perfilador de web (src/lib/leads/profile.ts).
insert into public.signal_codes (code, label, value_kind) values
  ('https', 'HTTPS', 'bool'),
  ('responsive', 'Adaptada a celular', 'bool'),
  ('response_ms', 'Tiempo de respuesta (ms)', 'num'),
  ('stale_year', 'Última actualización visible', 'num'),
  ('sitemap_lastmod', 'Última actualización del sitemap', 'num'),
  ('ai_crawlers_blocked', 'Bloquea rastreadores de IA', 'bool'),
  ('schema_markup', 'Schema SEO', 'bool'),
  ('google_ads', 'Google Ads/GA', 'bool'),
  ('meta_pixel', 'Píxel de Meta', 'bool'),
  ('incumbent_agency', 'Agencia actual', 'text'),
  ('contact_email', 'Email publicado', 'text')
on conflict (code) do nothing;
