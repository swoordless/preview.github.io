import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/session";
import { Order } from "@/lib/db/models/order";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  CheckoutValidationError,
  prepareCheckout,
} from "@/lib/orders/prepare-checkout";
import { createPayPalOrder } from "@/lib/paypal/client";
import { isPayPalConfigured, paypalClientId } from "@/lib/paypal/config";
import { guard } from "@/lib/security/guard";

const NO_STORE = { "Cache-Control": "no-store" } as const;

function centsToPayPal(value: number): string {
  return (value / 100).toFixed(2);
}

export async function POST(request: Request) {
  const blocked = guard(request, {
    name: "paypal-create",
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (blocked) return blocked;

  if (!isPayPalConfigured()) {
    return NextResponse.json(
      { error: "Payments are not configured yet. Add PayPal credentials to enable checkout." },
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

  // Every price, colour and quantity is rebuilt from the catalog: the browser
  // copy of the cart is only ever a suggestion.
  let prepared;
  try {
    prepared = await prepareCheckout(payload);
  } catch (error) {
    if (error instanceof CheckoutValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400, headers: NO_STORE });
    }
    throw error;
  }

  const origin =
    request.headers.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000";
  const referenceId = `forma-${Date.now()}`;

  const paypalOrder = await createPayPalOrder({
    referenceId,
    amount: {
      currency_code: "USD",
      value: centsToPayPal(prepared.totals.total),
      breakdown: {
        item_total: {
          currency_code: "USD",
          value: centsToPayPal(prepared.totals.subtotal),
        },
        shipping: {
          currency_code: "USD",
          value: centsToPayPal(prepared.totals.shipping),
        },
        ...(prepared.totals.discount > 0
          ? {
              discount: {
                currency_code: "USD",
                value: centsToPayPal(prepared.totals.discount),
              },
            }
          : {}),
      },
    },
    items: prepared.items.map((item) => ({
      name: `${item.name} — ${item.colorName}, ${item.finishName}`,
      unit_amount: { currency_code: "USD", value: centsToPayPal(item.unitPrice) },
      quantity: String(item.quantity),
      sku: `${item.slug}:${item.colorSlug}:${item.phoneModelId}:${item.finishSlug}`,
    })),
    returnUrl: `${origin}/success`,
    cancelUrl: `${origin}/cancel`,
  });

  await connectToDatabase();
  await Order.create({
    userId: user.id,
    paymentProvider: "paypal",
    paypalOrderId: paypalOrder.id,
    paymentReference: paypalOrder.id,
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

  return NextResponse.json(
    { orderId: paypalOrder.id, clientId: paypalClientId() },
    { headers: NO_STORE },
  );
}
