-- Respuestas contestadas por fuera del panel y confirmación de que un mensaje salió.

-- handled_at: el prospecto escribió y se le contestó por otro lado (teléfono, WhatsApp directo).
-- Solo tiene sentido en lo que llega: lo nuestro ya cuenta como respuesta al salir.
alter table public.messages add column handled_at timestamptz
  constraint messages_handled_inbound check (handled_at is null or direction = 'inbound');

-- confirmed_at: al mandar se abre la app y el mensaje queda "sent"; esto registra que de verdad salió.
-- Un mensaje confirmado no puede pasar a "failed" (no salió): la base lo impide, no solo la pantalla.
alter table public.messages add column confirmed_at timestamptz
  constraint messages_confirmed_sent check (confirmed_at is null or (direction = 'outbound' and status = 'sent'));

-- Lo mandado antes de esta migración se da por salido.
update public.messages set confirmed_at = coalesce(sent_at, created_at)
  where direction = 'outbound' and status = 'sent';

create index messages_unconfirmed_idx on public.messages (sent_at)
  where direction = 'outbound' and status = 'sent' and confirmed_at is null;
