import { NextResponse } from "next/server";

import { clientKey, rateLimit, tooManyRequests } from "./rate-limit";
import { isSameOrigin } from "./request";

/**
 * One call that applies the two request-level protections every state-changing
 * route should have: an origin check and a rate limit.
 *
 * Returns a response when the request must be rejected, or `null` when it may
 * continue. Call it before doing any work (database, provider API, hashing).
 */
export function guard(
  request: Request,
  options: {
    /** Short bucket name, e.g. "stripe-intent". */
    name: string;
    limit: number;
    windowMs: number;
    message?: string;
  },
): NextResponse | null {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "This request did not come from the storefront." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const result = rateLimit(`${options.name}:${clientKey(request)}`, {
    limit: options.limit,
    windowMs: options.windowMs,
  });

  if (!result.ok) {
    return tooManyRequests(
      result.retryAfter,
      options.message ?? "Too many requests. Please try again shortly.",
    );
  }

  return null;
}
