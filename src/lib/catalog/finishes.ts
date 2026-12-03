import type { ProductFinishSlug } from "./types";

/**
 * Surface finishes offered on every product.
 *
 * Kept in one place so the storefront picker, cart identity, checkout
 * validation and Printify fulfilment cannot drift apart.
 */
export const PRODUCT_FINISHES = [
  { slug: "glossy", name: "Glossy" },
  { slug: "matte", name: "Matte" },
] as const satisfies readonly {
  slug: ProductFinishSlug;
  name: string;
}[];

export function isProductFinishSlug(value: unknown): value is ProductFinishSlug {
  return (
    typeof value === "string" &&
    PRODUCT_FINISHES.some((finish) => finish.slug === value)
  );
}

export function getProductFinish(slug: ProductFinishSlug) {
  return PRODUCT_FINISHES.find((finish) => finish.slug === slug)!;
}

export function getProductFinishName(slug: ProductFinishSlug): string {
  return getProductFinish(slug).name;
}
