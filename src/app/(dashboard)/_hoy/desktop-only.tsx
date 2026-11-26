"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 1280px)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * Monta la vista previa en vivo solo donde se ve el atril (xl). En celular el atril está oculto
 * y así no se bajan las imágenes de la demo; mientras tanto queda `fallback` (la captura liviana).
 */
export function DesktopOnly({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  return wide ? children : fallback;
}
