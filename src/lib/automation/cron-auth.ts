import { timingSafeEqual } from "node:crypto";

const MIN_SECRET_LENGTH = 16;

/** `Authorization: Bearer <CRON_SECRET>` (lo que envía Vercel Cron). Falla cerrado si el secreto falta o es corto. */
export function isCronAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < MIN_SECRET_LENGTH || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
