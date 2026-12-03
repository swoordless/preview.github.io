"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import {
  loadStripe,
  type Stripe,
  type StripeElementsOptions,
} from "@stripe/stripe-js";
import { CreditCard, Lock } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import type { ShippingAddress } from "@/components/checkout/paypal-checkout";
import { trackPurchaseOnce } from "@/lib/analytics/track";
import type { CartLine } from "@/lib/cart/types";
import { formatPrice } from "@/lib/format";

interface StripeCheckoutProps {
  publishableKey: string;
  lines: CartLine[];
  shippingMethodId: string;
  shippingAddress: ShippingAddress | null;
  discountCode: string | null;
  total: number;
}

/** `loadStripe` must only be called once per key, so the promise is cached. */
const stripePromises = new Map<string, Promise<Stripe | null>>();

function stripePromiseFor(key: string): Promise<Stripe | null> {
  const existing = stripePromises.get(key);
  if (existing) return existing;
  const promise = loadStripe(key);
  stripePromises.set(key, promise);
  return promise;
}

/**
 * Asks the server to settle the order and reports whether it is actually paid.
 *
 * `confirm-order` answers 202 with `{ ok: false, status: "processing" }` while a
 * bank is still clearing, and fetch treats 202 as `ok`. So the body decides,
 * not the status code — otherwise a pending payment is announced as paid.
 */
async function settleOrder(orderId: string): Promise<boolean> {
  const response = await fetch("/api/stripe/confirm-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId }),
  }).catch(() => null);

  if (!response?.ok) return false;

  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean }
    | null;
  return payload?.ok === true;
}

/**
 * Stripe's appearance API renders inside its own iframe, where our CSS custom
 * properties do not exist, so the design tokens are copied as literals here.
 * Change these together with globals.css.
 */
const appearance: StripeElementsOptions["appearance"] = {
  theme: "stripe",
  variables: {
    colorPrimary: "#1e1e1c",
    colorBackground: "#ffffff",
    colorText: "#181818",
    colorTextSecondary: "#6b6b6b",
    colorDanger: "#b3261e",
    fontFamily:
      "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    borderRadius: "12px",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": {
      border: "1px solid #e2ded4",
      boxShadow: "none",
      padding: "12px 14px",
      backgroundColor: "#ffffff",
    },
    ".Input:focus": {
      border: "1px solid #181818",
      boxShadow: "0 0 0 1px #181818",
    },
    ".Input--invalid": {
      border: "1px solid #b3261e",
      boxShadow: "none",
    },
    ".Tab": {
      border: "1px solid #e2ded4",
      boxShadow: "none",
      backgroundColor: "#ffffff",
      color: "#181818",
    },
    ".Tab--selected": {
      border: "1px solid #181818",
      boxShadow: "none",
      backgroundColor: "#ffffff",
    },
    ".Label": { color: "#181818", fontWeight: "500" },
    ".Error": { color: "#b3261e" },
  },
};

const INTENT_CACHE_KEY = "forma.stripe.intent";

interface CachedIntent {
  signature: string;
  clientSecret: string;
  orderId: string;
  /** Amount Stripe was actually told to charge, in cents. */
  amount?: number;
}

/**
 * Switching between PayPal and card unmounts this component, so the created
 * PaymentIntent is remembered for the session instead of opening a new one (and
 * a new order row) on every switch. The signature is part of the key: a changed
 * cart, address or shipping method never pays the wrong amount.
 */
function parseCachedIntent(raw: string | null, signature: string): CachedIntent | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CachedIntent;
    if (parsed?.signature !== signature || !parsed.clientSecret || !parsed.orderId) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function subscribeToNothing() {
  return () => {};
}

function writeIntentCache(intent: CachedIntent) {
  try {
    window.sessionStorage.setItem(INTENT_CACHE_KEY, JSON.stringify(intent));
  } catch {
    // Private browsing without storage: the payment still works, it just opens
    // a fresh intent on the next mount.
  }
}

