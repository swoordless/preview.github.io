import { siteConfig } from "../config/site";
import { emailAddresses } from "./addresses";

/**
 * Central configuration for transactional email.
 *
 * Secrets are read only on the server. Email is optional at runtime: when the
 * provider is not configured, auth routes keep working and simply report that
 * no message was sent, rather than failing account creation or sign-in.
 */
export interface EmailConfig {
  apiKey: string | null;
  from: string | null;
  /** Customer-facing support address used in templates and help pages. */
  supportEmail: string;
  /** Business, legal and partnership address. */
  businessEmail: string;
  appUrl: string | null;
  isConfigured: boolean;
}

function clean(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/**
 * Links in emails must point at the environment that sent them. In local dev
 * with no explicit URL, localhost is the safe default; using the production
 * alias here would send verification links to the wrong deployment.
 */
function publicOrigin(): string {
  const explicit =
    clean(process.env.APP_URL) ??
    clean(process.env.NEXT_PUBLIC_SITE_URL) ??
    clean(process.env.NEXT_PUBLIC_APP_URL);
  if (explicit) return explicit;

  const vercelUrl = clean(process.env.VERCEL_URL);
  if (vercelUrl) return `https://${vercelUrl}`;

  if (process.env.NODE_ENV === "production") return siteConfig.url;
  return "http://localhost:3000";
}

export function emailConfig(): EmailConfig {
  const apiKey = clean(process.env.RESEND_API_KEY);
  const from = clean(process.env.EMAIL_FROM);
  const supportEmail =
    clean(process.env.SUPPORT_EMAIL) ?? emailAddresses.support;
  const businessEmail =
    clean(process.env.BUSINESS_EMAIL) ?? emailAddresses.business;
  const rawUrl = publicOrigin();

  let appUrl: string | null = null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      appUrl = parsed.origin;
    }
  } catch {
    // A malformed APP_URL is treated as "not configured" instead of producing
    // broken links inside emails.
  }

  return {
    apiKey,
    from,
    supportEmail,
    businessEmail,
    appUrl,
    isConfigured: Boolean(apiKey && from && appUrl),
  };
}

export function isEmailConfigured(): boolean {
  return emailConfig().isConfigured;
}

/** Absolute URL for a storefront path, using the configured public origin. */
export function emailAppUrl(pathname: string): string | null {
  const { appUrl } = emailConfig();
  if (!appUrl) return null;
  return new URL(pathname, appUrl).toString();
}
