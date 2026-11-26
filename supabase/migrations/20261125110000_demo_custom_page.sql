-- Demos a medida: cada demo apunta a una página propia del código (registro en src/components/demo/custom/).
-- La clave lleva la versión (ej. "lumbre-v1"): cambiar la página es una clave nueva y exige aprobar de nuevo.
alter table public.demos add column custom_page text
  constraint demos_custom_page_format check (
    custom_page is null or (custom_page ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(custom_page) between 3 and 80)
  );

-- Una página es de una sola demo: dos negocios nunca reciben el mismo diseño.
create unique index demos_custom_page_unique on public.demos (custom_page) where custom_page is not null;

-- El hash agrega la página solo si existe: las aprobaciones ya emitidas para plantillas y specs siguen valiendo.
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
  if v_demo.template is null and v_demo.design_spec is null and v_demo.custom_page is null then
    raise exception 'demo has no design' using errcode = '22023';
  end if;
  if coalesce(v_demo.content ->> 'reviewed', 'false') <> 'true' then
    raise exception 'content not reviewed' using errcode = '22023';
  end if;
  insert into public.approvals (kind, lead_id, demo_id, payload_hash)
  values (
    'publish_demo', v_demo.lead_id, v_demo.id,
    encode(sha256(convert_to(
      v_demo.content::text || coalesce(v_demo.design_spec::text, '') || coalesce('page:' || v_demo.custom_page, ''),
      'UTF8')), 'hex')
  )
  returning id into v_id;
  update public.demos set status = 'pending_approval' where id = p_demo_id;
  return v_id;
end;
$$;

create or replace function private.demos_publish_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    perform private.consume_approval(
      'publish_demo', null, new.id,
      encode(sha256(convert_to(
        new.content::text || coalesce(new.design_spec::text, '') || coalesce('page:' || new.custom_page, ''),
        'UTF8')), 'hex')
    );
    new.published_at = coalesce(new.published_at, now());
  elsif tg_op = 'UPDATE' and old.status = 'published'
    and (new.content is distinct from old.content
      or new.design_spec is distinct from old.design_spec
      or new.custom_page is distinct from old.custom_page) then
    raise exception 'cannot edit published demo content' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.get_published_demo(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'template', d.template, 'content', d.content, 'design_spec', d.design_spec, 'custom_page', d.custom_page
  )
  from public.demos d
  where length(p_token) between 20 and 100
    and d.status = 'published'
    and d.preview_token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and (d.expires_at is null or d.expires_at > now())
  limit 1;
$$;
