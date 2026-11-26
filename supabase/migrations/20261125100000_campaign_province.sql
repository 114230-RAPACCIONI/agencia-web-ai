-- Provincia opcional por campaña (código ISO 3166-2, ej. AR-X): la misma ciudad puede existir en varias provincias.
alter table public.campaigns
  add column province_code text check (province_code is null or province_code ~ '^[A-Z]{2}-[A-Z0-9]{1,3}$');

-- La unicidad pasa a incluir la provincia: «San Martín» de Mendoza y de Buenos Aires son campañas distintas.
alter table public.campaigns drop constraint campaigns_country_code_category_city_key;
create unique index campaigns_scope_unique
  on public.campaigns (country_code, category, city, coalesce(province_code, ''));
