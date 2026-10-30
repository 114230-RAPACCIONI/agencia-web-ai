-- design_spec es un objeto JSON o null; un escalar o array rompería la concatenación del hash de aprobación.
alter table public.demos
  add constraint demos_design_spec_object check (design_spec is null or jsonb_typeof(design_spec) = 'object');
