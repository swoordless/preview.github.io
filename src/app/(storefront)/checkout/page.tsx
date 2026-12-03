import type { Metadata } from "next";

import { CheckoutPlaceholder } from "@/components/checkout/checkout-placeholder";
import {
  getAccountSettings,
  savedAddressToCheckoutAddress,
} from "@/lib/account/settings";
import { requireUser } from "@/lib/auth/session";
import { isPayPalConfigured, paypalClientId } from "@/lib/paypal/config";
import { isStripeConfigured, stripePublishableKey } from "@/lib/stripe/config";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Foldren order.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const settings = await getAccountSettings(user.id);
  const initialAddress = savedAddressToCheckoutAddress(
    settings?.shippingAddress ?? null,
    user.email,
  );

  const paypalReady = isPayPalConfigured();
  const stripeReady = isStripeConfigured();

  // Only name the providers that can actually take money right now.
  const paymentCopy =
    paypalReady && stripeReady
      ? "Payments are processed by PayPal or Stripe. Foldren never sees or stores your card details."
      : paypalReady
        ? "Payments are processed by PayPal. Foldren never sees or stores your card details."
        : stripeReady
          ? "Card payments are processed by Stripe. Foldren never sees or stores your card details."
          : "Payments are not enabled yet. No card or PayPal details are collected until they are.";

  return (
    <section className="container-page py-10 sm:py-14">
      <div className="border-b border-line pb-8">
        <p className="text-eyebrow text-muted-foreground">Secure checkout</p>
        <h1 className="mt-3 text-[clamp(2.25rem,6vw,3.5rem)] leading-[0.98] font-medium tracking-[-0.045em] text-ink">
          Checkout
        </h1>
        <p className="mt-3 max-w-lg text-pretty text-sm leading-relaxed text-muted-foreground">
          {paymentCopy}
        </p>
      </div>

      <div className="mt-8">
        <CheckoutPlaceholder
          paypalClientId={paypalReady ? paypalClientId() : null}
          stripePublishableKey={stripeReady ? stripePublishableKey() : null}
          initialAddress={initialAddress}
        />
      </div>
    </section>
  );
}
