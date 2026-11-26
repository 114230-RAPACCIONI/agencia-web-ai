begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(12);

-- ===== leads: GERS id de Overture (ids y nombres de prueba: la base local puede tener datos reales) =====
insert into public.leads (id, business_name, overture_id, lat, lon, source, source_record) values
  ('d0000000-0000-0000-0000-000000000001', 'Café Overture', 'test0000-0000-0000-0000-000000000001', -31.97, -64.56, 'overture',
   '{"provider":"overture","release":"2026-11-18.0","sources":[{"dataset":"meta","license":"CDLA-Permissive-2.0"}]}');

select throws_ok(
  $$insert into public.leads (business_name, overture_id) values ('Otro', 'test0000-0000-0000-0000-000000000001')$$,
  '23505', null, 'el GERS id es único por país (reimportar no duplica)');
select lives_ok(
  $$insert into public.leads (business_name, overture_id, country_code) values ('Otro país', 'test0000-0000-0000-0000-000000000001', 'UY')$$,
  'el mismo id en otro país no choca');
select throws_ok(
  $$insert into public.leads (business_name, overture_id) values ('Malo', 'x''; drop table leads; --')$$,
  '23514', null, 'el GERS id tiene formato acotado');

-- ===== coordenadas =====
select throws_ok(
  $$insert into public.leads (business_name, lat) values ('Solo lat', -31.9)$$,
  '23514', null, 'lat y lon van juntas');
select throws_ok(
  $$insert into public.leads (business_name, lat, lon) values ('Fuera de rango', -91, 10)$$,
  '23514', null, 'lat dentro de rango');

-- ===== procedencia =====
select throws_ok(
  $$insert into public.leads (business_name, source_record) values ('Array', '[1,2]')$$,
  '23514', null, 'source_record debe ser un objeto');
select is(
  (select source_record->'sources'->0->>'license' from public.leads where id = 'd0000000-0000-0000-0000-000000000001'),
  'CDLA-Permissive-2.0', 'la licencia por fuente queda guardada');

-- ===== vocabulario y observaciones del detector =====
select is((select count(*)::int from public.signal_codes where code in ('old_site_score', 'old_site_signal')), 2, 'señales de web vieja en el vocabulario');
select lives_ok(
  $$insert into public.observations (lead_id, signal_code, value_num, confidence, evidence_url)
    values ('d0000000-0000-0000-0000-000000000001', 'old_site_score', 45, 'verified', 'http://viejo.test/');
    insert into public.observations (lead_id, signal_code, value_text, confidence, evidence_url)
    values ('d0000000-0000-0000-0000-000000000001', 'old_site_signal', 'no_viewport: Sin viewport.', 'verified', 'http://viejo.test/')$$,
  'se guardan puntaje y señal con evidencia');

-- ===== campañas y corridas =====
insert into public.campaigns (id, name, category, city) values ('e0000000-0000-0000-0000-000000000001', 'Prueba Etapa B', 'cafeteria', 'Ciudad de Prueba Etapa B');
select is((select daily_site_audits::int from public.campaigns where id = 'e0000000-0000-0000-0000-000000000001'), 0, 'la revisión de webs arranca apagada');
select throws_ok(
  $$update public.campaigns set daily_site_audits = 51 where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'tope de revisiones por corrida');
insert into public.automation_runs (campaign_id) values ('e0000000-0000-0000-0000-000000000001');
select is((select audited from public.automation_runs where campaign_id = 'e0000000-0000-0000-0000-000000000001'), 0, 'la corrida registra webs revisadas (0 por defecto)');

select * from finish();
rollback;
