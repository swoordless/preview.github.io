import { connectToDatabase } from "@/lib/db/mongoose";
import { Discount } from "@/lib/db/models/discount";
import { Order } from "@/lib/db/models/order";

import { fulfillOrder } from "./fulfillment";

/**
 * The single place an order becomes paid, whichever provider confirmed it.
 *
 * PayPal confirms in the browser (capture) but a webhook may also fire, and
 * Stripe confirms in the browser *and* by webhook. Both paths land here, so the
 * order is claimed exactly once before print fulfillment runs — no double
 * dispatch to the print provider.
 */

export type PaymentProvider = "paypal" | "stripe";

export interface PaidOrderInput {
  orderId: string;
  provider: PaymentProvider;
  /** PayPal order id or Stripe PaymentIntent id, as the provider reported it. */
  reference: string;
  /** Amount actually captured, in cents. */
  amount: number;
  payerEmail?: string;
  payerName?: string;
  captureId?: string;
}

export type SettleResult =
  | { ok: true; orderId: string; alreadySettled: boolean }
  | { ok: false; error: string; status: number };

export async function markOrderPaid(input: PaidOrderInput): Promise<SettleResult> {
  await connectToDatabase();

  const order = await Order.findById(input.orderId).catch(() => null);
  if (!order) {
    return { ok: false, error: "Order not found.", status: 404 };
  }
  if (order.status === "captured") {
    return { ok: true, orderId: order._id.toString(), alreadySettled: true };
  }

  // Never trust a provider-reported amount; it has to match what we quoted.
  if (input.amount !== order.total) {
    order.status = "failed";
    order.paymentError = `Captured ${input.amount} does not match order total ${order.total}.`;
    await order.save();
    return {
      ok: false,
      error: "Captured amount does not match order total.",
      status: 409,
    };
  }

  // Claim the order before fulfilling it. If a webhook and the browser
  // confirmation arrive together, only one of them wins this update.
  const setFields: Record<string, unknown> = {
    status: "captured",
    paymentProvider: input.provider,
    paymentReference: input.reference,
  };

  if (input.provider === "stripe") {
    setFields.stripePaymentIntentId = input.reference;
  } else {
    setFields.paypalOrderId = input.reference;
  }
  if (input.captureId) setFields.paypalCaptureId = input.captureId;
  if (input.payerEmail) setFields.payerEmail = input.payerEmail;
  if (input.payerName) setFields.payerName = input.payerName;

  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, status: { $ne: "captured" } },
    { $set: setFields, $unset: { paymentError: "" } },
    { new: true },
  );

  if (!claimed) {
    return { ok: true, orderId: order._id.toString(), alreadySettled: true };
  }

  // Only a claimed (newly paid) order reaches this point, so a code is counted
  // once even when the browser and the provider webhook both report the sale.
  if (claimed.discountCode) {
    await Discount.updateOne(
      { code: claimed.discountCode },
      { $inc: { uses: 1 } },
    ).catch(() => undefined);
  }

  // Fulfillment is best-effort by design: the payment already succeeded, so a
  // print-provider failure is recorded on the order instead of thrown.
  await fulfillOrder(claimed);
  await claimed.save();

  return { ok: true, orderId: claimed._id.toString(), alreadySettled: false };
}

/** Records a declined, cancelled or abandoned payment without touching paid orders. */
export async function markOrderFailed(orderId: string, reason: string): Promise<void> {
  await connectToDatabase();
  await Order.updateOne(
    { _id: orderId, status: { $nin: ["captured", "refunded"] } },
    { $set: { status: "failed", paymentError: reason } },
  ).catch(() => undefined);
}
