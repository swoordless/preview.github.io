/**
 * Pure verification rules shared by pages and API routes.
 *
 * Keeping this module free of database and Next.js imports lets the policy be
 * tested directly. Provider-verified OAuth users are never asked to repeat
 * verification that Google already performed.
 */

export type VerificationState =
  | "verified"
  | "already_verified"
  | "expired"
  | "invalid"
  | "failed";

export type VerificationReason =
  | "verified"
  | "already_verified"
  | "expired"
  | "invalid"
  | "error";

interface VerificationFlags {
  emailVerifiedAt?: Date | null;
  oauthEmailVerified?: boolean | null;
  hasPassword?: boolean | null;
}

interface AdminAccessFlags extends VerificationFlags {
  role?: string | null;
}

export function needsEmailVerification(user: VerificationFlags): boolean {
  if (user.emailVerifiedAt || user.oauthEmailVerified) return false;
  return Boolean(user.hasPassword);
}

/**
 * Admin capability requires both the allowlisted role and proof that the
 * account controls the inbox. Registration must never confer privileged
 * access to an unclaimed allowlisted address.
 */
export function canAccessAdmin(user: AdminAccessFlags): boolean {
  return user.role === "admin" && !needsEmailVerification(user);
}

export function verificationStateForReason(reason: VerificationReason): VerificationState {
  switch (reason) {
    case "verified":
      return "verified";
    case "already_verified":
      return "already_verified";
    case "expired":
      return "expired";
    case "invalid":
      return "invalid";
    default:
      return "failed";
  }
}
