-- Piloto automático, fase 5: seguimientos. Un seguimiento es un mensaje saliente más, marcado con su número (1 o 2).
-- Pasa por la misma aprobación humana que el primer contacto; el tope de 2 y la unicidad los garantiza la base.
alter table public.messages
  add column followup_number smallint check (followup_number is null or followup_number in (1, 2));

-- Idempotencia: el cron puede correr dos veces y no duplica el mismo seguimiento.
create unique index messages_followup_unique on public.messages (conversation_id, followup_number)
  where followup_number is not null;
