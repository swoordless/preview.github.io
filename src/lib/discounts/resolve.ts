import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongoose";
import { Discount } from "@/lib/db/models/discount";
import { formatPrice } from "@/lib/format";

import { discountAmount, type DiscountRule } from "./amount";

export interface ResolvedDiscount extends DiscountRule {
  code: string;
  discountCents: number;
  description: string | null;
}

/** A code the customer can fix, as opposed to a server fault. */
export class DiscountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiscountError";
  }
}

/**
 * Looks a code up and prices it against a subtotal. Used by the checkout
 * preview and again by `prepareCheckout` before any charge, so the amount
 * shown and the amount charged come from the same rules.
 */
export async function resolveDiscount(
  code: string,
  subtotalCents: number,
): Promise<ResolvedDiscount> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) throw new DiscountError("Enter a discount code.");

  if (!isDatabaseConfigured()) {
    throw new DiscountError("Discount codes are not available right now.");
  }

  await connectToDatabase();
  const doc = await Discount.findOne({ code: normalized }).lean();

  if (!doc || !doc.active) throw new DiscountError("That code is not valid.");
  if (doc.expiresAt && new Date(doc.expiresAt).getTime() < Date.now()) {
    throw new DiscountError("That code has expired.");
  }
  if (doc.maxUses != null && doc.uses >= doc.maxUses) {
    throw new DiscountError("That code has been used up.");
  }
  if (subtotalCents < (doc.minOrderCents ?? 0)) {
    throw new DiscountError(
      `That code needs an order of at least ${formatPrice(doc.minOrderCents ?? 0)}.`,
    );
  }

  const rule: DiscountRule = {
    type: doc.type === "fixed" ? "fixed" : "percent",
    value: Number(doc.value),
  };
  const discountCents = discountAmount(rule, subtotalCents);
  if (discountCents <= 0) throw new DiscountError("That code has no discount to apply.");

  return {
    ...rule,
    code: normalized,
    discountCents,
    description: doc.description ?? null,
  };
}
