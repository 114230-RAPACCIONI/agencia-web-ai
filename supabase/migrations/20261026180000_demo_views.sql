-- Visitas a la demo: contador y fechas en la propia demo. No se guarda IP ni datos del visitante.
alter table public.demos
  add column view_count integer not null default 0,
  add column first_viewed_at timestamptz,
  add column last_viewed_at timestamptz;

-- Registra una visita si el token corresponde a una demo publicada y vigente.
create or replace function public.record_demo_view(p_token text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.demos d
    set view_count = d.view_count + 1,
        first_viewed_at = coalesce(d.first_viewed_at, now()),
        last_viewed_at = now()
    where length(p_token) between 20 and 100
      and d.status = 'published'
      and d.preview_token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
      and (d.expires_at is null or d.expires_at > now());
$$;

revoke all on function public.record_demo_view(text) from public;
grant execute on function public.record_demo_view(text) to anon, authenticated;
