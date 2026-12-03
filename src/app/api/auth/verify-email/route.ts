import { NextResponse } from "next/server";

import { consumeEmailVerificationToken } from "@/lib/auth/email-verification";
import { verificationStateForReason } from "@/lib/auth/verification-access";
import { firstIssueMessage, verifyEmailSchema } from "@/lib/auth/validation";
import { isDatabaseConfigured } from "@/lib/db/mongoose";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";
import { isSameOrigin } from "@/lib/security/request";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "This request did not come from the storefront." },
      { status: 403, headers: NO_STORE },
    );
  }

  const limit = rateLimit(`verify:${clientKey(request)}`, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return tooManyRequests(limit.retryAfter, "Too many verification attempts. Please wait a little.");
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Accounts are not available yet. Please try again later." },
      { status: 503, headers: NO_STORE },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body." },
      { status: 400, headers: NO_STORE },
    );
  }

  const parsed = verifyEmailSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstIssueMessage(parsed.error) },
      { status: 422, headers: NO_STORE },
    );
  }

  const result = await consumeEmailVerificationToken(parsed.data.token);
  const state = verificationStateForReason(
    result.ok ? "verified" : (result.reason ?? "invalid"),
  );

  if (state === "verified") {
    return NextResponse.json(
      {
        ok: true,
        state,
        message: "Your email address is confirmed. You can continue to your account.",
      },
      { headers: NO_STORE },
    );
  }

  if (state === "already_verified") {
    return NextResponse.json(
      {
        ok: true,
        state,
        message: "This link was already used. Your email address is confirmed.",
      },
      { headers: NO_STORE },
    );
  }

  if (state === "expired") {
    return NextResponse.json(
      {
        ok: false,
        state,
        error: "That verification link has expired. Request a new one.",
      },
      { status: 410, headers: NO_STORE },
    );
  }

  if (state === "failed") {
    return NextResponse.json(
      {
        ok: false,
        state,
        error: "We could not check that link. Please try again.",
      },
      { status: 503, headers: NO_STORE },
    );
  }

  return NextResponse.json(
    {
      ok: false,
      state,
      error: "That verification link is invalid. Request a new one.",
    },
    { status: 400, headers: NO_STORE },
  );
}
