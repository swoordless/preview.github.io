/**
 * Admin access.
 *
 * Admins are ordinary accounts whose email appears in the `ADMIN_EMAILS`
 * environment variable (comma separated). Keeping the allowlist in the
 * environment means nobody has to share a password in chat, and access can be
 * revoked by editing one variable.
 *
 * The variable is read at call time, not at module load, so a redeploy is not
 * required to pick up a change in a long-lived server process.
 */
export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  return getAdminEmails().includes(email.trim().toLowerCase());
}

export function isAdminConfigured(): boolean {
  return getAdminEmails().length > 0;
}
