import { createHash, randomBytes } from "node:crypto";

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { isAdminEmail } from "@/lib/auth/admin";
import { safeNextPath } from "@/lib/auth/paths";
import { canAccessAdmin, needsEmailVerification } from "@/lib/auth/verification-access";
import { Session } from "@/lib/db/models/session";
import { User } from "@/lib/db/models/user";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongoose";

export { safeNextPath };

/**
 * Session handling.
 *
 * A session is an opaque 256-bit token in an httpOnly cookie. Only its SHA-256
 * hash is persisted, so the raw token never exists outside the browser. All
 * reads validate the expiry, which means a late TTL sweep can never keep
 * someone signed in past their deadline.
 */

export const SESSION_COOKIE = "forma_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const TOKEN_BYTES = 32;
const MAX_USER_AGENT = 300;

export type AuthRole = "customer" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: AuthRole;
  createdAt: Date;
  emailVerifiedAt: Date | null;
  oauthEmailVerified: boolean;
  hasPassword: boolean;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

/** Creates a session row and writes the cookie. Route Handlers only. */
export async function createSession(
  userId: string,
  userAgent?: string | null,
): Promise<void> {
  await connectToDatabase();

  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await Session.create({
    tokenHash: hashToken(token),
    userId,
    expiresAt,
    userAgent: userAgent?.slice(0, MAX_USER_AGENT) || undefined,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Deletes the current session row and clears the cookie. Route Handlers only. */
export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (token && isDatabaseConfigured()) {
    await connectToDatabase();
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }

  store.delete(SESSION_COOKIE);
}

export async function revokeUserSessions(userId: string): Promise<void> {
  await connectToDatabase();
  await Session.deleteMany({ userId });
}

/**
 * Reads the signed-in user for the current request, or null.
 *
 * Never throws when the database is not configured: pages stay renderable in
 * a fresh clone without `MONGODB_URI`, they simply behave as signed out.
 */
export async function getSessionUser(): Promise<AuthUser | null> {
  if (!isDatabaseConfigured()) return null;

  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  await connectToDatabase();

  const session = await Session.findOne({ tokenHash: hashToken(token) })
    .select({ userId: 1, expiresAt: 1 })
    .lean();

  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await Session.deleteOne({ _id: session._id });
    return null;
  }

  const user = await User.findById(session.userId)
    .select({
      email: 1,
      name: 1,
      createdAt: 1,
      emailVerifiedAt: 1,
      oauthEmailVerified: 1,
      passwordHash: 1,
    })
    .lean();

  if (!user) {
    await Session.deleteOne({ _id: session._id });
    return null;
  }

  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    // The allowlist is the source of truth, so removing an email revokes
    // admin access without touching the database.
    role: isAdminEmail(user.email) ? "admin" : "customer",
    createdAt: user.createdAt,
    emailVerifiedAt: user.emailVerifiedAt ?? null,
    oauthEmailVerified: Boolean(user.oauthEmailVerified),
    hasPassword: Boolean(user.passwordHash),
  };
}

/** Page-level guard: sends anonymous visitors to sign in, then back. */
export async function requireUser(nextPath: string): Promise<AuthUser> {
  const user = await getSessionUser();

  if (!user) {
    redirect(`/account?next=${encodeURIComponent(nextPath)}`);
  }

  return user;
}

/**
 * Admin guard. Anonymous visitors are sent to sign in; signed-in customers get
 * a 404 so the panel's existence is not advertised.
 */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await getSessionUser();

  if (!user) {
    redirect("/account?next=%2Fadmin");
  }

  if (!canAccessAdmin(user)) {
    // An allowlisted address can be registered before its inbox is controlled.
    // Route that session through verification instead of granting admin access.
    if (user.role === "admin" && needsEmailVerification(user)) {
      redirect("/verify-email?next=%2Fadmin");
    }
    notFound();
  }

  return user;
}
