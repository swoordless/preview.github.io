import { NextResponse } from "next/server";

import { isAdminEmail } from "@/lib/auth/admin";
import { issueEmailVerificationToken } from "@/lib/auth/email-verification";
import { hashPassword } from "@/lib/auth/password";
import { safeNextPath } from "@/lib/auth/paths";
import { createSession } from "@/lib/auth/session";
import { firstIssueMessage, registerSchema } from "@/lib/auth/validation";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongoose";
import { User } from "@/lib/db/models/user";
import { sendVerificationEmail, sendWelcomeEmail } from "@/lib/email/send";
import { POLICY_VERSIONS } from "@/lib/legal/policies";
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

  const limit = rateLimit(`register:${clientKey(request)}`, {
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return tooManyRequests(limit.retryAfter, "Too many accounts created from this connection. Try again later.");
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Accounts are not available yet. The database connection has not been configured.",
      },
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

  const parsed = registerSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstIssueMessage(parsed.error) },
      { status: 422, headers: NO_STORE },
    );
  }

  const { name, email, password, marketingConsent } = parsed.data;
  const next = safeNextPath(
    typeof (payload as { next?: unknown }).next === "string"
      ? ((payload as { next: string }).next as string)
      : undefined,
  );

  await connectToDatabase();

  const existing = await User.findOne({ email }).select({ _id: 1 }).lean();
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists. Sign in instead." },
      { status: 409, headers: NO_STORE },
    );
  }

  const role = isAdminEmail(email) ? "admin" : "customer";
  const passwordHash = await hashPassword(password);
  const now = new Date();

  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    // Consent is recorded once, at the moment it is given. `parsed.data`
    // already guarantees `termsAccepted === true`.
    termsVersion: POLICY_VERSIONS.terms,
    termsAcceptedAt: now,
    marketingConsent,
    marketingConsentAt: marketingConsent ? now : undefined,
  });
  await createSession(String(user._id), request.headers.get("user-agent"));

  // Emails are best-effort: a provider outage must never turn a successful
  // registration into a failed one. The client is told whether they were sent.
  let emailSent = false;
  try {
    const token = await issueEmailVerificationToken(String(user._id));
    const [welcome, verification] = await Promise.all([
      sendWelcomeEmail(email, name),
      sendVerificationEmail(email, name, token),
    ]);
    // The verification link is the one the account needs. A failed welcome
    // email must not make a delivered verification link look undelivered.
    emailSent = verification.ok;
    if (!welcome.ok) {
      console.error("[email] Welcome email could not be delivered");
    }
  } catch {
    console.error("[email] Could not prepare registration emails");
  }

  const destination = role === "admin" ? "/admin" : next;
  const verificationUrl = `/verify-email?delivery=${emailSent ? "sent" : "failed"}&next=${encodeURIComponent(destination)}`;

  return NextResponse.json(
    {
      ok: true,
      redirectTo: verificationUrl,
      emailSent,
      user: { email, name, role },
    },
    { status: 201, headers: NO_STORE },
  );
}
