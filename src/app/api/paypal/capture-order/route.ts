import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/session";
import { Order } from "@/lib/db/models/order";
import { connectToDatabase } from "@/lib/db/mongoose";
import { isOrderOwner } from "@/lib/orders/ownership";
import { markOrderPaid } from "@/lib/orders/settle";
import { capturePayPalOrder } from "@/lib/paypal/client";
import { isPayPalConfigured } from "@/lib/paypal/config";
import { guard } from "@/lib/security/guard";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function POST(request: Request) {
  const blocked = guard(request, {
    name: "paypal-capture",
    limit: 30,
    windowMs: 10 * 60 * 1000,
  });
  if (blocked) return blocked;

  if (!isPayPalConfigured()) {
    return NextResponse.json(
      { error: "Payments are not configured yet." },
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
  const order = await Order.findOne({ paypalOrderId: orderId });
  if (!order || !isOrderOwner(user.id, order.userId)) {
    return NextResponse.json({ error: "Order not found." }, { status: 404, headers: NO_STORE });
  }
  if (order.status === "captured") {
    return NextResponse.json({ ok: true, alreadyCaptured: true }, { headers: NO_STORE });
  }

  const capture = await capturePayPalOrder(orderId);
  const captureUnit = capture.purchase_units?.[0]?.payments?.captures?.[0];

  if (capture.status !== "COMPLETED" || !captureUnit || captureUnit.status !== "COMPLETED") {
    order.status = "failed";
    order.paymentError = "PayPal did not report a completed capture.";
    await order.save();
    return NextResponse.json(
      { error: "Payment was not completed." },
      { status: 402, headers: NO_STORE },
    );
  }

  const capturedAmount = Math.round(parseFloat(captureUnit.amount.value) * 100);
  const payer = (capture as {
    payer?: {
      email_address?: string;
      name?: { given_name?: string; surname?: string };
    };
  }).payer;

  const payerName =
    [payer?.name?.given_name, payer?.name?.surname].filter(Boolean).join(" ").trim() ||
    undefined;

  // Amount verification, the capture record and print fulfillment all happen in
  // markOrderPaid so PayPal and Stripe settle orders the same way.
  const result = await markOrderPaid({
    orderId: order._id.toString(),
    provider: "paypal",
    reference: orderId,
    amount: capturedAmount,
    payerEmail: payer?.email_address,
    payerName,
    captureId: captureUnit.id,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status, headers: NO_STORE },
    );
  }

  return NextResponse.json(
    { ok: true, orderId: result.orderId, captureId: captureUnit.id },
    { headers: NO_STORE },
  );
}
