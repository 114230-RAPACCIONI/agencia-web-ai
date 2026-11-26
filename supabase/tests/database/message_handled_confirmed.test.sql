begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(8);

insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'adm@t.test', '{}', '{}', '', '', '', '');
update public.profiles set is_admin = true where id = 'aaaaaaaa-0000-0000-0000-000000000001';

insert into public.leads (id, business_name, domain, google_place_id) values
  ('c0000000-0000-0000-0000-000000000001', 'Lead A', 'a.test', 'place-a');
insert into public.conversations (id, lead_id, channel) values
  ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'whatsapp');

-- Se cargan como servicio: el envío real exige una aprobación, que acá no se prueba.
set local session_replication_role = replica;
insert into public.messages (id, conversation_id, direction, status, body, provider, sent_at) values
  ('f0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'outbound', 'sent', 'hola', 'manual', now()),
  ('f0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001', 'outbound', 'sent', 'hola 2', 'manual', now()),
  ('f0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000001', 'inbound', 'received', 'gracias', 'manual', now());
set local session_replication_role = origin;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);

select lives_ok(
  $$update public.messages set handled_at = now() where id = 'f0000000-0000-0000-0000-000000000003'$$,
  'una respuesta se marca como contestada por fuera');
select throws_ok(
  $$update public.messages set handled_at = now() where id = 'f0000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'lo nuestro no se marca como contestado');

select lives_ok(
  $$update public.messages set confirmed_at = now() where id = 'f0000000-0000-0000-0000-000000000001'$$,
  'se confirma que un mensaje salió');
select throws_ok(
  $$update public.messages set status = 'failed' where id = 'f0000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'un mensaje confirmado no pasa a "no salió"');
select throws_ok(
  $$update public.messages set confirmed_at = now() where id = 'f0000000-0000-0000-0000-000000000003'$$,
  '23514', null, 'lo que llega no se confirma');

select lives_ok(
  $$update public.messages set status = 'failed' where id = 'f0000000-0000-0000-0000-000000000002'$$,
  'sin confirmar, se marca que no salió');
select throws_ok(
  $$update public.messages set confirmed_at = now() where id = 'f0000000-0000-0000-0000-000000000002'$$,
  '23514', null, 'lo que no salió no se confirma');
select throws_ok(
  $$update public.messages set status = 'sent' where id = 'f0000000-0000-0000-0000-000000000002'$$,
  '42501', null, 'lo que no salió no vuelve a enviado sin una firma nueva');
reset role;

select * from finish();
rollback;
