-- Demos, aprobaciones, conversaciones y proyectos.
-- Las aprobaciones se exigen también en la base: aunque falle el código de la app,
-- un mensaje o una demo no pasan a estado "salida" sin una aprobación válida.

create table public.demos (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  status text not null default 'draft' check (status in (
    'draft', 'pending_approval', 'approved', 'published', 'expired', 'revoked'
  )),
  lane text not null default 'template' check (lane in ('template', 'custom')),
  template text,
  content jsonb not null default '{}'::jsonb,
  -- Se guarda solo el hash del token de la URL; el token en claro no vive en la base.
  preview_token_hash text unique check (preview_token_hash is null or preview_token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index demos_lead_idx on public.demos (lead_id);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  channel text not null check (channel in ('email', 'whatsapp', 'other')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lead_id, channel)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  direction text not null check (direction in ('inbound', 'outbound')),
  status text not null default 'draft' check (status in (
    'draft', 'pending_approval', 'queued', 'sent', 'failed', 'received'
  )),
  body text not null,
  body_hash text not null default '',
  provider text,
  provider_message_id text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Idempotencia de webhooks: el mismo id externo no se inserta dos veces.
  constraint messages_provider_id_unique unique (provider, provider_message_id)
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('send_message', 'publish_demo', 'send_quote', 'accept_terms')),
  lead_id uuid not null references public.leads (id) on delete cascade,
  demo_id uuid references public.demos (id) on delete cascade,
  message_id uuid references public.messages (id) on delete cascade,
  -- Hash del contenido exacto aprobado: si el texto cambia después, la aprobación no sirve.
  payload_hash text not null check (payload_hash ~ '^[0-9a-f]{64}$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'expired')),
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users (id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  consumed_at timestamptz,
  check (kind <> 'send_message' or message_id is not null),
  check (kind <> 'publish_demo' or demo_id is not null),
  check (status = 'pending' or decided_at is not null)
);
create index approvals_pending_idx on public.approvals (status, requested_at) where status = 'pending';
create index approvals_message_idx on public.approvals (message_id) where message_id is not null;
create index approvals_demo_idx on public.approvals (demo_id) where demo_id is not null;
create index approvals_lead_idx on public.approvals (lead_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete restrict,
  name text not null check (length(btrim(name)) > 0),
  status text not null default 'proposal' check (status in (
    'proposal', 'in_progress', 'review', 'delivered', 'cancelled'
  )),
  price_amount numeric(12, 2) check (price_amount is null or price_amount >= 0),
  currency char(3) not null default 'ARS' check (currency = upper(currency)),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_lead_idx on public.projects (lead_id);

create trigger demos_set_updated_at before update on public.demos
  for each row execute function private.set_updated_at();
create trigger conversations_set_updated_at before update on public.conversations
  for each row execute function private.set_updated_at();
create trigger messages_set_updated_at before update on public.messages
  for each row execute function private.set_updated_at();
create trigger projects_set_updated_at before update on public.projects
  for each row execute function private.set_updated_at();

-- Una aprobación decidida no cambia de qué trata ni de contenido.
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
create trigger approvals_guard before update on public.approvals
  for each row execute function private.approvals_guard();

-- Consume una aprobación vigente para (kind, referencia, hash). Lanza error si no hay.
create or replace function private.consume_approval(
  p_kind text, p_message_id uuid, p_demo_id uuid, p_hash text
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  select a.id into v_id
  from public.approvals a
  where a.kind = p_kind
    and a.status = 'approved'
    and a.consumed_at is null
    and a.expires_at > now()
    and a.payload_hash = p_hash
    and a.message_id is not distinct from p_message_id
    and a.demo_id is not distinct from p_demo_id
  order by a.decided_at
  limit 1
  for update skip locked;

  if v_id is null then
    raise exception 'no valid approval for % (hash mismatch, expired, consumed or missing)', p_kind
      using errcode = '42501';
  end if;
  update public.approvals set consumed_at = now() where id = v_id;
end;
$$;

-- Mensaje saliente: no puede quedar en cola/enviado sin aprobación y con el envío pausado.
create or replace function private.messages_outbound_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.direction <> 'outbound' or new.status not in ('queued', 'sent') then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status in ('queued', 'sent') then
    if new.body is distinct from old.body then
      raise exception 'cannot edit a queued/sent message' using errcode = '42501';
    end if;
    return new;
  end if;
  if (select s.outreach_paused from public.app_settings s) then
    raise exception 'outreach is paused' using errcode = '42501';
  end if;
  perform private.consume_approval('send_message', new.id, null, new.body_hash);
  return new;
end;
$$;
-- El hash se calcula en BEFORE; la validación corre AFTER para ver el valor final.
create or replace function private.messages_set_hash()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.body_hash = encode(sha256(convert_to(new.body, 'UTF8')), 'hex');
  return new;
end;
$$;
create trigger messages_set_hash before insert or update of body on public.messages
  for each row execute function private.messages_set_hash();

create constraint trigger messages_outbound_guard
  after insert or update on public.messages
  deferrable initially immediate
  for each row execute function private.messages_outbound_guard();

create or replace function private.demos_publish_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    perform private.consume_approval(
      'publish_demo', null, new.id,
      encode(sha256(convert_to(new.content::text, 'UTF8')), 'hex')
    );
    new.published_at = coalesce(new.published_at, now());
  elsif tg_op = 'UPDATE' and old.status = 'published' and new.content is distinct from old.content then
    raise exception 'cannot edit published demo content' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger demos_publish_guard before insert or update on public.demos
  for each row execute function private.demos_publish_guard();

alter table public.demos enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.approvals enable row level security;
alter table public.projects enable row level security;

grant select, insert, update, delete on public.demos, public.conversations,
  public.messages, public.projects to authenticated;
-- Aprobaciones: se crean y se deciden, nunca se borran desde el cliente.
grant select, insert, update on public.approvals to authenticated;

do $$
declare t text;
begin
  foreach t in array array['demos', 'conversations', 'messages', 'projects'] loop
    execute format('create policy %I on public.%I for select to authenticated using ((select private.is_admin()))', t || '_admin_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select private.is_admin()))', t || '_admin_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t || '_admin_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select private.is_admin()))', t || '_admin_delete', t);
  end loop;
end $$;

create policy approvals_admin_select on public.approvals for select to authenticated
  using ((select private.is_admin()));
create policy approvals_admin_insert on public.approvals for insert to authenticated
  with check ((select private.is_admin()) and status = 'pending' and consumed_at is null);
-- Quien decide queda registrado y tiene que ser quien está logueado.
create policy approvals_admin_update on public.approvals for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()) and (decided_by is null or decided_by = (select auth.uid())));
