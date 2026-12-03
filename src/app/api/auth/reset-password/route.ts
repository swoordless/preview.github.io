import { NextResponse } from "next/server";

import { consumePasswordResetToken } from "@/lib/auth/email-verification";
import { firstIssueMessage, passwordResetSchema } from "@/lib/auth/validation";
import { isDatabaseConfigured } from "@/lib/db/mongoose";
import { sendPasswordChangedEmail } from "@/lib/email/send";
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

  const limit = rateLimit(`reset:${clientKey(request)}`, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return tooManyRequests(limit.retryAfter, "Too many password reset attempts. Please wait a little.");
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

  const parsed = passwordResetSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstIssueMessage(parsed.error) },
      { status: 422, headers: NO_STORE },
    );
  }

  const result = await consumePasswordResetToken(
    parsed.data.token,
    parsed.data.password,
  );
  if (!result.ok || !result.user) {
    const expired = result.reason === "expired";
    return NextResponse.json(
      {
        error: expired
          ? "That reset link has expired. Request a new one."
          : "That reset link is invalid or has already been used.",
      },
      { status: expired ? 410 : 400, headers: NO_STORE },
    );
  }

  await sendPasswordChangedEmail(result.user.email, result.user.name);

  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
