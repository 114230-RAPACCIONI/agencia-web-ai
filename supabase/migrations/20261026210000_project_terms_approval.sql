-- Paso 9: pasar un proyecto de Propuesta a En curso exige una aprobación accept_terms
-- vigente con el hash exacto de las condiciones. Lo verifica la base, no la app.

alter table public.approvals
  add column project_id uuid references public.projects (id) on delete cascade;
alter table public.approvals
  add constraint approvals_project_required
  check (kind not in ('send_quote', 'accept_terms') or project_id is not null);
create index approvals_project_idx on public.approvals (project_id) where project_id is not null;

-- Hash de las condiciones. Si cambian después de aprobar, la aprobación deja de servir.
create or replace function private.project_terms_hash(p public.projects)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(
    jsonb_build_array(p.name, p.price_amount, p.currency, coalesce(p.notes, ''))::text, 'UTF8')), 'hex');
$$;

-- project_id también es inmutable en una aprobación.
create or replace function private.approvals_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind is distinct from old.kind
     or new.lead_id is distinct from old.lead_id
     or new.demo_id is distinct from old.demo_id
     or new.message_id is distinct from old.message_id
     or new.project_id is distinct from old.project_id
     or new.payload_hash is distinct from old.payload_hash then
    raise exception 'approval content is immutable' using errcode = '42501';
  end if;
  if old.status <> 'pending' and new.status is distinct from old.status then
    raise exception 'approval already decided' using errcode = '42501';
  end if;
  if old.consumed_at is not null and new.consumed_at is distinct from old.consumed_at then
    raise exception 'approval already consumed' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.projects_accept_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if old.status = 'proposal' and new.status not in ('proposal', 'cancelled') then
    select a.id into v_id
    from public.approvals a
    where a.kind = 'accept_terms'
      and a.project_id = new.id
      and a.status = 'approved'
      and a.consumed_at is null
      and a.expires_at > now()
      and a.payload_hash = private.project_terms_hash(new)
    order by a.decided_at
    limit 1
    for update skip locked;
    if v_id is null then
      raise exception 'no valid accept_terms approval (hash mismatch, expired, consumed or missing)'
        using errcode = '42501';
    end if;
    update public.approvals set consumed_at = now() where id = v_id;
  end if;
  return new;
end;
$$;
create trigger projects_accept_guard before update on public.projects
  for each row execute function private.projects_accept_guard();

create or replace function public.request_terms_approval(p_project_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_project public.projects;
  v_id uuid;
begin
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if v_project.status <> 'proposal' then
    raise exception 'project is not a proposal' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.approvals
    where project_id = p_project_id and kind = 'accept_terms' and status = 'pending'
  ) then
    raise exception 'approval already pending' using errcode = '22023';
  end if;
  insert into public.approvals (kind, lead_id, project_id, payload_hash)
  values ('accept_terms', v_project.lead_id, v_project.id, private.project_terms_hash(v_project))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.decide_terms_approval(p_project_id uuid, p_approve boolean)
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
  where a.project_id = p_project_id and a.kind = 'accept_terms' and a.status = 'pending'
  order by a.requested_at desc
  limit 1
  for update;
  if v_id is null then
    raise exception 'no pending approval' using errcode = 'P0002';
  end if;
  update public.approvals
    set status = case when p_approve then 'approved' else 'rejected' end,
        decided_at = now(), decided_by = (select auth.uid())
    where id = v_id;
end;
$$;

revoke all on function public.request_terms_approval(uuid) from public, anon;
revoke all on function public.decide_terms_approval(uuid, boolean) from public, anon;
grant execute on function public.request_terms_approval(uuid) to authenticated;
grant execute on function public.decide_terms_approval(uuid, boolean) to authenticated;
