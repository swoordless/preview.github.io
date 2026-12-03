"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  PayPalScriptProvider,
  PayPalButtons,
  usePayPalScriptReducer,
} from "@paypal/react-paypal-js";
import { Wallet } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { trackPurchaseOnce } from "@/lib/analytics/track";
import type { CartLine } from "@/lib/cart/types";

export interface ShippingAddress {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postCode: string;
  country: string;
  email: string;
  phone?: string;
  companyName?: string;
}

interface PayPalCheckoutProps {
  clientId: string;
  lines: CartLine[];
  shippingMethodId: string;
  shippingAddress: ShippingAddress | null;
  discountCode: string | null;
  total: number;
}

function ButtonWrapper({
  lines,
  shippingMethodId,
  shippingAddress,
  discountCode,
  total,
}: {
  lines: CartLine[];
  shippingMethodId: string;
  shippingAddress: ShippingAddress | null;
  discountCode: string | null;
  total: number;
}) {
  const { clearCart } = useCart();
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "processing" | "success" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [{ isPending }] = usePayPalScriptReducer();

  const cartPayload = lines.map((l) => ({
    productId: l.productId,
    slug: l.slug,
    name: l.name,
    colorSlug: l.colorSlug,
    colorName: l.colorName,
    finishSlug: l.finishSlug,
    finishName: l.finishName,
    phoneModelId: l.phoneModelId,
    phoneModelName: l.phoneModelName,
    pattern: l.pattern,
    base: l.base,
    accent: l.accent,
    transparent: l.transparent,
    design: l.design,
    unitPrice: l.unitPrice,
    quantity: l.quantity,
  }));

  return (
    <div className="space-y-3">
      {isPending ? (
        <div className="h-12 animate-pulse rounded-full bg-secondary" />
      ) : null}
      <PayPalButtons
        style={{ layout: "vertical", shape: "pill", label: "pay" }}
        disabled={status === "processing" || !shippingAddress}
        createOrder={async () => {
          setStatus("processing");
          setMessage(null);
          const res = await fetch("/api/paypal/create-order", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              lines: cartPayload,
              shippingMethodId,
              shippingAddress,
              discountCode,
            }),
          });
          const payload = (await res.json().catch(() => null)) as
            | { orderId?: string; error?: string }
            | null;
          if (!res.ok || !payload?.orderId) {
            setStatus("error");
            setMessage(payload?.error ?? "Could not start payment.");
            throw new Error(payload?.error ?? "create-order failed");
          }
          return payload.orderId;
        }}
        onApprove={async (data) => {
          const res = await fetch("/api/paypal/capture-order", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: data.orderID }),
          });
          const payload = (await res.json().catch(() => null)) as
            | { ok?: boolean; error?: string }
            | null;
          if (!res.ok || !payload?.ok) {
            setStatus("error");
            setMessage(payload?.error ?? "Payment capture failed.");
            return;
          }
          setStatus("success");
          setMessage("Payment complete. Thank you for your order.");
          trackPurchaseOnce({
            orderId: data.orderID,
            valueCents: total,
            itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
            currency: "USD",
          });
          clearCart();
          router.push(`/success?order_id=${encodeURIComponent(data.orderID)}`);
        }}
        onError={(err) => {
          setStatus("error");
          setMessage(
            (err as { message?: string })?.message || "PayPal error. Please try again.",
          );
        }}
        onCancel={() => {
          setStatus("idle");
          setMessage("Payment cancelled.");
          router.push("/cancel");
        }}
      />
      {status === "processing" ? (
        <p className="text-xs text-muted-foreground">Processing payment…</p>
      ) : null}
      {message ? (
        <p
          className={`text-xs ${
            status === "error" ? "text-destructive" : "text-muted-foreground"
          }`}
          role="status"
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function PayPalCheckout({
  clientId,
  lines,
  shippingMethodId,
  shippingAddress,
  discountCode,
  total,
}: PayPalCheckoutProps) {
  if (!clientId) return null;

  // No address means no delivery price, and PayPal needs the full amount up
  // front. Nothing is loaded until the address on screen has been saved.
  if (!shippingAddress) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white p-5">
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <Wallet className="size-4 text-stone" strokeWidth={1.6} />
          PayPal
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Save your shipping address above to load PayPal. The amount depends on
          where the case goes.
        </p>
      </div>
    );
  }

  return (
    <PayPalScriptProvider
      options={{
        clientId,
        currency: "USD",
        intent: "capture",
        components: "buttons",
        // Keep the wallet to PayPal itself. The "Debit or Credit Card" guest
        // button is disabled because cards are handled by Stripe below, so the
        // customer sees one card form, not two.
        disableFunding: ["card"],
      }}
    >
      <ButtonWrapper
        lines={lines}
        shippingMethodId={shippingMethodId}
        shippingAddress={shippingAddress}
        discountCode={discountCode}
        total={total}
      />
    </PayPalScriptProvider>
  );
}
