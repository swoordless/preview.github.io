import type { Product } from "./types";

/**
 * Storefront visibility for a catalog product.
 *
 * A product with no Printify publishing state is a legacy/manual product and
 * stays visible exactly as before. Once a product enters the Printify
 * publishing flow, it is hidden until Printify has confirmed that the external
 * storefront product was created successfully.
 */
export function isStorefrontVisible(product: Product): boolean {
  if (product.status !== "active") return false;

  const publishingStatus = product.printify?.publishingStatus;
  if (!publishingStatus) return true;

  return publishingStatus === "published";
}

/**
 * A `product:publish:started` webhook may only move a product that is already
 * in flight. Late retries after success or failure must never hide a product
 * that has reached a terminal state.
 */
export const PUBLISH_STARTED_STATES = ["publishing"] as const;

export function isPublishStartedApplicable(product: Product): boolean {
  const state = product.printify?.publishingStatus;
  return Boolean(state && PUBLISH_STARTED_STATES.includes(state as never));
}
