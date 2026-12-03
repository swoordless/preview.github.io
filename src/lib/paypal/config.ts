/**
 * PayPal configuration.
 *
 * Payments are DISABLED by default. Nothing is charged unless both
 * PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are set, and PAYPAL_ENV is "live"
 * for production. In every other case the storefront shows an honest
 * "payments not configured" state instead of a fake button.
 */

export function paypalBaseUrl(): string {
  return process.env.PAYPAL_ENV === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

export function paypalClientId(): string {
  return (
    process.env.PAYPAL_CLIENT_ID ??
    process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ??
    ""
  );
}

export function isPayPalConfigured(): boolean {
  return Boolean(
    paypalClientId() && process.env.PAYPAL_CLIENT_SECRET,
  );
}

export function paypalClientSecret(): string {
  return process.env.PAYPAL_CLIENT_SECRET ?? "";
}
