"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { ExternalLink, TriangleAlert } from "lucide-react";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { LINK_MARK } from "@/lib/outreach/message";
import { confirmSent, markNotSent, type OutreachState } from "./outreach-actions";

type Op = "draft" | "request" | "save" | "approve" | "reject" | "send";
type Run = () => Promise<OutreachState>;
type PanelState = { error?: string; href?: string; saved?: boolean } | null;

/** El texto del mensaje con la marca del link a la vista. */
export function MessageBody({ body, muted = false }: { body: string; muted?: boolean }) {
  return (
    <p className={muted ? "text-sm leading-relaxed whitespace-pre-wrap text-ink-2" : "text-[15px] leading-relaxed whitespace-pre-wrap"}>
      {body.split(LINK_MARK).map((part, i) => (
        <span key={i}>
          {i > 0 && <span className="rounded-[4px] bg-sunk px-1.5 py-0.5 text-[13px] font-semibold text-toldo">link a la demo</span>}
          {part}
        </span>
      ))}
    </p>
  );
}

function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-2 rounded-control bg-sunk px-3 py-2.5 text-[13px] text-ink-2">
      <TriangleAlert className="mt-px size-4 shrink-0 text-ink" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

function SentLink({ href }: { href: string }) {
  return (
    <p className="text-sm">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-toldo underline underline-offset-3"
      >
        Abrir y mandar ahora <ExternalLink className="size-4" aria-hidden />
      </a>
      <span className="block text-ink-2">Ya quedó como enviado. Si cerrás esta pantalla sin abrirlo, el link se pierde y hay que redactar otro mensaje.</span>
    </p>
  );
}

function Theirs({ reply }: { reply: { body: string; when: string } }) {
  return (
    <div className="tone-resp grid gap-1 rounded-frame rounded-tl-[3px] bg-(--tone-bg) px-3.5 py-2.5">
      <p className="text-xs font-semibold text-ink-2">Respondió {reply.when}</p>
      <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{reply.body}</p>
    </div>
  );
}

export type ChannelMessage = {
  id: string;
  status: string;
  body: string;
  sentText: string;
  /** Marcado como enviado al abrir la app, sin confirmar que salió. */
  unconfirmed?: boolean;
};

/**
 * Un canal de envío (WhatsApp o email) con su último mensaje. Todas las acciones pasan por un solo
 * estado: el panel queda montado mientras la demo está publicada, así el "Abrir y mandar ahora" sigue
 * a la vista después de que el mensaje pasa a enviado.
 */
