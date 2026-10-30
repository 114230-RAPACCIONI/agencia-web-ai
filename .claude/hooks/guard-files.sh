#!/bin/bash
# PreToolUse (Edit|Write): bloquea .env*, package-lock.json y migraciones existentes.
f=$(jq -r '.tool_input.file_path // empty')
[ -z "$f" ] && exit 0
b=$(basename "$f")
deny() { echo "Bloqueado: $1" >&2; exit 2; }
case "$b" in
  .env.example) ;;
  .env|.env.*) deny "$b puede contener claves. Editalo a mano." ;;
  package-lock.json) deny "package-lock.json se regenera con npm, no a mano." ;;
esac
case "$f" in
  */supabase/migrations/*) [ -e "$f" ] && deny "migración existente; creá una migración nueva en supabase/migrations/." ;;
esac
exit 0