export function StripeCheckout({
  publishableKey,
  lines,
  shippingMethodId,
  shippingAddress,
  discountCode,
  total,
}: StripeCheckoutProps) {
  const signature = JSON.stringify({
    method: shippingMethodId,
    total,
    discountCode,
    address: shippingAddress,
    lines: lines.map((line) => [line.id, line.quantity]),
  });

  // Read through `useSyncExternalStore` so the server renders the loading state
  // and the browser upgrades to a cached intent after hydration, with no
  // hydration mismatch and no setState inside an effect.
  const cachedRaw = useSyncExternalStore(
    subscribeToNothing,
    () => window.sessionStorage.getItem(INTENT_CACHE_KEY),
    () => null,
  );
  const cached = useMemo(
    () => parseCachedIntent(cachedRaw, signature),
    [cachedRaw, signature],
  );

  const [created, setCreated] = useState<CachedIntent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  const intent = created?.signature === signature ? created : cached;

  useEffect(() => {
    if (!shippingAddress || intent) return;

    let active = true;

    (async () => {
      try {
        const response = await fetch("/api/stripe/create-payment-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lines: lines.map((line) => ({
              productId: line.productId,
              slug: line.slug,
              name: line.name,
              colorSlug: line.colorSlug,
              colorName: line.colorName,
              finishSlug: line.finishSlug,
              finishName: line.finishName,
              phoneModelId: line.phoneModelId,
              phoneModelName: line.phoneModelName,
              pattern: line.pattern,
              base: line.base,
              accent: line.accent,
              transparent: line.transparent,
              design: line.design,
              unitPrice: line.unitPrice,
              quantity: line.quantity,
            })),
            shippingMethodId,
            shippingAddress,
            discountCode,
          }),
        });
        const payload = (await response.json().catch(() => null)) as
          | { clientSecret?: string; orderId?: string; amount?: number; error?: string }
          | null;

        if (!active) return;

        if (!response.ok || !payload?.clientSecret || !payload.orderId) {
          setError(payload?.error ?? "Could not start the card payment.");
          return;
        }

        const next = {
          signature,
          clientSecret: payload.clientSecret,
          orderId: payload.orderId,
          amount: payload.amount,
        };
        writeIntentCache(next);
        setCreated(next);
      } catch {
        if (active) {
          setError("Could not start the card payment. Check your connection.");
        }
      }
    })();

    return () => {
      active = false;
    };
    // The signature already encodes the cart, address and shipping method.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent, reload, signature, shippingAddress]);

  if (!shippingAddress) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white p-5">
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <CreditCard className="size-4 text-stone" strokeWidth={1.6} />
          Card payment
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Save your shipping address above to load the card form.
        </p>
      </div>
    );
  }

  if (error && !intent) {
    return (
      <div className="rounded-2xl border border-line bg-white p-5">
        <p className="text-sm font-medium text-ink">Card payment is unavailable</p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{error}</p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setReload((value) => value + 1);
          }}
          className="focus-ring mt-4 inline-flex h-11 items-center justify-center rounded-full border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-secondary"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!intent) {
    return (
      <div className="rounded-2xl border border-line bg-white p-5">
        <div className="h-32 animate-pulse rounded-xl bg-secondary/70" />
        <p className="mt-3 text-xs text-muted-foreground" role="status">
          Preparing secure card form…
        </p>
      </div>
    );
  }

  return (
    <Elements
      stripe={stripePromiseFor(publishableKey)}
      options={{ clientSecret: intent.clientSecret, appearance }}
    >
      <CardForm
        orderId={intent.orderId}
        total={intent.amount ?? total}
        itemCount={lines.reduce((sum, line) => sum + line.quantity, 0)}
      />
    </Elements>
  );
}

function CardForm({
  orderId,
  total,
  itemCount,
}: {
  orderId: string;
  total: number;
  itemCount: number;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const { clearCart } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePay() {
    if (!stripe || !elements) return;

    setSubmitting(true);
    setError(null);

    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/checkout?status=success&order_id=${encodeURIComponent(orderId)}`,
      },
      redirect: "if_required",
    });

    if (confirmError) {
      setError(confirmError.message ?? "The payment was declined.");
      setSubmitting(false);
      return;
    }

    if (paymentIntent?.status === "processing") {
      // The charge is in flight - some local payment methods settle this way.
      // Keeping the cart here would let the same customer pay twice while the
      // first payment clears, so it goes to the pending state instead.
      clearCart();
      router.push(`/account/orders?pending=${encodeURIComponent(orderId)}`);
      return;
    }

    if (paymentIntent?.status !== "succeeded") {
      setError("The payment was not completed. Nothing has been charged.");
      setSubmitting(false);
      return;
    }

    // Stripe has the money; settle our order before showing the confirmation.
    // The confirmation page reads the settled state back from the order book.
    await settleOrder(orderId);

    trackPurchaseOnce({
      orderId,
      valueCents: total,
      itemCount,
      currency: "USD",
    });

    // The charge already succeeded, so the cart must not survive either way:
    // leaving it full is how the same case gets paid for twice.
    clearCart();
    router.replace(`/success?order_id=${encodeURIComponent(orderId)}`);
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <PaymentElement options={{ layout: "tabs" }} />

      <button
        type="button"
        onClick={handlePay}
        disabled={!stripe || !elements || submitting}
        className="focus-ring mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
      >
        {submitting ? "Processing…" : `Pay ${formatPrice(total)}`}
      </button>

      <p className="mt-3 flex items-start gap-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 size-3 shrink-0" strokeWidth={1.8} />
        Card details go straight to Stripe. Foldren never sees or stores them.
      </p>

      {error ? (
        <p className="mt-2 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Handles the redirect-based card payments (bank authorisations, Link) that
 * come back to /checkout with Stripe's query parameters. Without this, the
 * customer would land back on a full cart after having paid.
 */
export function StripeReturnHandler({
  valueCents = 0,
  itemCount = 0,
}: {
  valueCents?: number;
  itemCount?: number;
}) {
  const router = useRouter();
  const { clearCart } = useCart();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;

    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("order_id");
    const redirectStatus = params.get("redirect_status");
    if (!orderId || !redirectStatus) return;

    handled.current = true;

    (async () => {
      if (redirectStatus !== "succeeded") {
        router.replace("/cancel");
        return;
      }

      await settleOrder(orderId);

      trackPurchaseOnce({ orderId, valueCents, itemCount, currency: "USD" });

      // Stripe reported the redirect as succeeded, so the payment is real even
      // if our own settlement write lags. Emptying the cart is what stops a
      // second charge for the same case; the confirmation page reads the
      // settled state back from the order book.
      clearCart();
      router.replace(`/success?order_id=${encodeURIComponent(orderId)}`);
    })();
  }, [clearCart, router]);

  return null;
}
