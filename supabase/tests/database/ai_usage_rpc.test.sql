begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(5);

insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'adm@t.test', '{}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'usr@t.test', '{}', '{}', '', '', '', '');
update public.profiles set is_admin = true where id = 'aaaaaaaa-0000-0000-0000-000000000001';

-- anon: sin acceso a la función.
set local role anon;
select throws_ok(
  $$select public.record_ai_usage(null, 'x', 'm', 1, 1, 0.01)$$,
  '42501', null, 'anon no registra gasto');
reset role;

-- usuario sin admin: la función lo rechaza.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  $$select public.record_ai_usage(null, 'x', 'm', 1, 1, 0.01)$$,
  '42501', 'not allowed', 'no-admin no registra gasto');
reset role;

-- admin: registra, y el insert directo sigue prohibido.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$select public.record_ai_usage(null, 'demo_copy_test', 'm', 100, 50, 0.002)$$,
  'admin registra gasto');
select is(
  (select sum(cost_usd)::numeric from public.ai_usage where purpose = 'demo_copy_test'),
  0.002, 'el gasto queda registrado');
select throws_ok(
  $$insert into public.ai_usage (purpose, model) values ('x', 'y')$$,
  '42501', null, 'insert directo sigue prohibido');

select * from finish();
rollback;
