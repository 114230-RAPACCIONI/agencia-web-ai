import { isLeadStatus, sanitizeSearch, type LeadStatus } from "@/lib/leads/status";
import { classifyWebsite } from "@/lib/leads/website";

/** «Sin página» incluye a los que solo tienen redes o link-in-bio (has_website = false). */
export const WEB_FILTERS = { sin: "Sin página", propia: "Con web propia" } as const;
export type WebFilter = keyof typeof WEB_FILTERS;

export const SORTS = { recent: "created_at", score: "score", name: "business_name" } as const;
export type SortKey = keyof typeof SORTS;
type Dir = "asc" | "desc";
const DEFAULT_DIR: Record<SortKey, Dir> = { recent: "desc", score: "desc", name: "asc" };

export const PAGE_SIZE = 50;

export type ListParams = { q: string; status: LeadStatus | null; web: WebFilter | null; sort: SortKey; dir: Dir; page: number };

type Raw = { q?: string; status?: string; web?: string; sort?: string; dir?: string; p?: string };

/** Lee los filtros de la URL. Lo que no se reconoce vuelve al valor por defecto. */
export function parseListParams(raw: Raw): ListParams {
  const sort: SortKey = raw.sort && raw.sort in SORTS ? (raw.sort as SortKey) : "recent";
  const dir: Dir = raw.dir === "asc" || raw.dir === "desc" ? raw.dir : DEFAULT_DIR[sort];
  const page = Math.max(1, Math.min(1000, Number.parseInt(raw.p ?? "", 10) || 1));
  return {
    q: sanitizeSearch(raw.q ?? ""),
    status: isLeadStatus(raw.status) ? raw.status : null,
    web: raw.web && raw.web in WEB_FILTERS ? (raw.web as WebFilter) : null,
    sort,
    dir,
    page,
  };
}

/** URL de la lista con cambios. Cambiar un filtro o el orden vuelve a la página 1. */
export function listHref(p: ListParams, change: Partial<ListParams> = {}): string {
  const n = { ...p, ...change };
  if (!("page" in change)) n.page = 1;
  const q = new URLSearchParams();
  if (n.q) q.set("q", n.q);
  if (n.status) q.set("status", n.status);
  if (n.web) q.set("web", n.web);
  if (n.sort !== "recent") q.set("sort", n.sort);
  if (n.dir !== DEFAULT_DIR[n.sort]) q.set("dir", n.dir);
  if (n.page > 1) q.set("p", String(n.page));
  const s = q.toString();
  return s ? `/leads?${s}` : "/leads";
}

/** Filtros y orden que el buscador tiene que conservar como campos ocultos (todo menos el texto y la página). */
export function keptFields(p: ListParams): [string, string][] {
  const q = new URL(listHref({ ...p, q: "" }), "http://x").searchParams;
  return [...q.entries()];
}

/** Link de orden de una columna: si ya ordena por ella, invierte el sentido. */
export function sortLink(p: ListParams, key: SortKey): { href: string; dir: Dir | null } {
  const active = p.sort === key;
  const next: Dir = active ? (p.dir === "asc" ? "desc" : "asc") : DEFAULT_DIR[key];
  return { href: listHref(p, { sort: key, dir: next }), dir: active ? p.dir : null };
}

/** Qué hay de web: la que cargó el admin manda; si no hay, lo que se sabe de `has_website`. */
export function webLabel(url: string | null | undefined, has: boolean | null | undefined): { text: string; own: boolean | null } {
  if (url) {
    const kind = classifyWebsite(url);
    return kind === "own" ? { text: "Web propia", own: true } : { text: kind === "social_only" ? "Solo redes" : "Sin página", own: false };
  }
  if (has == null) return { text: "Sin dato", own: null };
  return has ? { text: "Web propia", own: true } : { text: "Sin página", own: false };
}

/** Por dónde se lo puede contactar. Sin teléfono ni email no entra en «Contactables». */
export function contactLabel(phone: string | null | undefined, email: string | null | undefined): string {
  const tel = !!phone?.trim();
  const mail = !!email?.trim();
  return tel && mail ? "Teléfono y email" : tel ? "Teléfono" : mail ? "Email" : "Sin contacto";
}

/** "Mostrando 51 a 100 de 152". */
export function rangeLine(page: number, shown: number, total: number): string {
  if (!total || !shown) return "";
  const from = (page - 1) * PAGE_SIZE + 1;
  return `Mostrando ${from.toLocaleString("es-AR")} a ${(from + shown - 1).toLocaleString("es-AR")} de ${total.toLocaleString("es-AR")}`;
}
