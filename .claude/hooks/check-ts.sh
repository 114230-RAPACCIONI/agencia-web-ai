#!/bin/bash
# PostToolUse (Edit|Write): eslint --fix sobre el archivo y tsc --noEmit.
f=$(jq -r '.tool_input.file_path // empty')
case "$f" in *.ts|*.tsx) ;; *) exit 0 ;; esac
[ -f "$f" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
out=$(npx eslint --fix "$f" 2>&1) || { echo "$out" | head -30 >&2; exit 2; }
out=$(npx tsc --noEmit 2>&1) || { echo "$out" | head -30 >&2; exit 2; }
exit 0
