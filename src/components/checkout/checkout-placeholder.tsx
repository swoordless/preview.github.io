"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  CreditCard,
  Lock,
  ShoppingBag,
  Truck,
  Wallet,
} from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { CaseArtwork } from "@/components/storefront/case-artwork";
import { PayPalCheckout } from "@/components/checkout/paypal-checkout";
import {
  StripeCheckout,
  StripeReturnHandler,
} from "@/components/checkout/stripe-checkout";
import { track } from "@/lib/analytics/track";
import { calculateCartTotals } from "@/lib/cart/totals";
import {
  checkoutAddressMatches,
  emptyCheckoutAddress,
  isCompleteCheckoutAddress,
  normalizeCheckoutAddress,
  type CheckoutAddress,
} from "@/lib/commerce/address";
import { COUNTRY_OPTIONS, isKnownCountry } from "@/lib/commerce/countries";
import {
  calculateShipping,
  formatDeliveryWindow,
  getShippingRegion,
  normalizeCountry,
  shippingMethodsFor,
  shippingRegionFor,
} from "@/lib/commerce/shipping";
import { discountAmount, type DiscountRule } from "@/lib/discounts/amount";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

type PaymentMethod = "paypal" | "card";

/**
 * Payment uses the saved address, not the inputs on screen. If the form is
 * edited after saving, the two no longer agree and payment waits until the
 * address is saved again — so nobody is charged delivery for one country and
 * shipped to another.
 */
