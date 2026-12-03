import { NextResponse } from "next/server";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { destroySession, getSessionUser, revokeUserSessions } from "@/lib/auth/session";
import { changePasswordSchema, firstIssueMessage } from "@/lib/auth/validation";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongoose";
import { User } from "@/lib/db/models/user";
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

  const limit = rateLimit(`change_password:${clientKey(request)}`, {
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return tooManyRequests(limit.retryAfter, "Too many password change attempts. Please wait a little.");
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Accounts are not available yet. Please try again later." },
      { status: 503, headers: NO_STORE },
    );
  }

  const viewer = await getSessionUser();
  if (!viewer) {
    return NextResponse.json(
      { error: "Sign in to change your password." },
      { status: 401, headers: NO_STORE },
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

  const parsed = changePasswordSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstIssueMessage(parsed.error) },
      { status: 422, headers: NO_STORE },
    );
  }

  await connectToDatabase();
  const user = await User.findById(viewer.id)
    .select({ passwordHash: 1 })
    .lean();
  if (!user?.passwordHash) {
    return NextResponse.json(
      { error: "This account signs in with Google and has no password to change." },
      { status: 400, headers: NO_STORE },
    );
  }

  const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!valid) {
    return NextResponse.json(
      { error: "Your current password is incorrect." },
      { status: 401, headers: NO_STORE },
    );
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await User.updateOne(
    { _id: viewer.id },
    {
      $set: { passwordHash, passwordChangedAt: new Date() },
      $unset: { passwordResetHash: 1, passwordResetExpiresAt: 1 },
    },
  );

  // A password change ends every session. Notify first, then revoke, so the
  // message records the event even if the cookie store is unavailable.
  await sendPasswordChangedEmail(viewer.email, viewer.name);
  await revokeUserSessions(viewer.id);
  await destroySession();

  return NextResponse.json(
    {
      ok: true,
      message: "Password changed. Sign in again with your new password.",
      redirectTo: "/account?notice=password-changed",
    },
    { headers: NO_STORE },
  );
}
