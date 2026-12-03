import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/session";
import { Order } from "@/lib/db/models/order";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  CheckoutValidationError,
  prepareCheckout,
} from "@/lib/orders/prepare-checkout";
import { getStripe } from "@/lib/stripe/client";
import { isStripeConfigured } from "@/lib/stripe/config";
import { guard } from "@/lib/security/guard";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Opens a card payment for the current cart.
 *
 * The amount is rebuilt from the catalog here — never sent by the browser — and
 * an order row is created first so the PaymentIntent always has an order to
 * settle against, even if the customer closes the tab mid-payment.
 */
export async function POST(request: Request) {
  const blocked = guard(request, {
    name: "stripe-intent",
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (blocked) return blocked;

  if (!isStripeConfigured()) {
    return NextResponse.json(
      {
        error:
          "Card payments are not configured yet. Add Stripe keys to enable checkout.",
      },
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

  let prepared;
  try {
    prepared = await prepareCheckout(payload);
  } catch (error) {
    if (error instanceof CheckoutValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400, headers: NO_STORE });
    }
    throw error;
  }

  await connectToDatabase();

  const order = await Order.create({
    userId: user.id,
    paymentProvider: "stripe",
    status: "created",
    items: prepared.items,
    subtotal: prepared.totals.subtotal,
    shipping: prepared.totals.shipping,
    discount: prepared.totals.discount,
    discountCode: prepared.discountCode ?? undefined,
    total: prepared.totals.total,
    currency: "USD",
    shippingMethodId: prepared.shippingMethodId,
    shippingRegion: prepared.shippingRegion,
    shippingItemCount: prepared.totals.itemCount,
    shippingAddress: prepared.shippingAddress,
  });

  try {
    const intent = await getStripe().paymentIntents.create(
      {
        amount: prepared.totals.total,
        currency: "usd",
        automatic_payment_methods: { enabled: true },
        description: `Foldren order ${order._id.toString()}`,
        receipt_email: prepared.shippingAddress?.email,
        metadata: {
          orderId: order._id.toString(),
          userId: String(user.id),
        },
      },
      { idempotencyKey: `forma-intent-${order._id.toString()}` },
    );

    if (!intent.client_secret) {
      return NextResponse.json(
        { error: "Stripe did not return a client secret." },
        { status: 502, headers: NO_STORE },
      );
    }

    order.stripePaymentIntentId = intent.id;
    order.paymentReference = intent.id;
    await order.save();

    return NextResponse.json(
      {
        orderId: order._id.toString(),
        clientSecret: intent.client_secret,
        amount: prepared.totals.total,
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    order.status = "failed";
    order.paymentError = `Could not start the card payment: ${
      error instanceof Error ? error.message : "unknown"
    }`;
    await order.save().catch(() => undefined);

    return NextResponse.json(
      { error: "Could not start the card payment. Please try again." },
      { status: 502, headers: NO_STORE },
    );
  }
}
