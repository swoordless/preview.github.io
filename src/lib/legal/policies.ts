/**
 * Policy versions.
 *
 * A consent record is only valid for the version of the cookie policy that was
 * shown when the visitor made the choice. Bump the relevant version whenever
 * the substance of a policy changes, so stored consent can be recognised as
 * stale and the banner is shown again.
 *
 * The cookie policy version is also the `policyVersion` written into every
 * consent record (see `src/lib/consent/types.ts`).
 */

export const POLICY_VERSIONS = {
  privacy: "2026-11-24",
  terms: "2026-11-18",
  cookies: "2026-11-24",
  refunds: "2026-11-18",
} as const;

export type PolicyKey = keyof typeof POLICY_VERSIONS;

/**
 * Human-readable date for each policy. Privacy and cookies changed when Google
 * sign-in was added; the other pages keep their original review date.
 */
export const POLICY_LAST_UPDATED_BY_KEY = {
  privacy: "24 November 2026",
  terms: "18 November 2026",
  cookies: "24 November 2026",
  refunds: "18 November 2026",
} as const satisfies Record<PolicyKey, string>;

/** Fallback for pages that are not a versioned policy. */
export const POLICY_LAST_UPDATED = "18 November 2026";

/** The version a consent record must match to be considered current. */
export const COOKIE_POLICY_VERSION = POLICY_VERSIONS.cookies;

/** Single source for the four policy routes, used by the footer and tests. */
export const POLICY_LINKS = [
  { key: "privacy", label: "Privacy policy", href: "/privacy" },
  { key: "terms", label: "Terms & conditions", href: "/terms" },
  { key: "cookies", label: "Cookie policy", href: "/cookies" },
  { key: "refunds", label: "Refund policy", href: "/refund-policy" },
] as const satisfies ReadonlyArray<{
  key: PolicyKey;
  label: string;
  href: string;
}>;
