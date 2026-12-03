import { createHash, randomBytes } from "node:crypto";

/**
 * Single-use email tokens.
 *
 * The raw token exists only in the link we email. The database stores just its
 * SHA-256 hash, exactly like login sessions, so a database read cannot be used
 * to activate a pending verification or reset a password.
 */

export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

export const EMAIL_VERIFICATION_TTL_HOURS = EMAIL_VERIFICATION_TTL_MS / (60 * 60 * 1000);
export const PASSWORD_RESET_TTL_MINUTES = PASSWORD_RESET_TTL_MS / (60 * 1000);

const TOKEN_BYTES = 32;

export function createEmailToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

export function hashEmailToken(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

export function tokenExpiry(ttlMs: number): Date {
  return new Date(Date.now() + ttlMs);
}

export function isExpired(expiresAt: Date | null | undefined): boolean {
  return !expiresAt || expiresAt.getTime() <= Date.now();
}
