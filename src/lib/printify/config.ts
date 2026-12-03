/**
 * Printify configuration.
 *
 * Printify is an alternative print-on-demand backend. Nothing is sent to
 * Printify unless PRINTIFY_API_TOKEN and PRINTIFY_SHOP_ID are configured.
 */

export function isPrintifyConfigured(): boolean {
  return Boolean(process.env.PRINTIFY_API_TOKEN && process.env.PRINTIFY_SHOP_ID);
}

export function printifyToken(): string {
  return process.env.PRINTIFY_API_TOKEN ?? "";
}

export function printifyShopId(): string {
  return process.env.PRINTIFY_SHOP_ID ?? "";
}

/** Numeric shop id, or undefined when unset/malformed. Never coerces "" to 0. */
export function printifyShopIdNumber(): number | undefined {
  const raw = printifyShopId().trim();
  if (!/^\d+$/.test(raw)) return undefined;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

/** Shared secret configured on the Printify webhook subscription. */
export function printifyWebhookSecret(): string | undefined {
  return process.env.PRINTIFY_WEBHOOK_SECRET || undefined;
}

const DEFAULT_PRINTIFY_BASE = "https://api.printify.com/v1";

/** Optional server-only API base override, with the documented default. */
export function printifyApiBase(): string {
  const configured = process.env.PRINTIFY_API_BASE_URL?.trim();
  if (!configured || !/^https?:\/\//i.test(configured)) {
    return DEFAULT_PRINTIFY_BASE;
  }
  return configured.replace(/\/+$/, "");
}
