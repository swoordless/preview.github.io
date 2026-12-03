import { emailAppUrl } from "./config";

/**
 * Canonical, server-built links for transactional email.
 *
 * The origin always comes from `APP_URL`, never from a request header, so a
 * link in an email cannot be redirected to an attacker-controlled host.
 */

export const VERIFICATION_PATH = "/verify-email";

export function authLink(pathname: string, token: string): string | null {
  const base = emailAppUrl(pathname);
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set("token", token);
  return url.toString();
}

export function verificationLink(token: string): string | null {
  return authLink(VERIFICATION_PATH, token);
}
