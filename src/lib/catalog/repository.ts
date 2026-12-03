import { DEMO_PRODUCTS } from "./demo-data";
import {
  isStorefrontVisible,
  PUBLISH_STARTED_STATES,
} from "./visibility";
import type {
  CatalogFilters,
  CatalogResult,
  CatalogSort,
  Product,
  ProductCategorySlug,
  ProductColor,
  ProductPublishStatus,
} from "./types";
import { Product as ProductModel } from "@/lib/db/models/product";
import {
  connectToDatabase,
  isDatabaseConfigured,
} from "@/lib/db/mongoose";
import type { ProductDocument } from "@/lib/db/models/product";

const DEFAULT_PER_PAGE = 12;

/* -------------------------------------------------------------------------- */
/* Mapping between Mongo documents and the domain Product type.                */
/* -------------------------------------------------------------------------- */

function toVariantIdMap(value: unknown): Record<string, string | null> | undefined {
  if (!value) return undefined;
  const entries =
    value instanceof Map
      ? Array.from(value.entries())
      : Object.entries(value as Record<string, unknown>);
  return Object.fromEntries(
    entries.map(([key, item]) => [key, item == null ? null : String(item)]),
  );
}

function toProduct(doc: ProductDocument & { _id: unknown }): Product {
  const colors: ProductColor[] = (doc.colors ?? []).map((color) => ({
    slug: color.slug,
    name: color.name,
    hex: color.hex,
    accentHex: color.accentHex,
    pattern: color.pattern as ProductColor["pattern"],
    imageUrl: color.imageUrl ?? null,
  }));

  return {
    id: String(doc._id),
    slug: doc.slug,
    name: doc.name,
    tagline: doc.tagline,
    description: doc.description,
    details: doc.details,
    category: doc.category as ProductCategorySlug,
    pattern: doc.pattern as Product["pattern"],
    price: doc.price,
    compareAtPrice: doc.compareAtPrice ?? undefined,
    colors,
    phoneModels: doc.phoneModels ?? [],
    collections: {
      newArrival: doc.collections?.newArrival ?? false,
      bestSeller: doc.collections?.bestSeller ?? false,
      featured: doc.collections?.featured ?? false,
    },
    // Stored ratings were seeded placeholders. Real ratings come only from
    // verified reviews in the reviews collection, rendered on the product page.
    rating: 0,
    reviewCount: 0,
    imageUrl: doc.imageUrl ?? null,
    printify: doc.printify
      ? {
          productId: doc.printify.productId ?? null,
          variantId: doc.printify.variantId ?? null,
          finishVariantIds: doc.printify.finishVariantIds
            ? {
                glossy: doc.printify.finishVariantIds.glossy ?? null,
                matte: doc.printify.finishVariantIds.matte ?? null,
              }
            : undefined,
          variantIds: toVariantIdMap(doc.printify.variantIds),
          publishAttemptId: doc.printify.publishAttemptId ?? null,
          imageId: doc.printify.imageId ?? null,
          imageSourceUrl: doc.printify.imageSourceUrl ?? null,
          publishingStatus:
            (doc.printify.publishingStatus as ProductPublishStatus | null) ?? null,
          external: doc.printify.external
            ? {
                id: doc.printify.external.id ?? null,
                handle: doc.printify.external.handle ?? null,
              }
            : null,
          publishError: doc.printify.publishError ?? null,
          publishedAt:
            (doc.printify.publishedAt as Date | null | undefined)?.toISOString?.() ??
            null,
          lastPublishAttemptAt:
            (doc.printify.lastPublishAttemptAt as Date | null | undefined)?.toISOString?.() ??
            null,
          webhookEventIds: doc.printify.webhookEventIds ?? [],
        }
      : null,
    status: doc.status,
    createdAt: (doc as { createdAt?: Date }).createdAt?.toISOString?.() ?? new Date().toISOString(),
    updatedAt: (doc as { updatedAt?: Date }).updatedAt?.toISOString?.() ?? new Date().toISOString(),
  };
}

function fromDemoProduct(product: Product) {
  return {
    slug: product.slug,
    name: product.name,
    tagline: product.tagline,
    description: product.description,
    details: product.details,
    category: product.category,
    pattern: product.pattern,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    colors: product.colors.map((color) => ({
      slug: color.slug,
      name: color.name,
      hex: color.hex,
      accentHex: color.accentHex,
      pattern: color.pattern,
    })),
    phoneModels: product.phoneModels,
    collections: product.collections,
    rating: product.rating,
    reviewCount: product.reviewCount,
    status: product.status,
  };
}

