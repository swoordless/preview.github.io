import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { markOrderFailed, markOrderPaid } from "@/lib/orders/settle";
import { getStripe } from "@/lib/stripe/client";
import { isStripeConfigured, stripeWebhookSecret } from "@/lib/stripe/config";

/**
 * Stripe webhook.
 *
 * This is the only path that catches payments completed after the customer
 * closed the tab or lost their connection, so it must stay free of any
 * dependency on the browser session. The signature is verified against the raw
 * request body — parsing the JSON first would invalidate it.
 */
export async function POST(request: Request) {
  const secret = stripeWebhookSecret();
  if (!isStripeConfigured() || !secret) {
    return NextResponse.json(
      { error: "Stripe webhooks are not configured." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature." }, { status: 400 });
  }

  const body = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch (error) {
    return NextResponse.json(
      {
        error: `Webhook signature verification failed: ${
          error instanceof Error ? error.message : "unknown"
        }`,
      },
      { status: 400 },
    );
  }

  switch (event.type) {
    case "payment_intent.succeeded": {
      const intent = event.data.object;
      const orderId = intent.metadata?.orderId;
      if (!orderId) {
        // Not one of ours (or created before orders were attached): acknowledge
        // so Stripe stops retrying, but do not invent an order for it.
        return NextResponse.json({ received: true, ignored: "no orderId metadata" });
      }

      await markOrderPaid({
        orderId,
        provider: "stripe",
        reference: intent.id,
        amount: intent.amount_received || intent.amount,
        payerEmail: intent.receipt_email ?? undefined,
      });
      break;
    }

    case "payment_intent.payment_failed": {
      const intent = event.data.object;
      const orderId = intent.metadata?.orderId;
      if (orderId) {
        await markOrderFailed(
          orderId,
          intent.last_payment_error?.message ?? "Card payment failed.",
        );
      }
      break;
    }

    case "payment_intent.canceled": {
      const intent = event.data.object;
      const orderId = intent.metadata?.orderId;
      if (orderId) {
        await markOrderFailed(orderId, "Payment was cancelled before it completed.");
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
