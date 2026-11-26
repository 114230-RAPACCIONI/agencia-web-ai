/** Alta de leads: normaliza y valida lo que carga el admin (formulario o CSV). Todo es dato no confiable. */
import { classifyWebsite } from "./website";

export type LeadInput = {
  business_name: string;
  category: string | null;
  city: string | null;
  region: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website_url: string | null;
  domain: string | null;
  has_website: boolean;
};

export const MAX_CSV_BYTES = 200_000;
export const MAX_CSV_ROWS = 500;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(v: unknown, max = 200): string | null {
  const s = String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
}

/** Devuelve la URL https/http normalizada y su dominio, o null si no es una web válida. */
export function parseWebsite(raw: unknown): { url: string; domain: string } | null {
  const s = clean(raw, 300);
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    return { url: u.toString(), domain: u.hostname.toLowerCase().replace(/^www\./, "") };
  } catch {
    return null;
  }
}

export function toLeadInput(raw: Record<string, unknown>): { lead: LeadInput } | { error: string } {
  const business_name = clean(raw.business_name, 120);
  if (!business_name) return { error: "Falta el nombre del negocio." };

  const email = clean(raw.email, 120)?.toLowerCase() ?? null;
  if (email && !EMAIL.test(email)) return { error: `Email inválido: ${email}` };

  const phone = clean(raw.phone, 40);
  if (phone && phone.replace(/\D/g, "").length < 8) return { error: `Teléfono inválido: ${phone}` };

  const rawSite = clean(raw.website_url, 300);
  const site = parseWebsite(rawSite);
  if (rawSite && !site) return { error: `Web inválida: ${rawSite}` };
  // Un Instagram o un linktree se guarda como enlace, pero no es página propia: sin dominio (único) y sin web.
  const own = !!site && classifyWebsite(site.url) === "own";

  return {
    lead: {
      business_name,
      category: clean(raw.category, 80),
      city: clean(raw.city, 80),
      region: clean(raw.region, 80),
      address: clean(raw.address, 160),
      phone,
      email,
      website_url: site?.url ?? null,
      domain: own && site ? site.domain : null,
      has_website: own,
    },
  };
}

/** CSV mínimo (RFC 4180): comillas dobles, comas o ; como separador, saltos de línea dentro de comillas. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const first = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const COLUMNS: Record<string, string[]> = {
  business_name: ["nombre", "negocio", "business_name", "name", "razon social"],
  category: ["rubro", "categoria", "category"],
  city: ["ciudad", "localidad", "city"],
  region: ["provincia", "region"],
  address: ["direccion", "address"],
  phone: ["telefono", "tel", "celular", "whatsapp", "phone"],
  email: ["email", "mail", "correo"],
  website_url: ["web", "sitio", "sitio web", "website", "website_url", "url"],
};

function norm(h: string): string {
  return h.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

/** Mapea la primera fila (encabezados) a los campos del lead. Exige al menos la columna del nombre. */
export function csvToRecords(rows: string[][]): { records: Record<string, string>[] } | { error: string } {
  if (rows.length < 2) return { error: "El CSV necesita una fila de encabezados y al menos un negocio." };
  const header = rows[0].map(norm);
  const index: Record<string, number> = {};
  for (const [field, names] of Object.entries(COLUMNS)) {
    const i = header.findIndex((h) => names.includes(h));
    if (i >= 0) index[field] = i;
  }
  if (index.business_name === undefined) {
    return { error: "Falta la columna del nombre (nombre, negocio o business_name)." };
  }
  if (rows.length - 1 > MAX_CSV_ROWS) return { error: `Máximo ${MAX_CSV_ROWS} filas por archivo.` };
  const records = rows.slice(1).map((r) => {
    const rec: Record<string, string> = {};
    for (const [field, i] of Object.entries(index)) rec[field] = r[i] ?? "";
    return rec;
  });
  return { records };
}
