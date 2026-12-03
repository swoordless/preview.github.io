import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { requireUser } from "@/lib/auth/session";
import { Order } from "@/lib/db/models/order";
import { connectToDatabase } from "@/lib/db/mongoose";
import { isOrderOwner } from "@/lib/orders/ownership";
import { markOrderPaid } from "@/lib/orders/settle";
import { getStripe } from "@/lib/stripe/client";
import { isStripeConfigured } from "@/lib/stripe/config";
import { guard } from "@/lib/security/guard";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Verifies a card payment from the browser and settles the order immediately.
 *
 * Stripe's webhook is the authoritative path, but it can land a second or two
 * after the customer is back on our page. Asking Stripe directly here means the
 * account screen is correct the moment the payment completes; the webhook stays
 * as the safety net for redirects, closed tabs and network drops.
 */
export async function POST(request: Request) {
  const blocked = guard(request, {
    name: "stripe-confirm",
    limit: 40,
    windowMs: 10 * 60 * 1000,
  });
  if (blocked) return blocked;

  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Card payments are not configured yet." },
      { status: 503, headers: NO_STORE },
    );
  }

  const user = await requireUser("/checkout");

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON body." }, { status: 400, headers: NO_STORE });
  }

  const orderId = (payload as { orderId?: string })?.orderId;
  if (!orderId || typeof orderId !== "string") {
    return NextResponse.json({ error: "Missing orderId." }, { status: 400, headers: NO_STORE });
  }

  await connectToDatabase();
  const order = await Order.findById(orderId).catch(() => null);
  if (!order || !isOrderOwner(user.id, order.userId)) {
    return NextResponse.json({ error: "Order not found." }, { status: 404, headers: NO_STORE });
  }

  if (order.status === "captured") {
    return NextResponse.json({ ok: true, alreadySettled: true }, { headers: NO_STORE });
  }

  if (!order.stripePaymentIntentId) {
    return NextResponse.json(
      { error: "This order has no card payment." },
      { status: 409, headers: NO_STORE },
    );
  }

  const intent = await getStripe().paymentIntents.retrieve(
    order.stripePaymentIntentId,
    { expand: ["latest_charge"] },
  );

  if (intent.status !== "succeeded") {
    return NextResponse.json(
      { ok: false, status: intent.status },
      { status: 202, headers: NO_STORE },
    );
  }

  const charge = intent.latest_charge as Stripe.Charge | null;
  const result = await markOrderPaid({
    orderId: order._id.toString(),
    provider: "stripe",
    reference: intent.id,
    amount: intent.amount_received || intent.amount,
    payerEmail: intent.receipt_email ?? charge?.billing_details?.email ?? undefined,
    payerName: charge?.billing_details?.name ?? undefined,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
  }

  return NextResponse.json(
    { ok: true, orderId: result.orderId, alreadySettled: result.alreadySettled },
    { headers: NO_STORE },
  );
}
