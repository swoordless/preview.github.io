import { createHash } from "node:crypto";

import { NextResponse } from "next/server";

import { issuePasswordResetToken } from "@/lib/auth/email-verification";
import { emailRequestSchema, firstIssueMessage } from "@/lib/auth/validation";
import { isDatabaseConfigured } from "@/lib/db/mongoose";
import { isEmailConfigured } from "@/lib/email/config";
import { sendPasswordResetEmail } from "@/lib/email/send";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";
import { isSameOrigin } from "@/lib/security/request";

const NO_STORE = { "Cache-Control": "no-store" } as const;

const GENERIC = {
  ok: true,
  message:
    "If an account exists for that address and has a password, we'll send a reset link shortly. If it doesn't arrive, check your spam folder or contact support.",
} as const;

function emailKey(email: string): string {
  return createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 32);
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "This request did not come from the storefront." },
      { status: 403, headers: NO_STORE },
    );
  }

  const ipLimit = rateLimit(`forgot:${clientKey(request)}`, {
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!ipLimit.ok) {
    return tooManyRequests(ipLimit.retryAfter, "Too many reset requests. Please wait a few minutes.");
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Accounts are not available yet. Please try again later." },
      { status: 503, headers: NO_STORE },
    );
  }

  // Checked before any account lookup so this response cannot reveal whether
  // an address is registered when mail is unavailable.
  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "Email delivery is unavailable right now. Please try again later or contact support." },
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

  const parsed = emailRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstIssueMessage(parsed.error) },
      { status: 422, headers: NO_STORE },
    );
  }

  const { email } = parsed.data;
  const addressLimit = rateLimit(`forgot:${emailKey(email)}`, {
    limit: 3,
    windowMs: 60 * 60 * 1000,
  });
  if (!addressLimit.ok) {
    return tooManyRequests(addressLimit.retryAfter, "Too many reset requests for that address. Please wait a few minutes.");
  }

  const account = await issuePasswordResetToken(email);
  if (account) {
    const delivery = await sendPasswordResetEmail(
      account.email,
      account.name,
      account.token,
    );
    if (!delivery.ok) {
      // The route keeps the same non-enumerating response either way, but the
      // failure must be visible in logs with a fixed reason only.
      console.error("[email] Password reset delivery failed", {
        reason: delivery.reason,
      });
    }
  }

  // The response is identical whether or not the address exists, and never
  // claims that a message was definitely delivered.
  return NextResponse.json(GENERIC, { headers: NO_STORE });
}
