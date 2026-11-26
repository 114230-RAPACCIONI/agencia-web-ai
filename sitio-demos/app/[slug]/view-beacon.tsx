"use client";

import { useEffect } from "react";

const URL_BASE = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/**
 * Cuenta la apertura desde el navegador: las vistas previas de WhatsApp y el mail no ejecutan JS,
 * así que no suman. Sin IP ni datos del visitante; si falla, la página sigue igual.
 */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    if (!URL_BASE || !KEY || navigator.webdriver) return;
    void fetch(`${URL_BASE}/rest/v1/rpc/record_demo_view_slug`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_slug: slug }),
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    }).catch(() => {});
  }, [slug]);
  return null;
}
