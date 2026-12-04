/** Simple in-memory sliding-window rate limiter (per identifier). */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export function rateLimit(opts: {
  key: string;
  limit?: number;
  windowMs?: number;
}): { ok: boolean; remaining: number; resetAt: number } {
  const limit = opts.limit ?? 60;
  const windowMs = opts.windowMs ?? 60_000;
  const now = Date.now();
  const b = buckets.get(opts.key);
  if (!b || b.resetAt < now) {
    const resetAt = now + windowMs;
    buckets.set(opts.key, { count: 1, resetAt });
    return { ok: true, remaining: limit - 1, resetAt };
  }
  if (b.count >= limit) {
    return { ok: false, remaining: 0, resetAt: b.resetAt };
  }
  b.count += 1;
  return { ok: true, remaining: limit - b.count, resetAt: b.resetAt };
}

/** Rate limiter preset for auth + AI endpoints. */
export function apiRateLimit(identifier: string, kind: "auth" | "ai" | "general") {
  const presets = {
    auth: { limit: 12, windowMs: 60_000 },
    ai: { limit: 30, windowMs: 60_000 },
    general: { limit: 120, windowMs: 60_000 },
  } as const;
  return rateLimit({ key: `${kind}:${identifier}`, ...presets[kind] });
}
