/**
 * Stripe configuration.
 *
 * Card payments are DISABLED unless a secret key and a publishable key are both
 * present. Nothing can be charged without them, and the checkout shows the
 * honest "card payments are not configured" state instead of a dead form.
 *
 * Required environment variables:
 *   STRIPE_SECRET_KEY                  sk_live_… / sk_test_…
 *   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY pk_live_… / pk_test_…
 *   STRIPE_WEBHOOK_SECRET              whsec_… for /api/stripe/webhook
 */

export function stripeSecretKey(): string {
  return process.env.STRIPE_SECRET_KEY ?? "";
}

export function stripePublishableKey(): string {
  return (
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ??
    process.env.STRIPE_PUBLISHABLE_KEY ??
    ""
  );
}

export function stripeWebhookSecret(): string {
  return process.env.STRIPE_WEBHOOK_SECRET ?? "";
}

export function isStripeConfigured(): boolean {
  return Boolean(stripeSecretKey() && stripePublishableKey());
}
