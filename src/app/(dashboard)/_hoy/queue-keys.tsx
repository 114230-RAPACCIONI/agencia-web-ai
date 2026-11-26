"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Fila elegida con clic o Enter: cuando llega su atril, el foco pasa a la decisión. */
let pendingFocus: string | null = null;

const focusAtril = () => document.getElementById("atril")?.focus({ preventScroll: true });

const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/**
 * Atajos de la cola de Hoy. Solo con atril (xl): j baja y k sube la fila elegida sin sacar el foco de la cola;
 * Enter o clic sobre una fila llevan el foco a su decisión.
 */
export function QueueKeys({ keys, selected }: { keys: readonly string[]; selected: string | null }) {
  const router = useRouter();
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 80rem)");
    const onClick = (e: MouseEvent) => {
      const row = e.target instanceof Element ? e.target.closest("a[data-sel]") : null;
      if (!row) return;
      const key = row.getAttribute("data-sel");
      if (key === selected) focusAtril();
      else pendingFocus = key;
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "j" && e.key !== "k") || !wide.matches || !keys.length) return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      e.preventDefault();
      const i = selected ? keys.indexOf(selected) : -1;
      const next = e.key === "j" ? keys[Math.min(keys.length - 1, i + 1)] : keys[Math.max(0, i - 1)];
      if (!next || next === selected) return;
      router.replace(`${window.location.pathname}?sel=${encodeURIComponent(next)}`, { scroll: false });
      document.querySelector<HTMLElement>(`a[data-sel="${CSS.escape(next)}"]`)?.focus();
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [keys, selected, router]);
  return null;
}

/** Va dentro del atril: si la fila se eligió con clic o Enter, al llegar la decisión el foco salta a ella. */
export function AtrilArrived({ selKey }: { selKey: string }) {
  useEffect(() => {
    if (pendingFocus !== selKey) return;
    pendingFocus = null;
    focusAtril();
  }, [selKey]);
  return null;
}
