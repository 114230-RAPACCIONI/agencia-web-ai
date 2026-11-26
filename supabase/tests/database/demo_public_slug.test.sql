begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(9);

insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'adm@t.test', '{}', '{}', '', '', '', '');
update public.profiles set is_admin = true where id = 'aaaaaaaa-0000-0000-0000-000000000001';

insert into public.leads (id, business_name, domain, google_place_id) values
  ('c0000000-0000-0000-0000-000000000001', 'Lead A', 'a.test', 'place-a');

-- Publicadas sin pasar por la firma: eso lo prueba rls_and_approvals.
set local session_replication_role = replica;
insert into public.demos (id, lead_id, status, template, content, public_slug, expires_at) values
  ('e0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'published', 'hotel', '{}', 'AAAAAAAAAAAAAAAAAAAAAA', now() + interval '1 day'),
  ('e0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'published', 'hotel', '{}', 'BBBBBBBBBBBBBBBBBBBBBB', now() - interval '1 day');
set local session_replication_role = origin;

select throws_ok(
  $$update public.demos set public_slug = null where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'una demo publicada siempre tiene link');
select throws_ok(
  $$update public.demos set public_slug = 'corto' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'el link tiene 22 caracteres base64url');

set local role anon;
select lives_ok($$select public.record_demo_view_slug('AAAAAAAAAAAAAAAAAAAAAA')$$, 'cualquiera cuenta una visita');
select lives_ok($$select public.record_demo_view_slug('BBBBBBBBBBBBBBBBBBBBBB')$$, 'una vencida no falla');
select lives_ok($$select public.record_demo_view_slug('x'' or 1=1 --')$$, 'un slug raro no falla');
reset role;

select is(
  (select view_count from public.demos where id = 'e0000000-0000-0000-0000-000000000001'), 1,
  'la visita a la vigente se cuenta');
select is(
  (select view_count from public.demos where id = 'e0000000-0000-0000-0000-000000000002'), 0,
  'la vencida no suma visitas');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$update public.demos set live_slug = 'AAAAAAAAAAAAAAAAAAAAAA' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'el panel no marca una demo como subida');
reset role;

set local role service_role;
select lives_ok(
  $$update public.demos set live_slug = 'AAAAAAAAAAAAAAAAAAAAAA' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  'el comando de subida sí');
reset role;

select * from finish();
rollback;