/* -------------------------------------------------------------------------- */
/* Seeding: keep the demo catalog present in MongoDB without clobbering edits. */
/* -------------------------------------------------------------------------- */

let seeded = false;

async function ensureCatalogSeeded(): Promise<void> {
  if (seeded || !isDatabaseConfigured()) return;

  await connectToDatabase();

  const operations = DEMO_PRODUCTS.map((product) => ({
    updateOne: {
      filter: { slug: product.slug },
      update: { $setOnInsert: fromDemoProduct(product) },
      upsert: true,
    },
  }));

  try {
    await ProductModel.bulkWrite(operations, { ordered: false });
  } catch {
    // Ignore duplicate-key races; the catalog is still usable.
  }

  seeded = true;
}

/* -------------------------------------------------------------------------- */
/* Source loading.                                                            */
/* -------------------------------------------------------------------------- */

async function loadAllProducts(): Promise<Product[]> {
  if (!isDatabaseConfigured()) {
    return DEMO_PRODUCTS;
  }

  try {
    await ensureCatalogSeeded();
    await connectToDatabase();

    const docs = await ProductModel.find({}).sort({ createdAt: -1 }).lean();
    return docs.map((doc) =>
      toProduct(doc as unknown as ProductDocument & { _id: unknown }),
    );
  } catch (error) {
    // The demo catalog mirrors what the seed inserts, so an unreachable
    // database degrades to a readable storefront instead of an error page.
    // This also lets `next build` generate product pages while Atlas is
    // briefly unreachable from the build network.
    console.warn(
      "Catalog database unavailable; serving the demo catalog.",
      error instanceof Error ? error.message : error,
    );
    return DEMO_PRODUCTS;
  }
}

/* -------------------------------------------------------------------------- */
/* Filtering / sorting (shared, in-memory; catalog is small).                 */
/* -------------------------------------------------------------------------- */

