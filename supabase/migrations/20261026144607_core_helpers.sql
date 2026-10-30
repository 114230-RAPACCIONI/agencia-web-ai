-- Núcleo: helpers, perfiles (allowlist de admin) y ajustes globales.

-- Privilegios explícitos: ni anon ni authenticated reciben nada por defecto en tablas
-- futuras de public. Cada migración hace sus GRANT; RLS filtra filas encima de eso.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Todo usuario nuevo nace sin permisos; promover a admin es una acción manual
-- con service_role o SQL, nunca desde el cliente.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Única fuente de verdad de "es admin". SECURITY DEFINER para poder leer
-- profiles sin depender de sus propias políticas; vive en un esquema no expuesto.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

alter table public.profiles enable row level security;
-- Cada usuario ve solo su fila; nadie escribe desde el cliente (is_admin no es editable).
grant select on public.profiles to authenticated;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

-- Ajustes globales (una sola fila).
create table public.app_settings (
  id boolean primary key default true check (id),
  outreach_paused boolean not null default true,
  monthly_ai_budget_usd numeric(10, 2) not null default 20 check (monthly_ai_budget_usd >= 0),
  updated_at timestamptz not null default now()
);
insert into public.app_settings default values;

create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function private.set_updated_at();

alter table public.app_settings enable row level security;
grant select, update on public.app_settings to authenticated;
create policy app_settings_select_admin on public.app_settings
  for select to authenticated
  using ((select private.is_admin()));
create policy app_settings_update_admin on public.app_settings
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
