import { Resend } from "resend";

import { emailConfig } from "./config";

/**
 * The only place that talks to Resend.
 *
 * The API key is read from the server environment, never from a NEXT_PUBLIC_
 * variable and never from client code. Delivery failures are returned as a
 * result instead of throwing through an auth route: a provider outage must not
 * break registration or sign-in.
 */

export type EmailDelivery =
  | { ok: true; id: string | null }
  | { ok: false; reason: "unconfigured" | "failed" };

/** Resend category tag. Never used to decide whether a message is allowed. */
export type EmailCategory = "auth" | "transactional" | "marketing";

/** Minimal structural type so tests can inject a failing provider. */
type ResendSend = (payload: {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
  tags: { name: string; value: string }[];
}) => Promise<{
  data: { id?: string | null } | null;
  error: {
    name?: string | null;
    message?: string | null;
    statusCode?: number | null;
  } | null;
}>;

export interface EmailSender {
  emails: { send: ResendSend };
}

let client: Resend | null = null;

function getClient(apiKey: string): Resend {
  if (!client) client = new Resend(apiKey);
  return client;
}

function replaceAppUrl(value: string, appUrl: string): string {
  return value.replaceAll("{{APP_URL}}", appUrl);
}

/**
 * Convert a provider error into a fixed, allowlisted diagnostic.
 *
 * Raw Resend messages are never logged because they can echo recipient data.
 * These buckets are enough to tell an unverified sending domain, a bad key and
 * a provider outage apart without writing a token or address to the log.
 */
function safeErrorReason(error: {
  name?: string | null;
  message?: string | null;
  statusCode?: number | null;
}): string {
  const message = error.message?.toLowerCase() ?? "";
  if (message.includes("domain") && message.includes("not verified")) {
    return "domain_not_verified";
  }
  if (message.includes("api key") && message.includes("invalid")) {
    return "invalid_api_key";
  }
  if (message.includes("restricted") || message.includes("full access")) {
    return "restricted_api_key";
  }
  if (message.includes("suppressed")) return "recipient_suppressed";
  if (message.includes("bounce")) return "recipient_bounced";
  if (error.statusCode === 429) return "rate_limited";
  if (error.statusCode && error.statusCode >= 500) return "provider_error";
  return "rejected";
}

export async function deliverEmail(
  {
    to,
    subject,
    html,
    text,
    category = "auth",
  }: {
    to: string;
    subject: string;
    html: string;
    text: string;
    category?: EmailCategory;
  },
  sender?: EmailSender,
): Promise<EmailDelivery> {
  const config = emailConfig();
  if (!config.isConfigured || !config.apiKey || !config.from || !config.appUrl) {
    return { ok: false, reason: "unconfigured" };
  }

  const provider: EmailSender = sender ?? getClient(config.apiKey);

  try {
    const { data, error } = await provider.emails.send({
      from: config.from,
      to: [to],
      subject,
      html: replaceAppUrl(html, config.appUrl),
      text: replaceAppUrl(text, config.appUrl),
      tags: [{ name: "category", value: category }],
    });

    if (error) {
      // Log fixed diagnostics only. No recipient, token, key, raw provider
      // message or message body is written to logs.
      console.error("[email] Resend rejected the request", {
        statusCode: error.statusCode ?? null,
        reason: safeErrorReason(error),
      });
      return { ok: false, reason: "failed" };
    }

    return { ok: true, id: data?.id ?? null };
  } catch {
    // Never log the provider's raw error message: it can echo the recipient or
    // message body. A fixed marker is enough to know delivery failed.
    console.error("[email] Resend request failed", {
      name: "request_failed",
    });
    return { ok: false, reason: "failed" };
  }
}
