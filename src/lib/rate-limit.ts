/**
 * Límite de pedidos por clave en ventana fija. Vive en la memoria del proceso:
 * frena ráfagas desde una IP, no es global entre instancias. La clave nunca se persiste.
 */
export type RateLimiter = (key: string, now?: number) => { ok: boolean; retryAfter: number };

export function createRateLimiter(max: number, windowMs: number): RateLimiter {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (key, now = Date.now()) => {
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    }
    const cur = hits.get(key);
    if (!cur || cur.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return { ok: true, retryAfter: 0 };
    }
    cur.count += 1;
    return { ok: cur.count <= max, retryAfter: Math.ceil((cur.resetAt - now) / 1000) };
  };
}
