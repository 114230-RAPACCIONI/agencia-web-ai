-- Registro de gasto de IA sin exponer service_role en la app.
-- Solo el admin autenticado puede llamarla; el insert directo sigue prohibido.

create or replace function public.record_ai_usage(
  p_lead_id uuid,
  p_purpose text,
  p_model text,
  p_input_tokens integer,
  p_output_tokens integer,
  p_cost_usd numeric
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.ai_usage (lead_id, purpose, model, input_tokens, output_tokens, cost_usd)
  values (
    p_lead_id,
    left(p_purpose, 80),
    left(p_model, 80),
    greatest(coalesce(p_input_tokens, 0), 0),
    greatest(coalesce(p_output_tokens, 0), 0),
    greatest(coalesce(p_cost_usd, 0), 0)
  );
end;
$$;

revoke all on function public.record_ai_usage(uuid, text, text, integer, integer, numeric) from public, anon;
grant execute on function public.record_ai_usage(uuid, text, text, integer, integer, numeric) to authenticated;
