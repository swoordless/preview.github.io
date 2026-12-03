import { PHONE_MODEL_IDS, PRODUCT_CATEGORIES } from "./catalog-config";
import type { CatalogSort, ProductCategorySlug } from "./types";

/**
 * URL contract for the shop page.
 *
 * Filters live entirely in the query string so results are shareable,
 * bookmarkable, crawlable and survive a refresh — and so the page can stay a
 * server component. Defaults are omitted from the URL to keep it clean.
 */

export type ShopCollection = "new" | "best-sellers";

export interface ShopSearchParams {
  q?: string;
  category?: ProductCategorySlug | "all";
  collection?: ShopCollection | "all";
  phone?: string;
  sort?: CatalogSort;
  page?: number;
}

export const SHOP_SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
] as const satisfies ReadonlyArray<{ value: CatalogSort; label: string }>;

export const SHOP_COLLECTIONS: ReadonlyArray<{
  value: ShopCollection;
  label: string;
}> = [
  { value: "new", label: "New arrivals" },
  { value: "best-sellers", label: "Best sellers" },
];

const SORT_VALUES = SHOP_SORT_OPTIONS.map((option) => option.value);
const COLLECTION_VALUES = SHOP_COLLECTIONS.map((option) => option.value);
const CATEGORY_VALUES = PRODUCT_CATEGORIES.map((category) => category.slug);

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isCategory(value: string | undefined): value is ProductCategorySlug {
  return Boolean(value) && CATEGORY_VALUES.includes(value as ProductCategorySlug);
}

function isCollection(value: string | undefined): value is ShopCollection {
  return Boolean(value) && COLLECTION_VALUES.includes(value as ShopCollection);
}

function isSort(value: string | undefined): value is CatalogSort {
  return Boolean(value) && SORT_VALUES.includes(value as CatalogSort);
}

export function parseShopSearchParams(
  input: Record<string, string | string[] | undefined>,
): ShopSearchParams {
  const q = first(input.q)?.trim() || undefined;
  const category = first(input.category);
  const collection = first(input.collection);
  const phone = first(input.phone);
  const sort = first(input.sort);
  const pageRaw = Number.parseInt(first(input.page) ?? "1", 10);

  return {
    q,
    category: isCategory(category) ? category : "all",
    collection: isCollection(collection) ? collection : "all",
    phone: phone && PHONE_MODEL_IDS.includes(phone) ? phone : undefined,
    sort: isSort(sort) ? sort : "featured",
    page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1,
  };
}

/** Builds a `/shop` URL, dropping defaults and any filter set to `undefined`. */
export function buildShopHref(
  params: ShopSearchParams,
  overrides: Partial<ShopSearchParams> = {},
): string {
  const merged: ShopSearchParams = { ...params, ...overrides };
  const search = new URLSearchParams();

  if (merged.q) search.set("q", merged.q);
  if (merged.category && merged.category !== "all") {
    search.set("category", merged.category);
  }
  if (merged.collection && merged.collection !== "all") {
    search.set("collection", merged.collection);
  }
  if (merged.phone) search.set("phone", merged.phone);
  if (merged.sort && merged.sort !== "featured") search.set("sort", merged.sort);
  if (merged.page && merged.page > 1) search.set("page", String(merged.page));

  const query = search.toString();
  return query ? `/shop?${query}` : "/shop";
}

export function hasActiveFilters(params: ShopSearchParams): boolean {
  return Boolean(
    params.q ||
      (params.category && params.category !== "all") ||
      (params.collection && params.collection !== "all") ||
      params.phone,
  );
}
