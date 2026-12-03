import Stripe from "stripe";

import { stripeSecretKey } from "./config";

/**
 * One Stripe client per server process. The SDK is stateless, so reusing it
 * keeps connection setup out of every request.
 */
let client: Stripe | null = null;

export function getStripe(): Stripe {
  const key = stripeSecretKey();
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set.");
  }
  if (!client) {
    client = new Stripe(key, {
      appInfo: { name: "Foldren storefront" },
      maxNetworkRetries: 2,
    });
  }
  return client;
}
