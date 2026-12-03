/** A discount's rule, independent of any stored record. */
export interface DiscountRule {
  type: "percent" | "fixed";
  value: number;
}

/**
 * Discount in cents for a subtotal. Never more than the subtotal itself, so a
 * large code can't make the cart pay the customer. The server is the final
 * authority: the browser uses this for the running total, and
 * `resolveDiscount` applies the same maths before a charge.
 */
export function discountAmount(rule: DiscountRule, subtotalCents: number): number {
  const raw =
    rule.type === "fixed"
      ? rule.value
      : Math.round((subtotalCents * rule.value) / 100);
  return Math.max(0, Math.min(Math.round(raw), subtotalCents));
}
