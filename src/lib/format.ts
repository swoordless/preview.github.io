/**
 * Formatting helpers.
 *
 * A single explicit locale is used on the server and the client so that
 * prices render identically during SSR and hydration (no locale drift).
 */

export const STORE_CURRENCY = "USD";
const LOCALE = "en-US";

export function formatPrice(
  amountInCents: number,
  currency: string = STORE_CURRENCY,
): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountInCents / 100);
}

/** Compact price for tight UI (e.g. `$34` instead of `$34.00`). */
export function formatPriceShort(amountInCents: number): string {
  const hasCents = amountInCents % 100 !== 0;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: STORE_CURRENCY,
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(amountInCents / 100);
}

export function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(LOCALE, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

export function pluralize(count: number, singular: string, plural?: string) {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}
