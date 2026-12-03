"use client";

import { readStoredConsent } from "@/lib/consent/store";

/**
 * Consent-aware analytics events.
 *
 * Rules enforced here:
 *  - Nothing is emitted unless the visitor granted the `analytics` category.
 *  - The event union below is the whole vocabulary. It has no field for an
 *    email, name, address, phone, IP or free-text query, so personal data
 *    cannot be attached by accident.
 *  - Purchase events are de-duplicated per order id, because Stripe and PayPal
 *    can both report success for the same order (and a reload can replay the
 *    success handler).
 *
 * The event is dispatched as a DOM event. `analytics-runtime.tsx` is the only
 * code that forwards it to a provider, and that module is not mounted until
 * consent exists.
 */

export const ANALYTICS_EVENT_NAME = "foldren:analytics";

type Currency = "USD";

export type AnalyticsEvent =
  | {
      name: "product_viewed";
      productSlug: string;
      priceCents: number;
      currency: Currency;
    }
  | {
      name: "add_to_cart";
      productSlug: string;
      quantity: number;
      unitPriceCents: number;
      currency: Currency;
    }
  | {
      name: "remove_from_cart";
      productSlug: string;
      quantity: number;
    }
  | {
      name: "begin_checkout";
      itemCount: number;
      subtotalCents: number;
      currency: Currency;
    }
  | {
      name: "purchase";
      orderId: string;
      valueCents: number;
      itemCount: number;
      currency: Currency;
    }
  | {
      name: "search";
      /** Length only: the query itself can contain personal data. */
      queryLength: number;
      surface: "dialog" | "shop";
    };

const PURCHASE_LOG_KEY = "foldren:analytics:purchases";
const seenPurchases = new Set<string>();

export function hasAnalyticsConsent(): boolean {
  return readStoredConsent()?.categories.analytics === true;
}

function readPurchaseLog(): string[] {
  try {
    const raw = window.sessionStorage.getItem(PURCHASE_LOG_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function rememberPurchase(orderId: string): void {
  seenPurchases.add(orderId);
  try {
    const log = readPurchaseLog();
    if (!log.includes(orderId)) {
      window.sessionStorage.setItem(
        PURCHASE_LOG_KEY,
        JSON.stringify([...log, orderId].slice(-50)),
      );
    }
  } catch {
    // Session storage may be blocked; the in-memory set still prevents repeats
    // for the lifetime of this page.
  }
}

function alreadyTracked(orderId: string): boolean {
  return seenPurchases.has(orderId) || readPurchaseLog().includes(orderId);
}

/** Emit one event, if and only if analytics consent is present. */
export function track(event: AnalyticsEvent): void {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent()) return;

  try {
    window.dispatchEvent(
      new CustomEvent<AnalyticsEvent>(ANALYTICS_EVENT_NAME, { detail: event }),
    );
  } catch {
    // Never let measurement break a shopping flow.
  }
}

/**
 * Record a completed purchase exactly once per order.
 *
 * Call this from every payment success path; duplicates are dropped here rather
 * than relying on each caller to know whether another one already fired.
 */
export function trackPurchaseOnce(input: {
  orderId: string;
  valueCents: number;
  itemCount: number;
  currency?: Currency;
}): void {
  const orderId = input.orderId.trim();
  if (!orderId) return;
  if (alreadyTracked(orderId)) return;

  rememberPurchase(orderId);
  track({
    name: "purchase",
    orderId,
    valueCents: Math.max(0, Math.round(input.valueCents)),
    itemCount: Math.max(0, Math.round(input.itemCount)),
    currency: input.currency ?? "USD",
  });
}
