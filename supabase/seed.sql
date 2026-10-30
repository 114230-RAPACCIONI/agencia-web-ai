-- Datos SOLO para desarrollo local. Todo es ficticio: nada de negocios ni contactos reales.
-- Admin local: admin@local.test / local-admin-pass (no existe fuera de tu máquina).

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated', 'admin@local.test',
  extensions.crypt('local-admin-pass', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(),
  '', '', '', ''
);

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(), '11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'email',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"admin@local.test","email_verified":true}',
  now(), now(), now()
);

update public.profiles set is_admin = true where id = '11111111-1111-1111-1111-111111111111';

insert into public.leads (business_name, category, country_code, region, city, has_website, source, status, score) values
  ('Ficticio - Panadería La Espiga', 'panadería', 'AR', 'Córdoba', 'Córdoba', false, 'seed', 'new', null),
  ('Ficticio - Taller Mecánico Rivas', 'taller mecánico', 'AR', 'Santa Fe', 'Rosario', false, 'seed', 'validated', 72),
  ('Ficticio - Peluquería Nube', 'peluquería', 'AR', 'Buenos Aires', 'La Plata', false, 'seed', 'demo_ready', 85);
