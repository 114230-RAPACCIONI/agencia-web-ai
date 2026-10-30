-- Flujo de demos: pedir aprobación, decidir y servir la demo publicada por token.
-- El hash que se aprueba se calcula en la base con la misma expresión que usa
-- demos_publish_guard, así nunca hay diferencias de serialización con la app.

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

create or replace function public.decide_demo_approval(p_demo_id uuid, p_approve boolean)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  select a.id into v_id
  from public.approvals a
  join public.demos d on d.id = a.demo_id
  where a.demo_id = p_demo_id and a.kind = 'publish_demo'
    and a.status = 'pending' and d.status = 'pending_approval'
  order by a.requested_at desc
  limit 1
  for update of a;
  if v_id is null then
    raise exception 'no pending approval' using errcode = 'P0002';
  end if;
  update public.approvals
    set status = case when p_approve then 'approved' else 'rejected' end,
        decided_at = now(), decided_by = (select auth.uid())
    where id = v_id;
  update public.demos
    set status = case when p_approve then 'approved' else 'draft' end
    where id = p_demo_id;
end;
$$;

-- Lectura pública: solo demos publicadas y vigentes, buscadas por el hash del token.
create or replace function public.get_published_demo(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('template', d.template, 'content', d.content)
  from public.demos d
  where length(p_token) between 20 and 100
    and d.status = 'published'
    and d.preview_token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and (d.expires_at is null or d.expires_at > now())
  limit 1;
$$;

revoke all on function public.request_demo_approval(uuid) from public, anon;
revoke all on function public.decide_demo_approval(uuid, boolean) from public, anon;
revoke all on function public.get_published_demo(text) from public;
grant execute on function public.request_demo_approval(uuid) to authenticated;
grant execute on function public.decide_demo_approval(uuid, boolean) to authenticated;
grant execute on function public.get_published_demo(text) to anon, authenticated;
