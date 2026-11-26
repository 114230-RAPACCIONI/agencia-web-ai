begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(11);

-- Usuarios de prueba: uno admin, uno sin permisos.
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'adm@t.test', '{}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'usr@t.test', '{}', '{}', '', '', '', '');
update public.profiles set is_admin = true where id = 'aaaaaaaa-0000-0000-0000-000000000001';

-- Lead base (como postgres, saltea RLS).
insert into public.leads (id, business_name, domain) values
  ('c0000000-0000-0000-0000-000000000009', 'Negocio Obs', 'obs.test');

-- ===== vocabulario y forma de la fila (como postgres) =====
select throws_ok(
  $$insert into public.observations (lead_id, signal_code, value_bool, confidence)
    values ('c0000000-0000-0000-0000-000000000009', 'no_existe', true, 'verified')$$,
  '23503', null, 'señal fuera del vocabulario rechazada por FK');
select throws_ok(
  $$insert into public.observations (lead_id, signal_code, value_bool, value_num, confidence)
    values ('c0000000-0000-0000-0000-000000000009', 'https', true, 10, 'verified')$$,
  '23514', null, 'exactamente un valor por fila');
select throws_ok(
  $$insert into public.observations (lead_id, signal_code, confidence)
    values ('c0000000-0000-0000-0000-000000000009', 'https', 'verified')$$,
  '23514', null, 'la fila necesita un valor');
select throws_ok(
  $$insert into public.observations (lead_id, signal_code, value_bool, confidence)
    values ('c0000000-0000-0000-0000-000000000009', 'https', true, 'invalid')$$,
  '23514', null, 'invalid no es una confianza guardable');

-- ===== admin =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.observations (lead_id, signal_code, value_bool, confidence, evidence_url)
    values ('c0000000-0000-0000-0000-000000000009', 'https', false, 'verified', 'https://obs.test/')$$,
  'admin inserta observación');
-- Filtrado por el lead de prueba: la base local puede tener observaciones reales.
select is((select count(*)::int from public.observations where lead_id = 'c0000000-0000-0000-0000-000000000009'), 1, 'admin lee observaciones');
select is((select count(*)::int from public.signal_codes where code = 'https'), 1, 'admin ve el vocabulario');
select throws_ok(
  $$insert into public.signal_codes (code, label, value_kind) values ('nueva', 'Nueva', 'bool')$$,
  '42501', null, 'el vocabulario no se edita desde el cliente');

-- ===== usuario sin admin =====
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*)::int from public.observations), 0, 'no-admin no ve observaciones');
select is((select count(*)::int from public.signal_codes), 0, 'no-admin no ve el vocabulario');
select throws_ok(
  $$insert into public.observations (lead_id, signal_code, value_bool, confidence)
    values ('c0000000-0000-0000-0000-000000000009', 'https', true, 'verified')$$,
  '42501', null, 'no-admin no inserta observaciones');

select * from finish();
rollback;
