begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(16);

insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'adm@t.test', '{}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'usr@t.test', '{}', '{}', '', '', '', '');
update public.profiles set is_admin = true where id = 'aaaaaaaa-0000-0000-0000-000000000001';

insert into public.leads (id, business_name, domain, google_place_id) values
  ('c0000000-0000-0000-0000-000000000001', 'Lead A', 'a.test', 'place-a');
insert into public.demos (id, lead_id, template, content) values
  ('e0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'taller',
   '{"reviewed": false, "businessName": "A"}'),
  ('e0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'taller',
   '{"reviewed": true, "businessName": "B"}');

-- ===== admin =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);

select throws_ok(
  $$select public.request_demo_approval('e0000000-0000-0000-0000-000000000001')$$,
  '22023', 'content not reviewed', 'no se pide aprobación de contenido sin revisar');

select lives_ok(
  $$select public.request_demo_approval('e0000000-0000-0000-0000-000000000002')$$,
  'se pide aprobación de contenido revisado');
select is((select status from public.demos where id = 'e0000000-0000-0000-0000-000000000002'),
  'pending_approval', 'la demo queda esperando aprobación');

select throws_ok(
  $$update public.demos set status = 'published' where id = 'e0000000-0000-0000-0000-000000000002'$$,
  '42501', null, 'no se publica con la aprobación pendiente');

select lives_ok(
  $$select public.decide_demo_approval('e0000000-0000-0000-0000-000000000002', true)$$,
  'se aprueba');
select is((select decided_by from public.approvals where demo_id = 'e0000000-0000-0000-0000-000000000002'),
  'aaaaaaaa-0000-0000-0000-000000000001'::uuid, 'queda registrado quién aprobó');

select lives_ok(
  $$update public.demos set status = 'published',
      preview_token_hash = encode(sha256(convert_to('token-de-prueba-0123456789abcdef', 'UTF8')), 'hex'),
      expires_at = now() + interval '1 day'
    where id = 'e0000000-0000-0000-0000-000000000002'$$,
  'se publica con la aprobación vigente');
reset role;

-- ===== público (anon) =====
set local role anon;
select is(
  (select public.get_published_demo('token-de-prueba-0123456789abcdef') -> 'content' ->> 'businessName'),
  'B', 'anon lee la demo publicada con el token correcto');
select is(public.get_published_demo('otro-token-incorrecto-0123456789'), null,
  'token incorrecto no devuelve nada');
select throws_ok($$select 1 from public.demos$$, '42501', null, 'anon no lee la tabla demos');
select lives_ok($$select public.record_demo_view('token-de-prueba-0123456789abcdef')$$, 'anon registra una visita');
select lives_ok($$select public.record_demo_view('otro-token-incorrecto-0123456789')$$, 'token incorrecto no falla');
reset role;
select is((select view_count from public.demos where id = 'e0000000-0000-0000-0000-000000000002'), 1,
  'solo cuenta la visita con token correcto');
select ok((select first_viewed_at is not null from public.demos where id = 'e0000000-0000-0000-0000-000000000002'),
  'guarda la fecha de la primera visita');

-- Vencida o revocada: deja de ser pública.
update public.demos set expires_at = now() - interval '1 minute'
  where id = 'e0000000-0000-0000-0000-000000000002';
select is(public.get_published_demo('token-de-prueba-0123456789abcdef'), null, 'demo vencida no es pública');

update public.demos set expires_at = now() + interval '1 day', status = 'revoked'
  where id = 'e0000000-0000-0000-0000-000000000002';
select is(public.get_published_demo('token-de-prueba-0123456789abcdef'), null, 'demo revocada no es pública');

select * from finish();
rollback;
