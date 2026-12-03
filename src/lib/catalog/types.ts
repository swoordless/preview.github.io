/**
 * Catalog domain types.
 *
 * These mirror the shape of the future MongoDB/Mongoose documents so that the
 * storefront does not need to change when the demo repository is replaced by
 * database-backed queries in Phase 2.
 *
 * Money is always stored as an integer amount of minor units (cents) to avoid
 * floating point rounding errors.
 */

export type CasePattern =
  | "terrazzo"
  | "marble"
  | "gradient"
  | "botanical"
  | "waves"
  | "arcs"
  | "grid"
  | "checker"
  | "ink"
  | "sunset"
  | "linen"
  | "orbit";

/** Surface finish offered on every case. */
export type ProductFinishSlug = "glossy" | "matte";

/** State of the Printify publish handshake for a catalog product. */
export type ProductPublishStatus =
  | "draft"
  | "publishing"
  | "published"
  | "failed";

export type ProductCategorySlug =
  | "minimal"
  | "art"
  | "nature"
  | "texture"
  | "clear";

export interface ProductCategory {
  slug: ProductCategorySlug;
  name: string;
  description: string;
}

/** A physical device the case can be produced for. */
export interface PhoneModel {
  id: string;
  name: string;
  brand: "Apple" | "Samsung";
  /** Used for grouping in the variant picker. */
  family: string;
}

/** A purchasable colourway of a design. */
export interface ProductColor {
  /** Stable slug used in URLs and cart lines. */
  slug: string;
  name: string;
  /** Primary case body colour. */
  hex: string;
  /** Secondary colour used by the artwork. */
  accentHex: string;
  /**
   * Optional pattern override so a colourway can use different artwork
   * (for example a clear case with a transparent body).
   */
  pattern?: CasePattern;
  /** Optional uploaded image URL for this colourway (Vercel Blob). */
  imageUrl?: string | null;
}

export interface ProductImage {
  /** Local render key. Becomes a Cloudinary public id in Phase 2. */
  src: string;
  alt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  /** Short editorial line used on cards and the PDP hero. */
  tagline: string;
  description: string;
  /** Longer brand story shown in the PDP detail accordion. */
  details: string;

  category: ProductCategorySlug;
  /** Design pattern rendered by the local placeholder artwork. */
  pattern: CasePattern;

  /** Current selling price in cents (USD). */
  price: number;
  /** Optional strike-through price in cents. */
  compareAtPrice?: number;

  colors: ProductColor[];
  /** Phone model ids this design is available for. */
  phoneModels: string[];

  collections: {
    newArrival?: boolean;
    bestSeller?: boolean;
    featured?: boolean;
  };

  rating: number;
  reviewCount: number;

  /** Optional uploaded hero image URL (Vercel Blob). Falls back to CaseArtwork. */
  imageUrl?: string | null;

  /** Printify mapping (optional print-on-demand provider). */
  printify?: {
    productId: string | null;
    /** Default variant, used when no finish-specific variant is configured. */
    variantId: string | null;
    finishVariantIds?: Partial<Record<ProductFinishSlug, string | null>> | null;
    /** Exact device + finish variant ids, keyed as `${modelId}:${finishSlug}`. */
    variantIds?: Record<string, string | null> | null;
    /** Id of the publish attempt that owns the current state. */
    publishAttemptId?: string | null;
    /** Media-library image id used by the Printify product. */
    imageId?: string | null;
    /** Source artwork URL the uploaded image was created from. */
    imageSourceUrl?: string | null;
    publishingStatus?: ProductPublishStatus | null;
    /** External storefront references reported back to Printify. */
    external?: {
      id?: string | null;
      handle?: string | null;
    } | null;
    /** Safe, admin-facing reason the last publish attempt failed. */
    publishError?: string | null;
    publishedAt?: string | null;
    lastPublishAttemptAt?: string | null;
    /** Printify event ids already applied, so replays are no-ops. */
    webhookEventIds?: string[] | null;
  } | null;

  status: "draft" | "active" | "archived";
  createdAt: string;
  updatedAt: string;
}

export interface CatalogFilters {
  q?: string;
  category?: ProductCategorySlug | "all";
  collection?: "new" | "best-sellers" | "featured" | "all";
  phoneModel?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: CatalogSort;
  page?: number;
  perPage?: number;
}

export type CatalogSort =
  | "featured"
  | "newest"
  | "price-asc"
  | "price-desc"
  | "rating";

export interface CatalogResult {
  items: Product[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}