function matchesQuery(product: Product, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;

  const haystack = [
    product.name,
    product.tagline,
    product.description,
    product.category,
    product.pattern,
    ...product.colors.map((color) => color.name),
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(needle);
}

function sortProducts(items: Product[], sort: CatalogSort): Product[] {
  const sorted = [...items];

  switch (sort) {
    case "newest":
      return sorted.sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
      );
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "rating":
      return sorted.sort(
        (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
      );
    case "featured":
    default:
      return sorted.sort((a, b) => {
        const featured = Number(b.collections.featured ?? false) -
          Number(a.collections.featured ?? false);
        if (featured !== 0) return featured;
        return b.rating - a.rating;
      });
  }
}

/* -------------------------------------------------------------------------- */
/* Public read API (unchanged contract).                                      */
/* -------------------------------------------------------------------------- */

export async function getProducts(
  filters: CatalogFilters = {},
): Promise<CatalogResult> {
  const {
    q,
    category = "all",
    collection = "all",
    phoneModel,
    minPrice,
    maxPrice,
    sort = "featured",
    page = 1,
    perPage = DEFAULT_PER_PAGE,
  } = filters;

  const all = await loadAllProducts();
  let items = all.filter(isStorefrontVisible);

  if (q) items = items.filter((product) => matchesQuery(product, q));

  if (category !== "all") {
    items = items.filter((product) => product.category === category);
  }

  if (collection === "new") {
    items = items.filter((product) => product.collections.newArrival);
  } else if (collection === "best-sellers") {
    items = items.filter((product) => product.collections.bestSeller);
  } else if (collection === "featured") {
    items = items.filter((product) => product.collections.featured);
  }

  if (phoneModel) {
    items = items.filter((product) => product.phoneModels.includes(phoneModel));
  }

  if (typeof minPrice === "number") {
    items = items.filter((product) => product.price >= minPrice);
  }

  if (typeof maxPrice === "number") {
    items = items.filter((product) => product.price <= maxPrice);
  }

  const total = items.length;
  const safePerPage = Math.min(Math.max(perPage, 1), 48);
  const totalPages = Math.max(1, Math.ceil(total / safePerPage));
  const safePage = Math.min(Math.max(page, 1), totalPages);

  const sorted = sortProducts(items, sort);
  const start = (safePage - 1) * safePerPage;

  return {
    items: sorted.slice(start, start + safePerPage),
    total,
    page: safePage,
    perPage: safePerPage,
    totalPages,
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const all = await loadAllProducts();
  return (
    all.find(
      (product) => product.slug === slug && isStorefrontVisible(product),
    ) ?? null
  );
}

/**
 * Internal lookup for paid-order fulfillment.
 *
 * Fulfillment must still find a product while it is being republished or after
 * a failed publish attempt; the storefront visibility gate only applies to
 * customer-facing reads.
 */
export async function getProductBySlugForFulfillment(
  slug: string,
): Promise<Product | null> {
  const all = await loadAllProducts();
  return all.find((product) => product.slug === slug) ?? null;
}

/** Admin: all products regardless of status. */
export async function getAllProducts(): Promise<Product[]> {
  if (!isDatabaseConfigured()) {
    return DEMO_PRODUCTS;
  }
  await ensureCatalogSeeded();
  await connectToDatabase();
  const docs = await ProductModel.find({}).sort({ createdAt: -1 }).lean();
  return docs.map((doc) =>
    toProduct(doc as unknown as ProductDocument & { _id: unknown }),
  );
}

export async function getProductById(id: string): Promise<Product | null> {
  if (!isDatabaseConfigured()) {
    return DEMO_PRODUCTS.find((p) => p.id === id) ?? null;
  }
  await connectToDatabase();
  const doc = await ProductModel.findById(id).lean();
  if (!doc) return null;
  return toProduct(doc as unknown as ProductDocument & { _id: unknown });
}

export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  const { items } = await getProducts({
    collection: "featured",
    sort: "featured",
    perPage: limit,
  });
  return items;
}

export async function getNewArrivals(limit = 4): Promise<Product[]> {
  const { items } = await getProducts({
    collection: "new",
    sort: "newest",
    perPage: limit,
  });
  return items;
}

export async function getBestSellers(limit = 4): Promise<Product[]> {
  const { items } = await getProducts({
    collection: "best-sellers",
    sort: "rating",
    perPage: limit,
  });
  return items;
}

export async function getRelatedProducts(
  product: Product,
  limit = 4,
): Promise<Product[]> {
  const all = await loadAllProducts();
  const others = all.filter(
    (candidate) =>
      candidate.id !== product.id && isStorefrontVisible(candidate),
  );

  const scored = others
    .map((candidate) => {
      let score = 0;
      if (candidate.category === product.category) score += 3;
      if (candidate.collections.bestSeller) score += 1;
      if (candidate.pattern === product.pattern) score += 1;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score || b.candidate.rating - a.candidate.rating);

  return scored.slice(0, limit).map((entry) => entry.candidate);
}

export async function getAllProductSlugs(): Promise<string[]> {
  const all = await loadAllProducts();
  return all.filter(isStorefrontVisible).map(
    (product) => product.slug,
  );
}

export async function getProductsByCategory(
  category: ProductCategorySlug,
  limit = 4,
): Promise<Product[]> {
  const { items } = await getProducts({ category, perPage: limit });
  return items;
}

export async function getPriceBounds(): Promise<{ min: number; max: number }> {
  const all = await loadAllProducts();
  const prices = all
    .filter(isStorefrontVisible)
    .map((p) => p.price);
  if (prices.length === 0) return { min: 0, max: 0 };
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
  };
}

/* -------------------------------------------------------------------------- */
/* Admin mutations (MongoDB-backed).                                          */
/* -------------------------------------------------------------------------- */

export interface ProductInput {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  details: string;
  category: ProductCategorySlug;
  pattern: Product["pattern"];
  price: number;
  compareAtPrice?: number | null;
  colors?: ProductColor[];
  phoneModels?: string[];
  collections?: Product["collections"];
  rating?: number;
  reviewCount?: number;
  imageUrl?: string | null;
  printify?: Partial<NonNullable<Product["printify"]>> | null;
  status?: Product["status"];
}

/** Narrow patch used by the Printify publish service and webhook handler. */
export type ProductPublishPatch = {
  status?: Product["status"];
  printify?: Partial<NonNullable<Product["printify"]>>;
};

function printifySetValues(
  printify: Partial<NonNullable<Product["printify"]>>,
): Record<string, unknown> {
  const set: Record<string, unknown> = {};
  const scalarKeys = [
    "productId",
    "variantId",
    "publishAttemptId",
    "imageId",
    "imageSourceUrl",
    "publishingStatus",
    "publishError",
    "publishedAt",
    "lastPublishAttemptAt",
    "webhookEventIds",
  ] as const;

  for (const key of scalarKeys) {
    if (printify[key] !== undefined) {
      set[`printify.${key}`] = printify[key] ?? null;
    }
  }

  if (printify.finishVariantIds !== undefined) {
    set["printify.finishVariantIds.glossy"] =
      printify.finishVariantIds?.glossy ?? null;
    set["printify.finishVariantIds.matte"] =
      printify.finishVariantIds?.matte ?? null;
  }

  if (printify.variantIds !== undefined) {
    if (!printify.variantIds) {
      set["printify.variantIds"] = null;
    } else {
      // Replace the whole map so a republish with fewer devices cannot leave
      // stale device/finish keys that would fulfill against the wrong variant.
      const cleanVariantIds: Record<string, string | null> = {};
      for (const [key, value] of Object.entries(printify.variantIds)) {
        if (!/^[a-zA-Z0-9:_-]{1,120}$/.test(key)) continue;
        cleanVariantIds[key] = value ?? null;
      }
      set["printify.variantIds"] = cleanVariantIds;
    }
  }

  if (printify.external !== undefined) {
    set["printify.external.id"] = printify.external?.id ?? null;
    set["printify.external.handle"] = printify.external?.handle ?? null;
  }

  return set;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  await connectToDatabase();
  const doc = await ProductModel.create({
    slug: input.slug,
    name: input.name,
    tagline: input.tagline,
    description: input.description,
    details: input.details,
    category: input.category,
    pattern: input.pattern,
    price: input.price,
    compareAtPrice: input.compareAtPrice ?? undefined,
    colors: (input.colors ?? []).map((color) => ({
      slug: color.slug,
      name: color.name,
      hex: color.hex,
      accentHex: color.accentHex,
      pattern: color.pattern,
    })),
    phoneModels: input.phoneModels ?? [],
    collections: input.collections ?? {},
    rating: input.rating ?? 0,
    reviewCount: input.reviewCount ?? 0,
    imageUrl: input.imageUrl ?? undefined,
    printify: input.printify
      ? {
          productId: input.printify.productId ?? null,
          variantId: input.printify.variantId ?? null,
          finishVariantIds: {
            glossy: input.printify.finishVariantIds?.glossy ?? null,
            matte: input.printify.finishVariantIds?.matte ?? null,
          },
          variantIds: input.printify.variantIds ?? undefined,
          publishAttemptId: input.printify.publishAttemptId ?? null,
          imageId: input.printify.imageId ?? null,
          imageSourceUrl: input.printify.imageSourceUrl ?? null,
          publishingStatus: input.printify.publishingStatus ?? null,
          external: {
            id: input.printify.external?.id ?? null,
            handle: input.printify.external?.handle ?? null,
          },
          publishError: input.printify.publishError ?? null,
          publishedAt: input.printify.publishedAt ?? null,
          lastPublishAttemptAt: input.printify.lastPublishAttemptAt ?? null,
          webhookEventIds: input.printify.webhookEventIds ?? [],
        }
      : undefined,
    status: input.status ?? "draft",
  });

  // Invalidate seed cache so new products appear.
  seeded = true;

  return toProduct(doc as unknown as ProductDocument & { _id: unknown });
}

export async function updateProduct(
  id: string,
  patch: Partial<ProductInput>,
  attemptId?: string,
): Promise<Product | null> {
  await connectToDatabase();

  const update: Record<string, unknown> = {};
  if (patch.slug !== undefined) update.slug = patch.slug;
  if (patch.name !== undefined) update.name = patch.name;
  if (patch.tagline !== undefined) update.tagline = patch.tagline;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.details !== undefined) update.details = patch.details;
  if (patch.category !== undefined) update.category = patch.category;
  if (patch.pattern !== undefined) update.pattern = patch.pattern;
  if (patch.price !== undefined) update.price = patch.price;
  if (patch.compareAtPrice !== undefined)
    update.compareAtPrice = patch.compareAtPrice;
  if (patch.colors !== undefined)
    update.colors = patch.colors.map((color) => ({
      slug: color.slug,
      name: color.name,
      hex: color.hex,
      accentHex: color.accentHex,
      pattern: color.pattern,
    }));
  if (patch.phoneModels !== undefined) update.phoneModels = patch.phoneModels;
  if (patch.collections !== undefined) update.collections = patch.collections;
  if (patch.rating !== undefined) update.rating = patch.rating;
  if (patch.reviewCount !== undefined) update.reviewCount = patch.reviewCount;
  if (patch.imageUrl !== undefined) update.imageUrl = patch.imageUrl;
  if (patch.printify === null) {
    update.printify = null;
  } else if (patch.printify !== undefined) {
    Object.assign(update, printifySetValues(patch.printify));
  }
  if (patch.status !== undefined) update.status = patch.status;

  const filter = attemptId
    ? { _id: id, "printify.publishAttemptId": attemptId }
    : { _id: id };
  const doc = await ProductModel.findOneAndUpdate(filter, { $set: update }, {
    new: true,
    runValidators: true,
  }).lean();

  if (!doc) return null;
  return toProduct(doc as unknown as ProductDocument & { _id: unknown });
}