export function CheckoutPlaceholder({
  paypalClientId,
  stripePublishableKey,
  initialAddress,
}: {
  paypalClientId?: string | null;
  stripePublishableKey?: string | null;
  initialAddress?: CheckoutAddress | null;
} = {}) {
  const { lines, hydrated, shippingMethodId, setShippingMethod } = useCart();
  const [address, setAddress] = useState<CheckoutAddress | null>(
    initialAddress && isCompleteCheckoutAddress(initialAddress)
      ? normalizeCheckoutAddress(initialAddress)
      : null,
  );
  const [form, setForm] = useState<CheckoutAddress>(
    initialAddress ?? emptyCheckoutAddress(""),
  );
  const [preferredMethod, setPreferredMethod] = useState<PaymentMethod>("paypal");

  const [discountCode, setDiscountCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<
    (DiscountRule & { code: string; description: string | null }) | null
  >(null);
  const [discountMessage, setDiscountMessage] = useState<string | null>(null);
  const [applyingDiscount, setApplyingDiscount] = useState(false);

  // Only offer a provider that is actually configured, and never leave the
  // customer on a method that is not there.
  const hasPayPal = Boolean(paypalClientId);
  const hasCard = Boolean(stripePublishableKey);
  const availableMethods: PaymentMethod[] = [];
  if (hasPayPal) availableMethods.push("paypal");
  if (hasCard) availableMethods.push("card");
  const method = availableMethods.includes(preferredMethod)
    ? preferredMethod
    : availableMethods[0];
  const paymentsConfigured = availableMethods.length > 0;

  const paymentBlurb = !paymentsConfigured
    ? "Checkout is closed until a payment provider is connected. Nothing can be charged and no order can be placed."
    : hasPayPal && hasCard
      ? "Add the address the case should ship to, choose delivery, then pay with PayPal or a card. Card details go straight to Stripe and never touch our servers."
      : hasPayPal
        ? "Add the address the case should ship to, choose delivery, then pay with PayPal. Your card details never touch our servers."
        : "Add the address the case should ship to, choose delivery, then pay by card. Card details go straight to Stripe and never touch our servers.";

  const addressComplete = isCompleteCheckoutAddress(form);

  // Shipping is priced per destination, so the country decides both the price
  // and which services exist. Without it there is no honest number to show.
  const country = normalizeCountry(form.country);
  const countryOptions =
    form.country && !isKnownCountry(form.country)
      ? [{ code: form.country, name: form.country }, ...COUNTRY_OPTIONS]
      : COUNTRY_OPTIONS;
  const methods = country ? shippingMethodsFor(country) : [];
  const selectedMethod =
    methods.find((option) => option.id === shippingMethodId) ?? methods[0];
  const regionLabel = country
    ? getShippingRegion(shippingRegionFor(country))?.label
    : null;

  const baseTotals = calculateCartTotals(lines, {
    country,
    shippingMethodId: selectedMethod?.id,
  });
  // The code's rate is applied to the current subtotal, so changing quantity
  // updates the saving. The server resolves the code again before charging.
  const discountCents = appliedDiscount
    ? discountAmount(appliedDiscount, baseTotals.subtotal)
    : 0;
  const totals = discountCents
    ? calculateCartTotals(lines, {
        country,
        shippingMethodId: selectedMethod?.id,
        discount: discountCents,
      })
    : baseTotals;

  const addressSaved = address
    ? checkoutAddressMatches(address, form)
    : false;

  // One begin_checkout per checkout visit, after the cart has hydrated and only
  // when there is something to check out. Re-renders (address, delivery choice,
  // payment method) must not inflate the count.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (!hydrated || lines.length === 0 || checkoutTracked.current) return;
    checkoutTracked.current = true;
    track({
      name: "begin_checkout",
      itemCount: totals.itemCount,
      subtotalCents: totals.subtotal,
      currency: "USD",
    });
  }, [hydrated, lines.length, totals.itemCount, totals.subtotal]);

  function saveAddress() {
    if (!addressComplete || !country) return;
    // Store the normalized snapshot shown on screen; payment receives exactly
    // this value and nothing typed afterwards can change it.
    setAddress(normalizeCheckoutAddress(form));
  }

  async function applyDiscount() {
    const code = discountCode.trim();
    if (!code || applyingDiscount) return;

    setApplyingDiscount(true);
    setDiscountMessage(null);

    const response = await fetch("/api/discounts/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotal: baseTotals.subtotal }),
    }).catch(() => null);
    const payload = (await response?.json().catch(() => null)) as
      | (DiscountRule & {
          code?: string;
          description?: string | null;
          error?: string;
        })
      | null;

    setApplyingDiscount(false);

    if (!response?.ok || !payload?.code) {
      setAppliedDiscount(null);
      setDiscountMessage(payload?.error ?? "That code could not be applied.");
      return;
    }

    setAppliedDiscount({
      code: payload.code,
      type: payload.type,
      value: payload.value,
      description: payload.description ?? null,
    });
    setDiscountCode(payload.code);
  }

  function removeDiscount() {
    setAppliedDiscount(null);
    setDiscountCode("");
    setDiscountMessage(null);
  }

  if (!hydrated) {
    return (
      <div className="mx-auto h-80 max-w-3xl animate-pulse rounded-[1.75rem] bg-secondary/70" />
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-12 text-center sm:py-16">
        <span className="flex size-16 items-center justify-center rounded-full bg-secondary">
          <ShoppingBag className="size-6 text-stone" strokeWidth={1.4} />
        </span>
        <h2 className="mt-6 text-[1.5rem] font-medium tracking-[-0.03em] text-ink">
          Nothing to check out
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Add a case to your cart first, then come back here.
        </p>
        <Link
          href="/shop"
          className="focus-ring mt-7 inline-flex h-12 items-center justify-center rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Browse all cases
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.35fr_0.9fr] lg:gap-10">
      <StripeReturnHandler
        valueCents={totals.total}
        itemCount={totals.itemCount}
      />
      <div className="space-y-5">
        <div className="rounded-[1.75rem] border border-line bg-paper p-5 sm:p-7">
          <div className="flex size-11 items-center justify-center rounded-full bg-white">
            <Lock className="size-4 text-stone" strokeWidth={1.6} />
          </div>
          <h2 className="mt-5 text-[1.375rem] leading-tight font-medium tracking-[-0.02em] text-ink">
            {paymentsConfigured ? "Shipping and payment." : "Checkout is not open yet."}
          </h2>
          <p className="mt-3 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
            {paymentBlurb}
          </p>
          <p className="mt-4 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
            Your cart is saved on this device. You can keep browsing and return
            whenever you like.
          </p>

          {paymentsConfigured ? (
            <div className="mt-6 max-w-md space-y-5">
              <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                <p className="text-sm font-medium text-ink">Shipping address</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Required for print-on-demand fulfillment, and for the delivery
                  price.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input
                    placeholder="First name"
                    aria-label="First name"
                    autoComplete="given-name"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="h-11 rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                  />
                  <input
                    placeholder="Last name"
                    aria-label="Last name"
                    autoComplete="family-name"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="h-11 rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                  />
                </div>
                <input
                  placeholder="Address line 1"
                  aria-label="Address line 1"
                  autoComplete="address-line1"
                  value={form.addressLine1}
                  onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                  className="mt-3 h-11 w-full rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                />
                <input
                  placeholder="Address line 2 (optional)"
                  aria-label="Address line 2, optional"
                  autoComplete="address-line2"
                  value={form.addressLine2}
                  onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
                  className="mt-3 h-11 w-full rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                />
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input
                    placeholder="City"
                    aria-label="City"
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="h-11 rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                  />
                  <input
                    placeholder="State / Region"
                    aria-label="State or region"
                    autoComplete="address-level1"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="h-11 rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                  />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input
                    placeholder="Postal code"
                    aria-label="Postal code"
                    autoComplete="postal-code"
                    value={form.postCode}
                    onChange={(e) => setForm({ ...form, postCode: e.target.value })}
                    className="h-11 rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                  />
                  <select
                    aria-label="Country"
                    autoComplete="country"
                    value={form.country}
                    onChange={(e) =>
                      setForm({ ...form, country: e.target.value.toUpperCase() })
                    }
                    className="h-11 rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                  >
                    {form.country ? null : (
                      <option value="">Select a country</option>
                    )}
                    {countryOptions.map((option) => (
                      <option key={option.code} value={option.code}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  placeholder="Email"
                  aria-label="Email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-3 h-11 w-full rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                />
                <input
                  placeholder="Phone (optional)"
                  aria-label="Phone, optional"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-3 h-11 w-full rounded-xl border border-control bg-white px-3 text-sm text-ink focus-ring"
                />
                <p className="mt-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
                  The address and email above are used to print, ship and support
                  this order. Phone is optional and only needed if the carrier asks
                  for it. We do not add checkout emails to marketing. Read the{" "}
                  <Link
                    href="/privacy"
                    className="underline underline-offset-4 hover:text-ink"
                  >
                    privacy policy
                  </Link>
                  .
                </p>
                <button
                  type="button"
                  onClick={saveAddress}
                  disabled={!addressComplete || addressSaved}
                  className="focus-ring mt-4 inline-flex h-11 w-full items-center justify-center rounded-full bg-secondary px-4 text-sm font-medium text-ink transition-colors hover:bg-secondary/80 disabled:opacity-60"
                >
                  {addressSaved
                    ? "Address saved"
                    : address
                      ? "Update address"
                      : "Save address"}
                </button>
                {addressSaved && address ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Shipping to {address.firstName} {address.lastName},{" "}
                    {address.city}, {address.country}.
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Save the address to unlock payment. Delivery is priced from
                    it.
                  </p>
                )}
                {!country ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Select the country you want this order shipped to.
                  </p>
                ) : null}
              </div>

              <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <Truck className="size-4 text-stone" strokeWidth={1.6} />
                  <p className="text-sm font-medium text-ink">Delivery</p>
                </div>

                {methods.length === 0 ? (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Enter a country above to see the delivery options and what
                    they cost to your address.
                  </p>
                ) : (
                  <>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {regionLabel}. Priced per item and produced to order
                      before it ships.
                    </p>
                    <div className="mt-3 space-y-2">
                      {methods.map((option) => {
                        const price = calculateShipping(option, totals.itemCount);
                        const selected = selectedMethod?.id === option.id;

                        return (
                          <label
                            key={option.id}
                            className={cn(
                              "flex cursor-pointer items-start gap-3 rounded-xl border bg-white p-3.5 transition-colors",
                              selected
                                ? "border-ink"
                                : "border-line hover:border-ink/25",
                            )}
                          >
                            <input
                              type="radio"
                              name="shipping-method"
                              value={option.id}
                              checked={selected}
                              onChange={() => setShippingMethod(option.id)}
                              className="mt-0.5 size-4 shrink-0 accent-[#1e1e1c]"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-baseline justify-between gap-3">
                                <span className="text-[0.8125rem] font-medium text-ink">
                                  {option.name}
                                </span>
                                <span className="shrink-0 text-[0.8125rem] tabular-nums text-ink">
                                  {formatPrice(price)}
                                </span>
                              </span>
                              <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                                {formatDeliveryWindow(option)} ·{" "}
                                {option.description}
                              </span>
                              <span className="mt-0.5 block text-[0.6875rem] text-muted-foreground">
                                {formatPrice(option.firstItemCents)} first case,{" "}
                                {formatPrice(option.additionalItemCents)} each
                                extra
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="mt-3 flex items-start gap-1.5 text-[0.6875rem] leading-relaxed text-muted-foreground">
                      <Clock className="mt-0.5 size-3 shrink-0" strokeWidth={1.8} />
                      Transit time starts after production.
                      {country === "US"
                        ? " Alaska, Hawaii, Puerto Rico and unincorporated territories can take 7–12 business days longer."
                        : ""}
                    </p>
                  </>
                )}
              </div>

              {availableMethods.length > 1 ? (
                <fieldset>
                  <legend className="text-sm font-medium text-ink">
                    Payment method
                  </legend>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {availableMethods.map((option) => (
                      <label
                        key={option}
                        className={cn(
                          "focus-within:ring-brand/45 focus-within:ring-2 focus-within:ring-offset-2 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border text-sm font-medium transition-colors",
                          method === option
                            ? "border-ink bg-white text-ink"
                            : "border-line bg-secondary/40 text-muted-foreground hover:text-ink",
                        )}
                      >
                        <input
                          type="radio"
                          name="payment-method"
                          value={option}
                          checked={method === option}
                          onChange={() => setPreferredMethod(option)}
                          className="sr-only"
                        />
                        {option === "paypal" ? (
                          <Wallet className="size-4" strokeWidth={1.6} />
                        ) : (
                          <CreditCard className="size-4" strokeWidth={1.6} />
                        )}
                        {option === "paypal" ? "PayPal" : "Card"}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
                By placing your order you agree to the{" "}
                <Link href="/terms" className="underline underline-offset-4 hover:text-ink">
                  terms of sale
                </Link>{" "}
                and the{" "}
                <Link
                  href="/refund-policy"
                  className="underline underline-offset-4 hover:text-ink"
                >
                  refund policy
                </Link>
                . Nothing in them limits mandatory consumer rights in your country.
              </p>

              {method === "card" && stripePublishableKey ? (
                <StripeCheckout
                  publishableKey={stripePublishableKey}
                  lines={lines}
                  shippingMethodId={selectedMethod?.id ?? "standard"}
                  shippingAddress={addressSaved ? address : null}
                  discountCode={appliedDiscount?.code ?? null}
                  total={totals.total}
                />
              ) : null}

              {method === "paypal" && paypalClientId ? (
                <PayPalCheckout
                  clientId={paypalClientId}
                  lines={lines}
                  shippingMethodId={selectedMethod?.id ?? "standard"}
                  shippingAddress={addressSaved ? address : null}
                  discountCode={appliedDiscount?.code ?? null}
                  total={totals.total}
                />
              ) : null}
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled
                className="mt-6 inline-flex h-12 w-full cursor-not-allowed items-center justify-center rounded-full bg-primary/40 px-6 text-sm font-medium text-white sm:w-auto sm:px-8"
              >
                Continue to payment
              </button>
              <p className="mt-2 text-[0.6875rem] text-muted-foreground">
                Payments are not configured yet. Add PayPal or Stripe
                credentials to enable checkout.
              </p>
            </>
          )}
        </div>

        <Link
          href="/cart"
          className="focus-ring inline-flex items-center gap-2 rounded-full px-1 py-1 text-[0.8125rem] font-medium text-ink transition-colors hover:text-muted-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to cart
        </Link>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[1.75rem] border border-line bg-white p-5 sm:p-6">
          <h2 className="text-base font-medium tracking-[-0.01em] text-ink">
            Order summary
          </h2>

          <ul className="mt-4 divide-y divide-line">
            {lines.map((line) => (
              <li key={line.id} className="flex items-center gap-3.5 py-4">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-secondary sm:size-16">
                  <div className="absolute inset-0 flex items-center justify-center p-1.5">
                    <CaseArtwork
                      pattern={line.pattern}
                      base={line.base}
                      accent={line.accent}
                      transparent={line.transparent}
                      finish={line.finishSlug}
                      className="h-full w-auto"
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.8125rem] font-medium text-ink">
                    {line.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {line.colorName} · {line.finishName} · {line.phoneModelName}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Qty {line.quantity}
                  </p>
                </div>
                <p className="shrink-0 text-[0.8125rem] font-medium tabular-nums text-ink">
                  {formatPrice(line.unitPrice * line.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2">
            {appliedDiscount ? (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                  Code
                  <span className="truncate rounded-md bg-secondary px-1.5 py-0.5 text-[0.6875rem] font-medium tracking-[0.06em] text-ink">
                    {appliedDiscount.code}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={removeDiscount}
                  className="focus-ring shrink-0 rounded-sm text-xs text-muted-foreground underline underline-offset-4 hover:text-ink"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void applyDiscount();
                }}
                className="flex gap-2"
              >
                <input
                  value={discountCode}
                  onChange={(event) => setDiscountCode(event.target.value)}
                  placeholder="Discount code"
                  aria-label="Discount code"
                  autoComplete="off"
                  className="h-10 min-w-0 flex-1 rounded-xl border border-control bg-white px-3 text-sm text-ink uppercase placeholder:normal-case focus-ring"
                />
                <button
                  type="submit"
                  disabled={!discountCode.trim() || applyingDiscount}
                  className="focus-ring inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-secondary px-4 text-sm font-medium text-ink transition-colors hover:bg-secondary/80 disabled:opacity-60"
                >
                  {applyingDiscount ? "Checking…" : "Apply"}
                </button>
              </form>
            )}
            {discountMessage ? (
              <p className="text-xs text-destructive" role="alert">
                {discountMessage}
              </p>
            ) : null}
          </div>

          <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">
                Subtotal · {totals.itemCount}{" "}
                {totals.itemCount === 1 ? "case" : "cases"}
              </dt>
              <dd className="tabular-nums text-ink">
                {formatPrice(totals.subtotal)}
              </dd>
            </div>
            {discountCents > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">
                  Discount{appliedDiscount ? ` · ${appliedDiscount.code}` : ""}
                </dt>
                <dd className="tabular-nums text-ink">
                  −{formatPrice(discountCents)}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">
                Shipping{selectedMethod ? ` · ${selectedMethod.name}` : ""}
              </dt>
              <dd
                className={cn(
                  "tabular-nums",
                  selectedMethod ? "text-ink" : "text-muted-foreground",
                )}
              >
                {selectedMethod
                  ? formatPrice(totals.shipping)
                  : "Enter a country"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="text-muted-foreground">Not added</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
              <dt className="text-base font-medium text-ink">
                {selectedMethod ? "Total" : "Total before shipping"}
              </dt>
              <dd className="text-base font-medium tabular-nums text-ink">
                {formatPrice(totals.total)}
              </dd>
            </div>
          </dl>

          <p className="mt-3 text-[0.6875rem] leading-relaxed text-muted-foreground">
            {selectedMethod
              ? `Includes ${selectedMethod.name.toLowerCase()} delivery to ${regionLabel}. Prices are in USD.`
              : "Shipping is priced per item from the delivery country, so the total is not final until the address is entered."}
          </p>
        </div>
      </aside>
    </div>
  );
}