export function ChannelPanel({
  label,
  to,
  missing,
  leadHref,
  message,
  reply,
  approval,
  paused,
  offline = null,
  primary,
  actions,
}: {
  label: string;
  /** Teléfono o email del prospecto; null si no hay. */
  to: string | null;
  missing: string;
  leadHref: string;
  message: ChannelMessage | null;
  /** Lo que contestó después del último mensaje enviado, si todavía no se le respondió. */
  reply?: { body: string; when: string } | null;
  approval: string | null;
  paused: boolean;
  /** Por qué el link de la demo no anda todavía (sin subir o vencido); null si anda. */
  offline?: string | null;
  /** Este canal lleva la próxima acción: su botón va destacado. */
  primary: boolean;
  actions: {
    draft: Run;
    request?: Run;
    approve?: Run;
    reject?: Run;
    send?: Run;
    save?: (prev: OutreachState, form: FormData) => Promise<OutreachState>;
  };
}) {
  const [last, setLast] = useState<Op | null>(null);
  const [state, run, pending] = useActionState(async (prev: PanelState, form: FormData): Promise<PanelState> => {
    const op = form.get("op") as Op;
    if (op === "save" || op === "request") {
      // Pedir la aprobación guarda antes lo escrito: se firma el texto que se ve.
      const saved = await actions.save?.(prev, form);
      if (saved?.error) return saved;
      if (op === "save") return { saved: true };
    }
    const fn = { draft: actions.draft, request: actions.request, approve: actions.approve, reject: actions.reject, send: actions.send }[
      op as Exclude<Op, "save">
    ];
    if (!fn) return { error: "Esa acción no corresponde ahora. Recargá la página." };
    return await fn();
  }, null);

  const btn = (op: Op, text: string, variant: "firma" | "default" | "outline" | "ghost", disabled = false) => (
    <Button key={op} type="submit" name="op" value={op} variant={variant} disabled={pending || disabled} onClick={() => setLast(op)}>
      {pending && last === op ? "Un momento…" : text}
    </Button>
  );
  const main = (firma: boolean) => (primary ? (firma ? "firma" : "default") : "outline");
  const s = message?.status ?? null;

  let body: React.ReactNode = null;
  let buttons: React.ReactNode = null;
  if (!to && s !== "sent") {
    body = (
      <p className="text-sm text-ink-2">
        {missing}.{" "}
        <Link href={leadHref} className="font-semibold text-toldo underline underline-offset-3 max-md:inline-flex max-md:min-h-11 max-md:items-center">
          Cargalo en el prospecto
        </Link>
      </p>
    );
  } else if (!message) {
    body = <p className="text-sm text-ink-2">Se arma con el ángulo del prospecto y el link se agrega recién al mandarlo.</p>;
    buttons = btn("draft", "Redactar mensaje", main(false));
  } else if (s === "draft") {
    body = (
      <>
        <label htmlFor={`body-${message.id}`} className="sr-only">
          Texto del mensaje por {label}
        </label>
        <textarea
          id={`body-${message.id}`}
          name="body"
          defaultValue={message.body}
          rows={6}
          maxLength={1200}
          aria-describedby={`body-${message.id}-hint`}
          className="field h-auto! py-2.5 leading-relaxed"
        />
        <p id={`body-${message.id}-hint`} className="text-xs text-ink-2">
          {LINK_MARK} es el lugar del link: se reemplaza al mandar. Pedir la aprobación guarda lo que escribiste.
        </p>
      </>
    );
    buttons = (
      <>
        {btn("request", "Pedir aprobación", main(false))}
        {btn("save", "Guardar texto", "ghost")}
      </>
    );
  } else if (s === "pending_approval" && approval === "approved") {
    body = (
      <>
        <MessageBody body={message.body} />
        <Aviso>
          {paused ? (
            <>
              Los envíos están pausados.{" "}
              <Link href="/ajustes" className="font-semibold text-ink underline">
                Reanudalos en Ajustes
              </Link>
              .
            </>
          ) : offline ? (
            offline
          ) : (
            `Está aprobado. Se marca como enviado y se abre ${label === "Email" ? "el mail" : "WhatsApp"} con el texto y el link a la demo.`
          )}
        </Aviso>
      </>
    );
    buttons = btn("send", `Mandar por ${label}`, main(true), paused || !!offline);
  } else if (s === "pending_approval" && approval === "pending") {
    body = (
      <>
        <MessageBody body={message.body} />
        <Aviso>Al aprobarlo autorizás mandarlo tal cual. Para corregirlo, rechazalo: vuelve a borrador.</Aviso>
      </>
    );
    buttons = (
      <>
        {btn("approve", "Aprobar el texto", main(true))}
        {btn("reject", "Rechazar y editar", "ghost")}
      </>
    );
  } else if (s === "pending_approval") {
    body = (
      <>
        <MessageBody body={message.body} />
        <Aviso>La aprobación de este texto venció o ya se usó. Para mandarlo, redactá otro mensaje.</Aviso>
      </>
    );
    buttons = btn("draft", "Redactar otro mensaje", main(false));
  } else if (s === "sent" && reply) {
    body = (
      <>
        <MessageBody body={message.body} muted />
        <Theirs reply={reply} />
      </>
    );
    buttons = btn("draft", "Redactar la respuesta", main(false), !to);
  } else {
    body = <MessageBody body={message.body} muted />;
    buttons = btn("draft", "Redactar otro mensaje", "ghost", !to);
  }
  if (reply && message && s !== "sent") body = (
    <>
      <Theirs reply={reply} />
      {body}
    </>
  );
  // Sin confirmar, lo único que queda es abrir el link (si se acaba de mandar) y decir si salió.
  const check = s === "sent" && message?.unconfirmed ? message.id : null;
  if (check) buttons = null;

  return (
    <form action={run} className="grid gap-2.5 py-3.5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <h3 className="text-[15px] font-bold">{label}</h3>
        {to && <span className="min-w-0 text-[13px] wrap-anywhere text-ink-2">{to}</span>}
        {message && (
          <StatusBadge
            kind="message"
            status={s === "pending_approval" && approval === "approved" ? "approved" : message.status}
            label={s === "sent" && message.sentText ? `Enviado ${message.sentText}` : undefined}
            className="ml-auto"
          />
        )}
      </div>
      {body}
      {buttons && <div className="flex flex-wrap items-center gap-2">{buttons}</div>}
      <div aria-live="polite" className="empty:hidden">
        {state?.error && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {state.error}
          </p>
        )}
        {state?.saved && !pending && <p className="text-sm font-semibold text-toldo">Guardado</p>}
        {state?.href && <SentLink href={state.href} />}
      </div>
      {check && <SentCheck messageId={check} />}
    </form>
  );
}

