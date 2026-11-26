"use client";

import { useEffect, useRef } from "react";

/** En una fila de pestañas con scroll de costado, deja a la vista la pestaña activa sin mover la página. */
export function RevealActive({ current }: { current: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const nav = ref.current?.parentElement;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active) return;
    const right = active.offsetLeft + active.offsetWidth;
    if (active.offsetLeft < nav.scrollLeft || right > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = Math.max(0, active.offsetLeft - 16);
  }, [current]);
  return <span ref={ref} hidden />;
}
