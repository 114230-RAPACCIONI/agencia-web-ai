begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(25);

-- Usuarios de prueba: uno admin, uno sin permisos.
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'adm@t.test', '{}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'usr@t.test', '{}', '{}', '', '', '', '');
update public.profiles set is_admin = true where id = 'aaaaaaaa-0000-0000-0000-000000000001';

select is((select is_admin from public.profiles where id = 'bbbbbbbb-0000-0000-0000-000000000002'),
  false, 'usuario nuevo nace sin admin');

-- Datos base (como postgres, saltea RLS).
insert into public.leads (id, business_name, domain, google_place_id) values
  ('c0000000-0000-0000-0000-000000000001', 'Lead A', 'a.test', 'place-a');
insert into public.conversations (id, lead_id, channel) values
  ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'email');

-- ===== anon =====
set local role anon;
select throws_ok($$select 1 from public.leads$$, '42501', null, 'anon no puede leer leads');
select throws_ok($$select 1 from public.suppression_list$$, '42501', null, 'anon no puede leer bajas');
reset role;

-- ===== usuario autenticado sin admin =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*)::int from public.leads), 0, 'no-admin ve 0 leads');
select throws_ok(
  $$insert into public.leads (business_name) values ('hack')$$,
  '42501', null, 'no-admin no inserta leads');
select is((select count(*)::int from public.profiles), 1, 'no-admin ve solo su perfil');
select throws_ok(
  $$update public.profiles set is_admin = true where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  '42501', null, 'no-admin no se puede auto-promover');
select throws_ok($$delete from public.audit_events$$, '42501', null, 'no-admin no borra auditoría');
reset role;

-- ===== admin =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
select ok(exists (select 1 from public.leads where id = 'c0000000-0000-0000-0000-000000000001'), 'admin ve leads');
select lives_ok($$insert into public.leads (business_name) values ('Lead B')$$, 'admin inserta leads');
select throws_ok(
  $$insert into public.leads (business_name, domain) values ('Dup', 'a.test')$$,
  '23505', null, 'dominio duplicado rechazado');
select throws_ok(
  $$insert into public.leads (business_name, google_place_id) values ('Dup2', 'place-a')$$,
  '23505', null, 'place_id duplicado rechazado (mismo país)');
select throws_ok(
  $$insert into public.audit_events (actor_id, action, entity_type) values ('bbbbbbbb-0000-0000-0000-000000000002', 'x', 'y')$$,
  '42501', null, 'admin no puede auditar a nombre de otro');
select lives_ok(
  $$insert into public.audit_events (actor_id, action, entity_type) values ('aaaaaaaa-0000-0000-0000-000000000001', 'lead.create', 'lead')$$,
  'admin audita a su nombre');
select throws_ok($$update public.audit_events set action = 'z'$$, '42501', null, 'auditoría no se edita');
select throws_ok($$delete from public.suppression_list$$, '42501', null, 'bajas no se borran desde el cliente');
select throws_ok($$insert into public.ai_usage (purpose, model) values ('x', 'y')$$, '42501', null, 'ai_usage no se escribe desde el cliente');

-- Incluso con service_role/postgres la auditoría es append-only (trigger).
reset role;
select throws_ok($$update public.audit_events set action = 'z'$$, '42501', 'audit_events is append-only', 'trigger: auditoría no se edita ni con rol privilegiado');

-- ===== aprobaciones obligatorias =====
insert into public.messages (id, conversation_id, direction, status, body) values
  ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'outbound', 'draft', 'Hola, te armé una demo.');

-- Envío pausado por defecto.
select throws_ok(
  $$update public.messages set status = 'queued' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '42501', 'outreach is paused', 'no se encola con el envío pausado');

update public.app_settings set outreach_paused = false;

select throws_ok(
  $$update public.messages set status = 'queued' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'no se encola sin aprobación');

-- Aprobación para otro contenido no sirve.
insert into public.approvals (kind, lead_id, message_id, payload_hash, status, decided_at, decided_by)
values ('send_message', 'c0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001',
  repeat('0', 64), 'approved', now(), 'aaaaaaaa-0000-0000-0000-000000000001');
select throws_ok(
  $$update public.messages set status = 'queued' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'aprobación con hash distinto no sirve');

-- Aprobación del contenido exacto.
insert into public.approvals (kind, lead_id, message_id, payload_hash, status, decided_at, decided_by)
select 'send_message', 'c0000000-0000-0000-0000-000000000001', id, body_hash, 'approved', now(),
  'aaaaaaaa-0000-0000-0000-000000000001'
from public.messages where id = 'e0000000-0000-0000-0000-000000000001';
select lives_ok(
  $$update public.messages set status = 'queued' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  'con aprobación válida se encola');
select throws_ok(
  $$update public.messages set body = 'otro texto' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'mensaje en cola no se edita');
select is((select count(*)::int from public.approvals where message_id = 'e0000000-0000-0000-0000-000000000001' and consumed_at is not null), 1, 'la aprobación se consumió una sola vez');

-- Idempotencia de webhooks.
insert into public.messages (conversation_id, direction, status, body, provider, provider_message_id)
values ('d0000000-0000-0000-0000-000000000001', 'inbound', 'received', 'respuesta', 'resend', 'ext-1');
select throws_ok(
  $$insert into public.messages (conversation_id, direction, status, body, provider, provider_message_id)
    values ('d0000000-0000-0000-0000-000000000001', 'inbound', 'received', 'respuesta', 'resend', 'ext-1')$$,
  '23505', null, 'mismo provider_message_id rechazado');

select * from finish();
rollback;
