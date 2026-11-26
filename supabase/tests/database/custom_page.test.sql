begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(11);

insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'adm@t.test', '{}', '{}', '', '', '', '');
update public.profiles set is_admin = true where id = 'aaaaaaaa-0000-0000-0000-000000000001';

insert into public.leads (id, business_name, domain, google_place_id) values
  ('c0000000-0000-0000-0000-000000000001', 'Lead A', 'a.test', 'place-a'),
  ('c0000000-0000-0000-0000-000000000002', 'Lead B', 'b.test', 'place-b');
insert into public.demos (id, lead_id, lane, template, content) values
  ('e0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'custom', null,
   '{"reviewed": true, "businessName": "A"}'),
  ('e0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000002', 'custom', null,
   '{"reviewed": true, "businessName": "B"}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);

select throws_ok(
  $$select public.request_demo_approval('e0000000-0000-0000-0000-000000000001')$$,
  '22023', 'demo has no design', 'sin página a medida no se pide aprobación');

select throws_ok(
  $$update public.demos set custom_page = 'Lumbre V1' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'la clave de la página tiene formato fijo');

select lives_ok(
  $$update public.demos set custom_page = 'lumbre-v1' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  'se asigna una página');

select throws_ok(
  $$update public.demos set custom_page = 'lumbre-v1' where id = 'e0000000-0000-0000-0000-000000000002'$$,
  '23505', null, 'una página es de una sola demo');

select lives_ok(
  $$select public.request_demo_approval('e0000000-0000-0000-0000-000000000001')$$,
  'con página asignada se pide aprobación');
select lives_ok(
  $$select public.decide_demo_approval('e0000000-0000-0000-0000-000000000001', true)$$,
  'se aprueba');

-- Cambiar la página después de aprobar invalida la aprobación: cubre esa versión exacta.
update public.demos set custom_page = 'lumbre-v2' where id = 'e0000000-0000-0000-0000-000000000001';
select throws_ok(
  $$update public.demos set status = 'published' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'otra versión de la página no se publica con la aprobación vieja');

update public.demos set custom_page = 'lumbre-v1' where id = 'e0000000-0000-0000-0000-000000000001';
select lives_ok(
  $$update public.demos set status = 'published',
      preview_token_hash = encode(sha256(convert_to('token-a-medida-0123456789abcdef', 'UTF8')), 'hex'),
      expires_at = now() + interval '1 day'
    where id = 'e0000000-0000-0000-0000-000000000001'$$,
  'la versión aprobada se publica');

select throws_ok(
  $$update public.demos set custom_page = 'lumbre-v2' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'publicada, la página no se cambia');
reset role;

set local role anon;
select is(
  public.get_published_demo('token-a-medida-0123456789abcdef') ->> 'custom_page',
  'lumbre-v1', 'la demo pública devuelve su página');
reset role;

select is(
  (select payload_hash from public.approvals where demo_id = 'e0000000-0000-0000-0000-000000000001'),
  encode(sha256(convert_to('{"reviewed": true, "businessName": "A"}'::jsonb::text || 'page:lumbre-v1', 'UTF8')), 'hex'),
  'el hash de la aprobación incluye la página');

select * from finish();
rollback;
