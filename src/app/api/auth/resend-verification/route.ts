import { createHash } from "node:crypto";

import { NextResponse } from "next/server";

import {
  accountEmailVerified,
  issueEmailVerificationToken,
} from "@/lib/auth/email-verification";
import { getSessionUser } from "@/lib/auth/session";
import { emailRequestSchema, firstIssueMessage } from "@/lib/auth/validation";
import { isDatabaseConfigured } from "@/lib/db/mongoose";
import { User } from "@/lib/db/models/user";
import { sendVerificationEmail } from "@/lib/email/send";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";
import { isSameOrigin } from "@/lib/security/request";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Deliberately identical response for unknown addresses, already-verified
 * accounts, Google accounts and successful sends. The only way to learn
 * whether an address has an account is to own its inbox.
 */
const GENERIC = {
  ok: true,
  message:
    "If that address has an account that needs verification, a new link is on its way.",
  retryAfter: 60,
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

  const ipLimit = rateLimit(`resend_verify:${clientKey(request)}`, {
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!ipLimit.ok) {
    return tooManyRequests(ipLimit.retryAfter, "Too many verification requests. Please wait a few minutes.");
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
    payload = {};
  }

  // A signed-in user can only request a link for their own account.
  const sessionUser = await getSessionUser();
  let email: string;
  if (sessionUser) {
    email = sessionUser.email;
  } else {
    const parsed = emailRequestSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: firstIssueMessage(parsed.error) },
        { status: 422, headers: NO_STORE },
      );
    }
    email = parsed.data.email;
  }

  const addressLimit = rateLimit(`resend_verify:${emailKey(email)}`, {
    limit: 3,
    windowMs: 60 * 60 * 1000,
  });
  if (!addressLimit.ok) {
    return tooManyRequests(addressLimit.retryAfter, "Too many verification requests for that address. Please wait a few minutes.");
  }

  // Applied before the account lookup so a 429 never reveals whether the
  // address exists. Every address gets the same short cooldown after a send.
  const cooldown = rateLimit(`resend_verify_cooldown:${emailKey(email)}`, {
    limit: 1,
    windowMs: 60_000,
  });
  if (!cooldown.ok) {
    return tooManyRequests(
      cooldown.retryAfter,
      "A new link was just requested. Please wait before requesting another.",
    );
  }

  const user = await User.findOne({ email })
    .select({ name: 1, email: 1, emailVerifiedAt: 1, oauthEmailVerified: 1 })
    .lean();
  if (!user || accountEmailVerified(user)) {
    return NextResponse.json(GENERIC, { headers: NO_STORE });
  }

  const token = await issueEmailVerificationToken(String(user._id));
  // Delivery failure is not reported to the caller: that would disclose the
  // existence of the address. It is logged by the email service instead.
  await sendVerificationEmail(user.email, user.name, token);

  return NextResponse.json(GENERIC, { headers: NO_STORE });
}
