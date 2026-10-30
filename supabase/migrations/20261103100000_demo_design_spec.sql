-- Demos generadas: la dirección de arte (design_spec) reemplaza a la plantilla hecha a mano para rubros sin plantilla.
alter table public.demos add column design_spec jsonb;
alter table public.demos drop constraint demos_lane_check;
alter table public.demos add constraint demos_lane_check check (lane in ('template', 'custom', 'generated'));

-- Se puede pedir aprobación si la demo tiene plantilla o dirección de arte generada.
create or replace function public.request_demo_approval(p_demo_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_demo public.demos;
  v_id uuid;
begin
  select * into v_demo from public.demos where id = p_demo_id for update;
  if not found then
    raise exception 'demo not found' using errcode = 'P0002';
  end if;
  if v_demo.status <> 'draft' then
    raise exception 'demo is not a draft' using errcode = '22023';
  end if;
  if v_demo.template is null and v_demo.design_spec is null then
    raise exception 'demo has no template or design spec' using errcode = '22023';
  end if;
  if coalesce(v_demo.content ->> 'reviewed', 'false') <> 'true' then
    raise exception 'content not reviewed' using errcode = '22023';
  end if;
  insert into public.approvals (kind, lead_id, demo_id, payload_hash)
  values (
    'publish_demo', v_demo.lead_id, v_demo.id,
    encode(sha256(convert_to(v_demo.content::text || coalesce(v_demo.design_spec::text, ''), 'UTF8')), 'hex')
  )
  returning id into v_id;
  update public.demos set status = 'pending_approval' where id = p_demo_id;
  return v_id;
end;
$$;

-- El hash aprobado cubre contenido y dirección de arte: cambiar cualquiera de los dos invalida la aprobación.
create or replace function private.demos_publish_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    perform private.consume_approval(
      'publish_demo', null, new.id,
      encode(sha256(convert_to(new.content::text || coalesce(new.design_spec::text, ''), 'UTF8')), 'hex')
    );
    new.published_at = coalesce(new.published_at, now());
  elsif tg_op = 'UPDATE' and old.status = 'published'
    and (new.content is distinct from old.content or new.design_spec is distinct from old.design_spec) then
    raise exception 'cannot edit published demo content' using errcode = '42501';
  end if;
  return new;
end;
$$;
