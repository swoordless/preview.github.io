/**
 * Payment fields shared by the account and admin order lists, which predate
 * multiple payment providers.
 */
export interface OrderPaymentRefs {
  paymentProvider?: string | null;
  paymentReference?: string | null;
  paypalOrderId?: string | null;
  stripePaymentIntentId?: string | null;
}

export function orderReference(order: OrderPaymentRefs): string {
  return (
    order.paymentReference ??
    order.stripePaymentIntentId ??
    order.paypalOrderId ??
    "—"
  );
}

export function paymentProviderLabel(order: OrderPaymentRefs): string {
  if (order.paymentProvider === "stripe") return "Card";
  if (order.paymentProvider === "paypal") return "PayPal";
  // Orders created before the provider field existed were all PayPal.
  return order.paypalOrderId ? "PayPal" : "—";
}
