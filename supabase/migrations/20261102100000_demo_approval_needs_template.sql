-- Una demo a medida (lane custom) sin plantilla diseñada no tiene nada que mostrar: no se puede pedir su aprobación.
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
  if v_demo.template is null then
    raise exception 'demo has no template' using errcode = '22023';
  end if;
  if coalesce(v_demo.content ->> 'reviewed', 'false') <> 'true' then
    raise exception 'content not reviewed' using errcode = '22023';
  end if;
  insert into public.approvals (kind, lead_id, demo_id, payload_hash)
  values (
    'publish_demo', v_demo.lead_id, v_demo.id,
    encode(sha256(convert_to(v_demo.content::text, 'UTF8')), 'hex')
  )
  returning id into v_id;
  update public.demos set status = 'pending_approval' where id = p_demo_id;
  return v_id;
end;
$$;
