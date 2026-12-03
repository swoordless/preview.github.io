import { NextResponse } from "next/server";

import { isAdminEmail } from "@/lib/auth/admin";
import { verifyPassword } from "@/lib/auth/password";
import { safeNextPath } from "@/lib/auth/paths";
import { createSession } from "@/lib/auth/session";
import { firstIssueMessage, loginSchema } from "@/lib/auth/validation";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongoose";
import { Session } from "@/lib/db/models/session";
import { User } from "@/lib/db/models/user";
import { sendNewSignInEmail } from "@/lib/email/send";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";
import { isSameOrigin } from "@/lib/security/request";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * A single, generic failure message for wrong email or password. Revealing
 * which one failed would let an attacker enumerate registered addresses.
 */
const INVALID_CREDENTIALS = "Incorrect email or password.";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "This request did not come from the storefront." },
      { status: 403, headers: NO_STORE },
    );
  }

  // Limit by connection before touching the database, so a credential-stuffing
  // burst cannot keep a lambda busy hashing passwords.
  const limit = rateLimit(`login:${clientKey(request)}`, {
    limit: 10,
    windowMs: 5 * 60 * 1000,
  });
  if (!limit.ok) {
    return tooManyRequests(limit.retryAfter, "Too many sign-in attempts. Please wait a few minutes.");
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Sign-in is not available yet. The database connection has not been configured.",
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

  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstIssueMessage(parsed.error) },
      { status: 422, headers: NO_STORE },
    );
  }

  const { email, password } = parsed.data;
  const next = safeNextPath(
    typeof (payload as { next?: unknown }).next === "string"
      ? ((payload as { next: string }).next as string)
      : undefined,
  );

  await connectToDatabase();

  const user = await User.findOne({ email })
    .select({ email: 1, name: 1, passwordHash: 1, role: 1 })
    .lean();

  if (!user || !user.passwordHash) {
    return NextResponse.json(
      { error: INVALID_CREDENTIALS },
      { status: 401, headers: NO_STORE },
    );
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json(
      { error: INVALID_CREDENTIALS },
      { status: 401, headers: NO_STORE },
    );
  }

  // Keep the stored role in sync with the environment allowlist.
  const role = isAdminEmail(user.email) ? "admin" : "customer";
  if (user.role !== role) {
    await User.updateOne({ _id: user._id }, { $set: { role } });
  }

  const userAgent = request.headers.get("user-agent")?.slice(0, 300) ?? null;
  const knownBrowser = userAgent
    ? await Session.exists({ userId: user._id, userAgent })
    : await Session.exists({ userId: user._id, userAgent: { $exists: false } });

  await createSession(String(user._id), userAgent);

  // A first sign-in from an unrecognised browser is worth telling the customer
  // about. Delivery failures never block the sign-in itself.
  if (!knownBrowser) {
    try {
      await sendNewSignInEmail({
        to: user.email,
        name: user.name,
        userAgent,
      });
    } catch {
      console.error("[email] Could not send the new sign-in notice");
    }
  }

  const destination = role === "admin" ? "/admin" : next;

  return NextResponse.json(
    {
      ok: true,
      redirectTo: destination,
      user: { email: user.email, name: user.name, role },
    },
    { status: 200, headers: NO_STORE },
  );
}
