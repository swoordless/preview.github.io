/**
 * Official Foldren mailboxes.
 *
 * These are non-secret, public addresses. Keep them here so storefront pages,
 * email templates and server configuration cannot drift apart. Environment
 * variables may override the support/business addresses where noted, but the
 * defaults below are the canonical values.
 */
export const emailAddresses = {
  /** Automated transactional mail. Used as `EMAIL_FROM` in Resend. */
  notifications: "notifications@foldren.store",
  /** Customer support and contact. Shown in footers, templates and help pages. */
  support: "contact@foldren.store",
  /** Business, legal and partnership enquiries. */
  business: "studio@foldren.store",
} as const;

/** Default Resend sender, e.g. `Foldren <notifications@foldren.store>`. */
export function defaultEmailFrom(name: string): string {
  return `${name} <${emailAddresses.notifications}>`;
}
