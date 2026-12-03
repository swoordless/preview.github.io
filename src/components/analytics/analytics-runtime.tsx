"use client";

import { useEffect } from "react";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { track as vercelTrack } from "@vercel/analytics";

import {
  ANALYTICS_EVENT_NAME,
  type AnalyticsEvent,
} from "@/lib/analytics/track";

/**
 * Loaded only after the visitor grants analytics consent (see
 * `analytics-gate.tsx`). Keeping the vendor imports in this module means the
 * provider's code and network beacons are not part of the initial client
 * bundle for a visitor who has not consented.
 */

function toProviderPayload(event: AnalyticsEvent): Record<string, string | number> {
  switch (event.name) {
    case "product_viewed":
      return {
        product: event.productSlug,
        price: event.priceCents / 100,
        currency: event.currency,
      };
    case "add_to_cart":
      return {
        product: event.productSlug,
        quantity: event.quantity,
        unit_price: event.unitPriceCents / 100,
        currency: event.currency,
      };
    case "remove_from_cart":
      return { product: event.productSlug, quantity: event.quantity };
    case "begin_checkout":
      return {
        item_count: event.itemCount,
        subtotal: event.subtotalCents / 100,
        currency: event.currency,
      };
    case "purchase":
      return {
        order_reference: event.orderId,
        value: event.valueCents / 100,
        item_count: event.itemCount,
        currency: event.currency,
      };
    case "search":
      return { query_length: event.queryLength, surface: event.surface };
  }
}

/**
 * Belt and braces: even if a page calls the provider directly, drop anything
 * that still carries a query string or fragment in the URL.
 */
function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  if (event.url) {
    try {
      const url = new URL(event.url);
      url.search = "";
      url.hash = "";
      return { ...event, url: url.toString() };
    } catch {
      return event;
    }
  }
  return event;
}

export function AnalyticsRuntime() {
  useEffect(() => {
    function onEvent(rawEvent: Event) {
      if (!(rawEvent instanceof CustomEvent)) return;
      const event = rawEvent.detail as AnalyticsEvent | undefined;
      if (!event || typeof event.name !== "string") return;

      try {
        vercelTrack(event.name, toProviderPayload(event));
      } catch {
        // Measurement must never break the page.
      }
    }

    window.addEventListener(ANALYTICS_EVENT_NAME, onEvent);
    return () => window.removeEventListener(ANALYTICS_EVENT_NAME, onEvent);
  }, []);

  return (
    <>
      <Analytics beforeSend={beforeSend} />
      <SpeedInsights />
    </>
  );
}
