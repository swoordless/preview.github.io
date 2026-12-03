import {
  calculateShipping,
  resolveShippingMethod,
  type ShippingMethodId,
} from "@/lib/commerce/shipping";
import type { CartLine } from "./types";

export interface CartTotals {
  /** Number of physical items (sum of quantities). */
  itemCount: number;
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  /**
   * False when the delivery country is not known yet, so shipping could not be
   * priced. `total` then excludes shipping and the UI must say so rather than
   * showing a number that looks final.
   */
  shippingKnown: boolean;
}

export interface CartTotalsOptions {
  shippingMethodId?: ShippingMethodId;
  /** ISO-3166 alpha-2 code of the delivery address. */
  country?: string | null;
  /** Discount in cents, already validated server-side. */
  discount?: number;
}

/**
 * Single source of truth for cart maths. The cart, the drawer and the checkout
 * API all call this, so the numbers can never drift between screens or between
 * what is shown and what is charged.
 *
 * Shipping is priced per item from the destination region, so without a country
 * it is left at zero and flagged as unknown. Tax is 0 until tax configuration is
 * implemented; the field is present so the order model and UI need not change.
 */
export function calculateCartTotals(
  lines: CartLine[],
  options: CartTotalsOptions = {},
): CartTotals {
  const subtotal = lines.reduce(
    (sum, line) => sum + line.unitPrice * line.quantity,
    0,
  );
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const country = options.country ?? null;
  const shipping = country
    ? calculateShipping(
        resolveShippingMethod(country, options.shippingMethodId),
        itemCount,
      )
    : 0;
  const tax = 0;
  const discount = Math.min(
    Math.max(0, options.discount ?? 0),
    subtotal + shipping,
  );

  return {
    itemCount,
    subtotal,
    shipping,
    tax,
    discount,
    total: Math.max(0, subtotal + shipping + tax - discount),
    shippingKnown: Boolean(country),
  };
}
