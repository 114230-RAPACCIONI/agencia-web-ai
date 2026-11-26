-- Demos en el sitio estático (Cloudflare Pages): cada demo publicada tiene un link fijo, `/<public_slug>/`.
-- `live_slug` es el link que está subido ahora. Lo escribe solo el comando de subida (rol de servicio):
-- la demo está en la web cuando live_slug = public_slug. Una revocada o vencida sigue online hasta la próxima subida.
alter table public.demos
  add column public_slug text
    constraint demos_public_slug_format check (public_slug is null or public_slug ~ '^[A-Za-z0-9_-]{22}$'),
  add column live_slug text
    constraint demos_live_slug_format check (live_slug is null or live_slug ~ '^[A-Za-z0-9_-]{22}$');

create unique index demos_public_slug_unique on public.demos (public_slug) where public_slug is not null;

-- 16 bytes al azar en base64url, sin relleno: 22 caracteres, el mismo formato que arma el panel.
update public.demos
  set public_slug = rtrim(translate(encode(extensions.gen_random_bytes(16), 'base64'), '+/', '-_'), '=')
  where status = 'published' and public_slug is null;

alter table public.demos
  add constraint demos_published_has_slug check (status <> 'published' or public_slug is not null);

-- Igual que en 20261125110000_demo_custom_page.sql, más el link: si al publicar no viene uno, lo pone la base.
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
    new.public_slug = coalesce(new.public_slug, rtrim(translate(encode(extensions.gen_random_bytes(16), 'base64'), '+/', '-_'), '='));
  elsif tg_op = 'UPDATE' and old.status = 'published'
    and (new.content is distinct from old.content
      or new.design_spec is distinct from old.design_spec
      or new.custom_page is distinct from old.custom_page) then
    raise exception 'cannot edit published demo content' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.demos_live_slug_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.live_slug is distinct from old.live_slug and current_user not in ('service_role', 'postgres') then
    raise exception 'live_slug is written by the site deploy only' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger demos_live_slug_guard
  before update of live_slug on public.demos
  for each row execute function private.demos_live_slug_guard();

-- Visita contada desde la página estática. Sin IP ni datos del visitante, como record_demo_view.
create or replace function public.record_demo_view_slug(p_slug text)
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
    where p_slug ~ '^[A-Za-z0-9_-]{22}$'
      and d.status = 'published'
      and d.public_slug = p_slug
      and (d.expires_at is null or d.expires_at > now());
$$;

revoke all on function public.record_demo_view_slug(text) from public;
grant execute on function public.record_demo_view_slug(text) to anon, authenticated;
