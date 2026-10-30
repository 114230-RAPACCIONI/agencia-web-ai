-- Fase 6: métricas del embudo. Solo lectura; sin tablas nuevas.
-- Una fila por lead con una marca por etapa. "Reunión" no tiene dato todavía y por eso no está.
-- security_invoker: la vista corre con los permisos de quien consulta, así que la RLS de admin sigue mandando.
create view public.lead_funnel with (security_invoker = true) as
select
  l.id as lead_id,
  l.created_at,
  l.campaign_id,
  coalesce(nullif(l.category, ''), 'sin rubro') as category,
  d.template,
  -- Contactable = tiene teléfono o email. Las bajas se guardan con hash y pepper, no se cruzan acá: se respetan al enviar.
  (nullif(l.phone, '') is not null or nullif(l.email, '') is not null) as contactable,
  exists (
    select 1 from public.approvals a
    where a.lead_id = l.id and a.kind = 'send_message' and a.status = 'approved'
  ) as approved,
  -- Primer contacto enviado (sin contar seguimientos). provider 'manual' = abierto para enviar, no confirmado.
  exists (
    select 1 from public.messages m
    join public.conversations c on c.id = m.conversation_id
    where c.lead_id = l.id and m.direction = 'outbound' and m.status = 'sent' and m.followup_number is null
  ) as sent,
  coalesce(d.view_count, 0) > 0 as demo_opened,
  (
    exists (
      select 1 from public.messages m
      join public.conversations c on c.id = m.conversation_id
      where c.lead_id = l.id and m.direction = 'inbound'
    ) or l.status in ('replied', 'negotiating', 'won')
  ) as replied,
  l.status = 'won' as won
from public.leads l
left join lateral (
  select dm.template, dm.view_count
  from public.demos dm
  where dm.lead_id = l.id
  order by dm.created_at desc
  limit 1
) d on true;

-- Conteos por etapa agrupados por campaña, rubro o plantilla. Agrega en la base: PostgREST corta en 1000 filas.
create function public.funnel_by(p_dimension text, p_since timestamptz default null)
returns table (
  key text,
  label text,
  found bigint,
  contactable bigint,
  approved bigint,
  sent bigint,
  demo_opened bigint,
  replied bigint,
  won bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    case p_dimension
      when 'campaign' then coalesce(f.campaign_id::text, 'sin-campania')
      when 'category' then f.category
      else coalesce(f.template, 'sin-plantilla')
    end as key,
    case p_dimension
      when 'campaign' then coalesce(max(c.name), 'Sin campaña')
      when 'category' then max(f.category)
      else max(coalesce(f.template, 'Sin plantilla'))
    end as label,
    count(*) as found,
    count(*) filter (where f.contactable) as contactable,
    count(*) filter (where f.approved) as approved,
    count(*) filter (where f.sent) as sent,
    count(*) filter (where f.demo_opened) as demo_opened,
    count(*) filter (where f.replied) as replied,
    count(*) filter (where f.won) as won
  from public.lead_funnel f
  left join public.campaigns c on c.id = f.campaign_id
  where p_dimension in ('campaign', 'category', 'template')
    and (p_since is null or f.created_at >= p_since)
  group by 1
  order by found desc, key;
$$;

revoke all on public.lead_funnel from public, anon;
grant select on public.lead_funnel to authenticated;
revoke execute on function public.funnel_by(text, timestamptz) from public, anon;
grant execute on function public.funnel_by(text, timestamptz) to authenticated;
