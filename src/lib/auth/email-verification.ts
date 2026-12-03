import { connectToDatabase } from "@/lib/db/mongoose";
import { User } from "@/lib/db/models/user";
import { hashPassword } from "@/lib/auth/password";
import { revokeUserSessions } from "@/lib/auth/session";

import {
  createEmailToken,
  EMAIL_VERIFICATION_TTL_MS,
  hashEmailToken,
  isExpired,
  PASSWORD_RESET_TTL_MS,
  tokenExpiry,
} from "./tokens";

/**
 * Token lifecycle for email verification and password resets.
 *
 * Every activation is an atomic single-use update: the filter includes the
 * hash and an unexpired deadline, and the same update removes both. A replayed
 * link can therefore never succeed, even if two requests arrive together.
 * A hashed receipt of the last used/expired link is kept only so the UI can
 * distinguish an old link from a random invalid one.
 */

type VerifiedUser = { id: string; name: string; email: string };

function verifiedStatus(user: {
  emailVerifiedAt?: Date | null;
  oauthEmailVerified?: boolean | null;
}): boolean {
  return Boolean(user.emailVerifiedAt || user.oauthEmailVerified);
}

export function accountEmailVerified(user: {
  emailVerifiedAt?: Date | null;
  oauthEmailVerified?: boolean | null;
}): boolean {
  return verifiedStatus(user);
}

export type TokenFailureReason = "invalid" | "expired" | "already_verified";

export interface TokenResult {
  ok: boolean;
  reason?: TokenFailureReason;
  user?: VerifiedUser;
}

export async function issueEmailVerificationToken(userId: string): Promise<string> {
  await connectToDatabase();
  const token = createEmailToken();

  await User.updateOne(
    { _id: userId },
    {
      $set: {
        emailVerificationHash: hashEmailToken(token),
        emailVerificationExpiresAt: tokenExpiry(EMAIL_VERIFICATION_TTL_MS),
      },
    },
  );

  return token;
}

export async function consumeEmailVerificationToken(token: string): Promise<TokenResult> {
  await connectToDatabase();
  const hash = hashEmailToken(token);
  const now = new Date();

  const updated = await User.findOneAndUpdate(
    {
      emailVerificationHash: hash,
      emailVerificationExpiresAt: { $gt: now },
    },
    {
      $set: {
        emailVerifiedAt: now,
        emailVerificationLastHash: hash,
        emailVerificationLastStatus: "used",
        emailVerificationLastUsedAt: now,
      },
      $unset: { emailVerificationHash: 1, emailVerificationExpiresAt: 1 },
    },
  )
    .select({ name: 1, email: 1 })
    .lean();

  if (updated) {
    return {
      ok: true,
      user: { id: String(updated._id), name: updated.name, email: updated.email },
    };
  }

  const previous = await User.findOne({ emailVerificationLastHash: hash })
    .select({ emailVerificationLastStatus: 1 })
    .lean();
  if (previous) {
    return {
      ok: false,
      reason: previous.emailVerificationLastStatus === "expired" ? "expired" : "already_verified",
    };
  }

  const expired = await User.findOneAndUpdate(
    {
      emailVerificationHash: hash,
      $or: [
        { emailVerificationExpiresAt: { $lte: now } },
        { emailVerificationExpiresAt: { $exists: false } },
      ],
    },
    {
      $set: {
        emailVerificationLastHash: hash,
        emailVerificationLastStatus: "expired",
        emailVerificationLastUsedAt: now,
      },
      $unset: { emailVerificationHash: 1, emailVerificationExpiresAt: 1 },
    },
  )
    .select({ _id: 1 })
    .lean();

  if (expired) return { ok: false, reason: "expired" };

  return { ok: false, reason: "invalid" };
}

export async function issuePasswordResetToken(
  email: string,
): Promise<{ token: string; name: string; email: string } | null> {
  await connectToDatabase();

  // Google-only accounts have no local password. Do not invent one through a
  // reset link; the response stays generic either way.
  const user = await User.findOne({ email })
    .select({ name: 1, email: 1, passwordHash: 1 })
    .lean();
  if (!user?.passwordHash) return null;

  const token = createEmailToken();
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordResetHash: hashEmailToken(token),
        passwordResetExpiresAt: tokenExpiry(PASSWORD_RESET_TTL_MS),
      },
    },
  );

  return { token, name: user.name, email: user.email };
}

export async function consumePasswordResetToken(
  token: string,
  newPassword: string,
): Promise<TokenResult> {
  await connectToDatabase();
  const hash = hashEmailToken(token);
  const now = new Date();

  const pending = await User.findOne({
    passwordResetHash: hash,
    passwordResetExpiresAt: { $gt: now },
  })
    .select({ name: 1, email: 1 })
    .lean();

  if (!pending) {
    const expired = await User.findOne({ passwordResetHash: hash })
      .select({ passwordResetExpiresAt: 1 })
      .lean();
    if (expired) {
      await User.updateOne(
        { _id: expired._id, passwordResetHash: hash },
        { $unset: { passwordResetHash: 1, passwordResetExpiresAt: 1 } },
      );
      return { ok: false, reason: isExpired(expired.passwordResetExpiresAt) ? "expired" : "invalid" };
    }
    return { ok: false, reason: "invalid" };
  }

  const passwordHash = await hashPassword(newPassword);
  const updated = await User.findOneAndUpdate(
    {
      _id: pending._id,
      passwordResetHash: hash,
      passwordResetExpiresAt: { $gt: new Date() },
    },
    {
      $set: { passwordHash, passwordChangedAt: now },
      $unset: { passwordResetHash: 1, passwordResetExpiresAt: 1 },
    },
  )
    .select({ _id: 1 })
    .lean();

  if (!updated) return { ok: false, reason: "invalid" };

  // A password reset ends every session, including the one that requested it.
  await revokeUserSessions(String(pending._id));

  return {
    ok: true,
    user: { id: String(pending._id), name: pending.name, email: pending.email },
  };
}
