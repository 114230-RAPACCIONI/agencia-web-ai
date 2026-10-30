-- Embudo: versión de mensaje (A/B) y etapa «reunión».
-- variant: versión del primer contacto con que se redactó el borrador. Si el admin edita el texto, la marca queda
-- (mide la versión de partida, no la edición). Nula en mensajes anteriores y en seguimientos.
alter table public.messages
  add column variant text check (variant is null or variant in ('directo', 'pregunta', 'observacion'));

-- meeting_at: cuándo el admin registró una reunión agendada o hecha. Solo se marca a mano; no se infiere.
alter table public.leads add column meeting_at timestamptz;

-- La vista cambia de forma (columnas nuevas en medio de la lista): se recrea. funnel_by depende de ella.
drop function public.funnel_by(text, timestamptz);
drop view public.lead_funnel;

create view public.lead_funnel with (security_invoker = true) as
select
  l.id as lead_id,
  l.created_at,
  l.campaign_id,
  coalesce(nullif(l.category, ''), 'sin rubro') as category,
  d.template,
  -- Versión del primer contacto enviado; sin envío o sin marca queda nula.
  v.variant,
  (nullif(l.phone, '') is not null or nullif(l.email, '') is not null) as contactable,
  exists (
    select 1 from public.approvals a
    where a.lead_id = l.id and a.kind = 'send_message' and a.status = 'approved'
  ) as approved,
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
  -- Una venta o una reunión registrada implican que hubo reunión.
  (l.meeting_at is not null or l.status = 'won') as meeting,
  l.status = 'won' as won
from public.leads l
left join lateral (
  select dm.template, dm.view_count
  from public.demos dm
  where dm.lead_id = l.id
  order by dm.created_at desc
  limit 1
) d on true
left join lateral (
  select m.variant
  from public.messages m
  join public.conversations c on c.id = m.conversation_id
  where c.lead_id = l.id and m.direction = 'outbound' and m.status = 'sent' and m.followup_number is null
  order by m.sent_at nulls last, m.created_at
  limit 1
) v on true;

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
  meeting bigint,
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
      when 'variant' then coalesce(f.variant, 'sin-version')
      else coalesce(f.template, 'sin-plantilla')
    end as key,
    case p_dimension
      when 'campaign' then coalesce(max(c.name), 'Sin campaña')
      when 'category' then max(f.category)
      when 'variant' then coalesce(max(f.variant), 'Sin versión')
      else max(coalesce(f.template, 'Sin plantilla'))
    end as label,
    count(*) as found,
    count(*) filter (where f.contactable) as contactable,
    count(*) filter (where f.approved) as approved,
    count(*) filter (where f.sent) as sent,
    count(*) filter (where f.demo_opened) as demo_opened,
    count(*) filter (where f.replied) as replied,
    count(*) filter (where f.meeting) as meeting,
    count(*) filter (where f.won) as won
  from public.lead_funnel f
  left join public.campaigns c on c.id = f.campaign_id
  where p_dimension in ('campaign', 'category', 'template', 'variant')
    and (p_since is null or f.created_at >= p_since)
  group by 1
  order by found desc, key;
$$;

revoke all on public.lead_funnel from public, anon;
grant select on public.lead_funnel to authenticated;
revoke execute on function public.funnel_by(text, timestamptz) from public, anon;
grant execute on function public.funnel_by(text, timestamptz) to authenticated;
