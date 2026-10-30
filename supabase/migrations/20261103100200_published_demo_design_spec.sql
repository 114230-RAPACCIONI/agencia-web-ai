-- La lectura pública también entrega la dirección de arte (null en demos con plantilla).
create or replace function public.get_published_demo(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('template', d.template, 'content', d.content, 'design_spec', d.design_spec)
  from public.demos d
  where length(p_token) between 20 and 100
    and d.status = 'published'
    and d.preview_token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and (d.expires_at is null or d.expires_at > now())
  limit 1;
$$;