/** Botón suelto de una acción de envío (Aprobaciones). El link armado se muestra una sola vez. */
export function SendButton({
  action,
  label,
  variant = "default",
}: {
  action: () => Promise<OutreachState>;
  label: string;
  variant?: "default" | "outline" | "firma";
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-2">
      <Button type="submit" variant={variant} disabled={pending || !!state?.href}>
        {pending ? "Preparando…" : label}
      </Button>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {state.error}
        </p>
      )}
      {state?.href && <SentLink href={state.href} />}
    </form>
  );
}

/**
 * Al mandar, el mensaje queda como enviado apenas se abre la app. Acá se confirma si de verdad salió;
 * si no, queda un borrador con el mismo texto para firmar de nuevo. Las acciones refrescan la pantalla.
 */
export function SentCheck({ messageId, name, onDone }: { messageId: string; name?: string; onDone?: () => void }) {
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [res, setRes] = useState<OutreachState>(null);
  const [, start] = useTransition();
  const run = (op: "yes" | "no") => {
    setBusy(op);
    start(async () => {
      const r = await (op === "yes" ? confirmSent : markNotSent)(messageId);
      setRes(r);
      setBusy(null);
      if (r?.done) onDone?.();
    });
  };
  const to = name ? ` el mensaje a ${name}` : "";
  return (
    <div className="grid gap-2 rounded-control border border-line bg-surface px-3 py-2.5">
      {res?.done ? (
        <p role="status" className="text-sm font-semibold">
          {res.done}
        </p>
      ) : (
        <>
          <p className="text-sm">
            <span className="font-semibold">¿Salió?</span>{" "}
            <span className="text-ink-2">Confirmalo cuando lo mandes. Si no salió, queda un borrador con el mismo texto para firmar de nuevo.</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="default" disabled={busy !== null} onClick={() => run("yes")} aria-label={to ? `Sí, salió:${to}` : undefined}>
              {busy === "yes" ? "Un momento…" : "Sí, salió"}
            </Button>
            <Button type="button" variant="ghost" disabled={busy !== null} onClick={() => run("no")} aria-label={to ? `No salió:${to}` : undefined}>
              {busy === "no" ? "Un momento…" : "No salió"}
            </Button>
          </div>
        </>
      )}
      {res?.error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {res.error}
        </p>
      )}
    </div>
  );
}