export async function deleteProduct(id: string): Promise<boolean> {
  await connectToDatabase();
  const result = await ProductModel.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function setProductStatus(
  id: string,
  status: Product["status"],
): Promise<Product | null> {
  return updateProduct(id, { status });
}

/** Admin/publishing helper that only touches status and Printify state. */
export async function updateProductPrintifyState(
  id: string,
  patch: ProductPublishPatch,
  attemptId?: string,
): Promise<Product | null> {
  return updateProduct(id, patch, attemptId);
}

export async function getProductByPrintifyId(
  printifyProductId: string,
): Promise<Product | null> {
  await connectToDatabase();
  const doc = await ProductModel.findOne({
    "printify.productId": printifyProductId,
  }).lean();
  if (!doc) return null;
  return toProduct(doc as unknown as ProductDocument & { _id: unknown });
}

const STALE_PUBLISH_MS = 60 * 60 * 1000;
const MAX_WEBHOOK_EVENT_IDS = 20;

/**
 * Atomically claim a publish attempt.
 *
 * Only one attempt may own a product at a time. A process that dies mid-flight
 * can be reclaimed after Printify's one-hour lock window expires.
 */
export async function claimProductPublish(input: {
  productId: string;
  attemptId: string;
  startedAt: string;
}): Promise<boolean> {
  await connectToDatabase();

  const staleBefore = new Date(Date.now() - STALE_PUBLISH_MS);
  const result = await ProductModel.updateOne(
    {
      _id: input.productId,
      $or: [
        { "printify.publishingStatus": { $ne: "publishing" } },
        { "printify.lastPublishAttemptAt": { $lte: staleBefore } },
        { "printify.lastPublishAttemptAt": { $exists: false } },
        { "printify.lastPublishAttemptAt": null },
      ],
    },
    {
      $set: {
        "printify.publishingStatus": "publishing",
        "printify.publishAttemptId": input.attemptId,
        "printify.publishError": null,
        "printify.lastPublishAttemptAt": new Date(input.startedAt),
      },
    },
  );

  return result.modifiedCount > 0;
}

/**
 * Atomically apply a publish-started event once.
 *
 * The event id is recorded on the product in the same update that changes the
 * publishing state. Concurrent retries therefore cannot both apply it. The
 * state guard stops a late webhook from hiding a product that already reached
 * a terminal state.
 */
export async function recordPrintifyPublishStarted(input: {
  productId: string;
  eventId: string;
  printifyProductId: string;
}): Promise<boolean> {
  await connectToDatabase();

  const result = await ProductModel.updateOne(
    {
      _id: input.productId,
      "printify.productId": input.printifyProductId,
      "printify.publishingStatus": { $in: [...PUBLISH_STARTED_STATES] },
      "printify.webhookEventIds": { $ne: input.eventId },
    },
    {
      $push: {
        "printify.webhookEventIds": {
          $each: [input.eventId],
          $slice: -MAX_WEBHOOK_EVENT_IDS,
        },
      },
      $set: { "printify.publishError": null },
    },
  );

  return result.modifiedCount > 0;
}
