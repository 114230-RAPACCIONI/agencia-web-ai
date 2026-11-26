"use client";

import { useState, useTransition, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ApprovalRow } from "@/lib/ui/approvals";
import { cn } from "@/lib/utils";
import { hoyAction } from "../_hoy/actions";
import { sendMessage } from "../demos/[id]/outreach-actions";
import { SentCheck } from "../demos/[id]/outreach-panel";
import { RowBody } from "./row";

type Sent = { row: ApprovalRow; href?: string };

/**
 * Los mensajes firmados se mandan de a uno. Lo recién mandado queda a la vista con el botón para abrir
 * la app aunque la lista se refresque y la fila ya no venga.
 * Lo mandado sin confirmar pide el "¿Salió?".
 */
export function SendList({ rows, paused, empty }: { rows: readonly ApprovalRow[]; paused: boolean; empty: ReactNode }) {
  const [sent, setSent] = useState<Record<string, Sent>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();

  const kept = Object.values(sent)
    .map((s) => s.row)
    .filter((r) => !rows.some((x) => x.id === r.id));
  const list = [...kept, ...rows];
  if (!list.length) return empty;

  // Confirmado o no, la fila sigue a la vista con el resultado aunque la lista ya no la traiga.
  const keep = (r: ApprovalRow) => setSent((s) => ({ ...s, [r.id]: { ...s[r.id], row: { ...r, unconfirmed: true } } }));

  function send(r: ApprovalRow) {
    if (!r.demoId) return;
    const demoId = r.demoId;
    setBusy(r.id);
    start(async () => {
      const res = await sendMessage(demoId, r.id);
      if (res?.href) setSent((s) => ({ ...s, [r.id]: { row: r, href: res.href! } }));
      else setErrors((e) => ({ ...e, [r.id]: res?.error ?? "No se pudo mandar." }));
      setBusy(null);
    });
  }

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-frame border border-line bg-surface">
      {list.map((r) => {
        const done = sent[r.id];
        const channel = r.channel === "whatsapp" ? "WhatsApp" : "mail";
        return (
          <li key={r.id} className="pl-4">
            <RowBody row={r}>
              {done?.href || r.unconfirmed ? (
                <div className="grid gap-2 text-sm">
                  {done?.href && (
                    <div className="grid gap-1">
                      <a
                        href={done.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-toldo underline underline-offset-3"
                      >
                        Abrir y mandar ahora <ExternalLink className="size-4" aria-hidden />
                      </a>
                      <span className="text-ink-2">Quedó como enviado. Si cerrás esta pantalla sin abrirlo, marcá abajo que no salió.</span>
                    </div>
                  )}
                  <SentCheck messageId={r.messageId ?? r.id} name={r.name} onDone={() => keep(r)} />
                </div>
              ) : (
                <div className="grid justify-items-start gap-1.5">
                  <Button type="button" variant="firma" disabled={paused || !!r.offline || busy !== null} onClick={() => send(r)}>
                    {busy === r.id ? "Preparando…" : `Mandar por ${channel}`}
                  </Button>
                  {r.offline && <p className="text-sm text-ink-2">{r.offline}</p>}
                  {errors[r.id] && (
                    <p role="alert" className="text-sm font-semibold text-danger">
                      {errors[r.id]}
                    </p>
                  )}
                </div>
              )}
            </RowBody>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Condiciones para firmar de a una, con la misma acción que Hoy (verifica cómo quedó). Lo decidido
 * queda a la vista con su resultado aunque la lista se refresque y la fila ya no venga.
 */
export function TermsList({ rows, empty }: { rows: readonly ApprovalRow[]; empty: ReactNode }) {
  const [results, setResults] = useState<Record<string, { row: ApprovalRow; done?: string; error?: string }>>({});
  const [busy, setBusy] = useState<{ id: string; op: string } | null>(null);
  const [, start] = useTransition();

  const kept = Object.values(results)
    .filter((r) => r.done)
    .map((r) => r.row)
    .filter((r) => !rows.some((x) => x.id === r.id));

  function decide(r: ApprovalRow, op: "sign_terms" | "reject_terms") {
    if (!r.projectId) return;
    const form = new FormData();
    form.set("op", op);
    form.set("id", r.projectId);
    form.set("lead", r.leadId);
    setBusy({ id: r.id, op });
    start(async () => {
      const res = await hoyAction(null, form);
      setResults((s) => ({ ...s, [r.id]: { row: r, done: res?.error ? undefined : res?.done, error: res?.error } }));
      setBusy(null);
    });
  }

  const list = [...kept, ...rows];
  if (!list.length) return empty;

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-frame border border-line bg-surface">
      {list.map((r) => {
        const res = results[r.id];
        return (
          <li key={r.id} className={cn("pl-4", res?.done && "bg-sunk")}>
            <RowBody row={r}>
              {res?.done ? (
                <p role="status" className="text-sm font-semibold">
                  {res.done}
                </p>
              ) : (
                <div className="grid gap-1.5">
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="firma" disabled={busy !== null} onClick={() => decide(r, "sign_terms")}>
                      {busy?.id === r.id && busy.op === "sign_terms" ? "Un momento…" : "Firmar"}
                      <span className="sr-only">{` las condiciones de ${r.name}`}</span>
                    </Button>
                    <Button type="button" variant="outline" disabled={busy !== null} onClick={() => decide(r, "reject_terms")}>
                      {busy?.id === r.id && busy.op === "reject_terms" ? "Un momento…" : "Rechazar"}
                      <span className="sr-only">{` las condiciones de ${r.name}`}</span>
                    </Button>
                  </div>
                  {res?.error && (
                    <p role="alert" className="text-sm font-semibold text-danger">
                      {res.error}
                    </p>
                  )}
                </div>
              )}
            </RowBody>
          </li>
        );
      })}
    </ul>
  );
}
