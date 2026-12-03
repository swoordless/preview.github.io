import { NextResponse } from "next/server";
import { z } from "zod";

import { emailConfig } from "@/lib/email/config";
import { clientKey, rateLimit } from "@/lib/security/rate-limit";
import { isSameOrigin } from "@/lib/security/request";

/**
 * Newsletter signup.
 *
 * There is no subscriber store yet (MongoDB lands in Phase 2), so this endpoint
 * validates the request and then answers honestly with 503. It must never
 * return a fake success: the client would tell someone they are subscribed when
 * nothing was saved.
 *
 * Consent is validated here as well as in the form. A marketing subscription
 * without an explicit `consent: true` is refused with 422.
 */

const newsletterSchema = z.object({
  email: z
    .string({ error: "Enter your email address." })
    .trim()
    .min(1, "Enter your email address.")
    .max(254, "That email address is too long.")
    .pipe(z.email("Enter a valid email address.")),
  consent: z.literal(true, {
    error: "Confirm that you want to receive the newsletter.",
  }),
});

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "This request did not come from the storefront." },
      { status: 403, headers: NO_STORE },
    );
  }

  const limit = rateLimit(`newsletter:${clientKey(request)}`, {
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many sign-up attempts. Please try again later." },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(limit.retryAfter) } },
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body with an email address." },
      { status: 400, headers: NO_STORE },
    );
  }

  const parsed = newsletterSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Enter a valid email address.",
      },
      { status: 422, headers: NO_STORE },
    );
  }

  // TODO(Phase 2): persist `parsed.data.email` with the consent timestamp and
  // policy version, and send a double opt-in confirmation email. Deliberately
  // not logging the address — there is nowhere safe to store it yet.
  return NextResponse.json(
    {
      error: `Newsletter signup is not connected yet. Please check back soon, or email ${emailConfig().supportEmail} and we will add you manually.`,
    },
    { status: 503, headers: NO_STORE },
  );
}
