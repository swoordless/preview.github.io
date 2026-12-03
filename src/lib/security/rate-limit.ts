import { NextResponse } from "next/server";

/**
 * Minimal in-memory rate limiter.
 *
 * Scope: one server instance. On Vercel that means one warm lambda, not the
 * whole deployment, and a cold start resets the counters. It is still worth
 * having — it stops the cheap cases (credential stuffing bursts, newsletter
 * spam, payment-intent flooding from one client) without a dependency or a
 * shared store. For production-grade limits, move the counter to Redis/Upstash
 * and keep the same call shape.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;
let lastSweep = 0;

function sweep(now: number) {
  // Cheap amortised cleanup so an attacker cannot grow the map forever.
  if (now - lastSweep < 60_000 && buckets.size < MAX_KEYS) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  if (buckets.size >= MAX_KEYS) {
    // Still full after sweeping: drop the oldest entries.
    const overflow = buckets.size - MAX_KEYS + 1;
    let removed = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      if (++removed >= overflow) break;
    }
  }
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  /** Seconds until the window resets, for a `Retry-After` header. */
  retryAfter: number;
}

export function rateLimit(
  key: string,
  options: { limit: number; windowMs: number },
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return {
      ok: true,
      remaining: Math.max(0, options.limit - 1),
      retryAfter: Math.ceil(options.windowMs / 1000),
    };
  }

  existing.count += 1;
  const remaining = Math.max(0, options.limit - existing.count);

  return {
    ok: existing.count <= options.limit,
    remaining,
    retryAfter: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

/**
 * Best-effort client identifier for rate limiting. Only used as a short-lived
 * counter key — it is never stored, logged or attached to analytics.
 */
export function clientKey(request: Request): string {
  const first = (value: string | null): string | null => {
    const ip = value?.split(",")[0]?.trim();
    return ip || null;
  };

  // Vercel rewrites this header at the edge; a visitor cannot choose it.
  if (process.env.VERCEL === "1") {
    const vercel = first(request.headers.get("x-vercel-forwarded-for"));
    if (vercel) return vercel;
    const real = first(request.headers.get("x-real-ip"));
    if (real) return real;
  } else {
    // On the Cloudflare target, CF-Connecting-IP is edge-injected. The Vercel
    // header is client-controlled here and must never seed a bucket.
    const cloudflare = first(request.headers.get("cf-connecting-ip"));
    if (cloudflare) return cloudflare;
  }

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    // A proxy appends the address it observed; the leftmost value can be
    // supplied by the caller. Prefer the rightmost hop we can actually see.
    const values = forwarded
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const last = values[values.length - 1];
    if (last) return last;
  }

  return request.headers.get("x-real-ip") ?? "unknown";
}

/** Standard 429 response with a Retry-After header. */
export function tooManyRequests(retryAfter: number, message: string) {
  return NextResponse.json(
    { error: message, retryAfter },
    {
      status: 429,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": String(retryAfter),
      },
    },
  );
}
