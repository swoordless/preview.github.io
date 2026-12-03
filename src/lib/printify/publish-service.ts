import { randomUUID } from "node:crypto";

import { PHONE_MODELS } from "@/lib/catalog/catalog-config";
import { isPublishStartedApplicable } from "@/lib/catalog/visibility";
import type { Product } from "@/lib/catalog/types";
import { printifyErrorMessage } from "./errors";

export const DEFAULT_BLUEPRINT_ID = 371;
export const DEFAULT_PRINT_PROVIDER_ID = 99;

const FINISHES = ["Glossy", "Matte"] as const;

export const PRINTIFY_PUBLISH_DETAILS = {
  title: true,
  description: true,
  images: true,
  variants: true,
  tags: true,
  keyFeatures: true,
  shipping_template: true,
} as const;

export interface PrintifyCatalogVariant {
  id: number;
  title: string;
  options?: { size?: string; surface?: string };
  placeholders?: Array<{ position: string }>;
}

export interface PublishableProduct {
  slug: string;
  name: string;
  description: string;
  category: string;
  price: number;
  phoneModels: string[];
}

export interface PrintifyProductInput {
  title: string;
  description: string;
  blueprint_id: number;
  print_provider_id: number;
  variants: Array<{
    id: number;
    price: number;
    sku: string;
    is_enabled: boolean;
    is_default: boolean;
  }>;
  print_areas: Array<{
    variant_ids: number[];
    placeholders: Array<{
      position: string;
      images: Array<{ id: string; x: number; y: number; scale: number; angle: number }>;
    }>;
  }>;
  tags: string[];
  visible: boolean;
}

export interface ProductPublishPatch {
  status?: Product["status"];
  printify?: Partial<NonNullable<Product["printify"]>>;
}

export interface PrintifyProductBuild {
  input: PrintifyProductInput;
  /** Exact variant id per `${modelId}:${finishSlug}`, for fulfillment. */
  variantIds: Record<string, string>;
}

export interface PublishDeps {
  getProduct(id: string): Promise<Product | null>;
  claimPublish(input: {
    productId: string;
    attemptId: string;
    startedAt: string;
  }): Promise<boolean>;
  saveProductPatch(
    id: string,
    patch: ProductPublishPatch,
    attemptId?: string,
  ): Promise<Product | null>;
  uploadArtwork(url: string): Promise<string>;
  listVariants(
    blueprintId: number,
    printProviderId: number,
  ): Promise<PrintifyCatalogVariant[]>;
  /** Finds an orphaned Printify product when the local id was not persisted. */
  findProductBySku(sku: string): Promise<string | null>;
  createPrintifyProduct(input: PrintifyProductInput): Promise<{ id: string }>;
  updatePrintifyProduct(id: string, input: PrintifyProductInput): Promise<unknown>;
  publishPrintifyProduct(
    id: string,
    details: typeof PRINTIFY_PUBLISH_DETAILS,
  ): Promise<unknown>;
  markPublishingSucceeded(
    id: string,
    external: { id: string; handle: string },
  ): Promise<unknown>;
  markPublishingFailed(id: string, reason: string): Promise<unknown>;
  newAttemptId?: () => string;
  now?: () => Date;
  siteUrl?: () => string;
}

export interface PublishResult {
  status: "published";
  product: Product;
  printifyProductId: string;
}

export interface PrintifyPublishStartedEvent {
  id?: string;
  type?: string;
  resource?: {
    id?: string | number;
    type?: string;
    data?: { shop_id?: number | string; action?: string };
  };
}

export interface WebhookResult {
  applied: boolean;
  duplicate?: boolean;
  ignored?: "type" | "shop" | "product" | "event-id" | "terminal";
}

export interface PublishStartedDeps {
  findByPrintifyId(printifyProductId: string): Promise<Product | null>;
  markStarted(input: {
    productId: string;
    eventId: string;
    printifyProductId: string;
  }): Promise<boolean>;
}

/** Errors created here are already safe to show in the admin UI. */
export class PublishInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PublishInputError";
  }
}

/** Safe-to-display failure that already passed through the error whitelist. */
export class PublishFailureError extends Error {
  readonly safeMessage: string;

  constructor(safeMessage: string) {
    super(safeMessage);
    this.name = "PublishFailureError";
    this.safeMessage = safeMessage;
  }
}

/** Another admin or process already owns this product's publish attempt. */
export class PublishConflictError extends PublishInputError {
  constructor() {
    super(
      "This product is already being published. Wait for the current attempt to finish.",
    );
    this.name = "PublishConflictError";
  }
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function finishSlug(finish: string): string {
  return finish.toLowerCase();
}

/**
 * Translate a Foldren catalog product into the Printify create/update payload.
 *
 * Device names come from the same `PHONE_MODELS` list the storefront uses, and
 * catalog variants are matched by provider option titles rather than a second
 * hard-coded id table, so a new Printify device works without another mapping.
 */
export function buildPrintifyProductData(
  product: PublishableProduct,
  catalog: PrintifyCatalogVariant[],
  imageId: string,
  config: { blueprintId?: number; printProviderId?: number } = {},
): PrintifyProductBuild {
  const variants: PrintifyProductInput["variants"] = [];
  const variantIds: Record<string, string> = {};
  const matched: PrintifyCatalogVariant[] = [];
  const seen = new Set<number>();

  for (const modelId of product.phoneModels) {
    const model = PHONE_MODELS.find((candidate) => candidate.id === modelId);
    const size = normalize(model?.name ?? modelId);
    if (!model && !size) continue;

    for (const finish of FINISHES) {
      const variant = catalog.find(
        (candidate) =>
          normalize(candidate.options?.size ?? "") === size &&
          normalize(candidate.options?.surface ?? "") === normalize(finish),
      );
      if (!variant || seen.has(variant.id)) continue;

      seen.add(variant.id);
      matched.push(variant);
      variantIds[`${modelId}:${finishSlug(finish)}`] = String(variant.id);
      variants.push({
        id: variant.id,
        price: product.price,
        sku: `${product.slug}-${modelId}-${finishSlug(finish)}`,
        is_enabled: true,
        is_default: variants.length === 0,
      });
    }
  }

  if (variants.length === 0) {
    throw new PublishInputError(
      "No supported Printify variants were found for the selected devices.",
    );
  }

  const position = matched[0]?.placeholders?.[0]?.position ?? "front";

  const input: PrintifyProductInput = {
    title: product.name,
    description: product.description,
    blueprint_id: config.blueprintId ?? DEFAULT_BLUEPRINT_ID,
    print_provider_id: config.printProviderId ?? DEFAULT_PRINT_PROVIDER_ID,
    variants,
    print_areas: [
      {
        variant_ids: variants.map((variant) => variant.id),
        placeholders: [
          {
            position,
            images: [{ id: imageId, x: 0.5, y: 0.5, scale: 1, angle: 0 }],
          },
        ],
      },
    ],
    tags: [product.category],
    visible: true,
  };

  return { input, variantIds };
}

/** Backwards-compatible accessor used by the mapping tests and dry runs. */
export function buildPrintifyProductInput(
  product: PublishableProduct,
  catalog: PrintifyCatalogVariant[],
  imageId: string,
  config: { blueprintId?: number; printProviderId?: number } = {},
): PrintifyProductInput {
  return buildPrintifyProductData(product, catalog, imageId, config).input;
}

function defaultSiteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL;
  if (configured) return configured.replace(/\/+$/, "");
  return "http://localhost:3000";
}

const FINAL_SAVE_RETRIES = 3;

function externalStoreHandle(
  productId: string,
  product: PublishableProduct,
  deps: PublishDeps,
): { id: string; handle: string } {
  const siteUrl = (deps.siteUrl ?? defaultSiteUrl)().replace(/\/+$/, "");
  return {
    id: productId,
    handle: `${siteUrl}/products/${encodeURIComponent(product.slug)}`,
  };
}

function publishedPatch(
  external: { id: string; handle: string },
  publishedAt: string,
): Record<string, unknown> {
  return {
    status: "active",
    printify: {
      publishingStatus: "published",
      external,
      publishError: null,
      publishedAt,
    },
  };
}

function safeReason(error: unknown): string {
  if (error instanceof PublishInputError || error instanceof PublishFailureError) {
    return error.message;
  }
  return printifyErrorMessage(error);
}

/**
 * Create/save/publish a Foldren product through the custom Printify store
 * handshake.
 *
 * Printify keeps custom-integration products locked after `publish.json` until
 * we either report the external storefront product or report a failure. Every
 * terminal path here therefore records state in MongoDB and explicitly unlocks
 * Printify when the publish could not be completed.
 */
export async function publishFoldrenProduct(
  productId: string,
  deps: PublishDeps,
): Promise<PublishResult> {
  const product = await deps.getProduct(productId);
  if (!product) {
    throw new PublishInputError("Product not found.");
  }
  if (!product.imageUrl) {
    throw new PublishInputError(
      "Add a product image before publishing to Printify.",
    );
  }

  const now = deps.now ?? (() => new Date());
  const attemptId = deps.newAttemptId?.() ?? randomUUID();
  const claimed = await deps.claimPublish({
    productId,
    attemptId,
    startedAt: now().toISOString(),
  });
  if (!claimed) throw new PublishConflictError();

  const existing = product.printify ?? null;
  let printifyProductId = existing?.productId ?? null;
  let imageId = existing?.imageId ?? null;
  let imageSourceUrl = existing?.imageSourceUrl ?? null;

  // Once Printify has accepted `publishing_succeeded`, the store is unlocked.
  // A later local database error must never call `publishing_failed`.
  let phase: "setup" | "publish" | "succeeded" | "persist" = "setup";

  try {
    if (!imageId || imageSourceUrl !== product.imageUrl) {
      imageId = await deps.uploadArtwork(product.imageUrl);
      imageSourceUrl = product.imageUrl;
    }

    const catalog = await deps.listVariants(
      DEFAULT_BLUEPRINT_ID,
      DEFAULT_PRINT_PROVIDER_ID,
    );
    const { input, variantIds } = buildPrintifyProductData(
      product,
      catalog,
      imageId,
    );

    if (printifyProductId) {
      await deps.updatePrintifyProduct(printifyProductId, input);
    } else {
      // A previous attempt may have created the product but failed before it
      // could persist the id. Reuse it by its deterministic first-variant SKU
      // instead of creating a second Printify product.
      const sku = input.variants[0]?.sku;
      const existingId = sku ? await deps.findProductBySku(sku) : null;
      if (existingId) {
        printifyProductId = existingId;
        await deps.updatePrintifyProduct(printifyProductId, input);
      } else {
        const created = await deps.createPrintifyProduct(input);
        printifyProductId = created.id;
      }
    }

    const saved = await deps.saveProductPatch(
      productId,
      {
        printify: {
          productId: printifyProductId,
          imageId,
          imageSourceUrl,
          publishingStatus: "publishing",
          variantId:
            String(input.variants.find((variant) => variant.is_default)?.id ?? "") ||
            null,
          finishVariantIds: {
            glossy: String(input.variants.find((variant) => variant.sku.endsWith("-glossy"))?.id ?? "") || null,
            matte: String(input.variants.find((variant) => variant.sku.endsWith("-matte"))?.id ?? "") || null,
          },
          variantIds,
          publishError: null,
        },
      },
      attemptId,
    );
    if (!saved) {
      throw new PublishInputError("Product not found while publishing.");
    }

    phase = "publish";
    await deps.publishPrintifyProduct(
      printifyProductId,
      PRINTIFY_PUBLISH_DETAILS,
    );

    const external = externalStoreHandle(productId, product, deps);

    phase = "succeeded";
    await deps.markPublishingSucceeded(printifyProductId, external);

    phase = "persist";
    const publishedAt = now().toISOString();
    const updated = await deps.saveProductPatch(
      productId,
      publishedPatch(external, publishedAt),
      attemptId,
    );

    if (!updated) {
      throw new PublishInputError("Product not found after publishing.");
    }

    return {
      status: "published",
      product: updated,
      printifyProductId,
    };
  } catch (error) {
    const reason = safeReason(error);

    if (printifyProductId && (phase === "setup" || phase === "publish")) {
      try {
        await deps.markPublishingFailed(printifyProductId, reason);
      } catch {
        // Printify unlocks the product after an hour. The local failed state
        // still lets the admin retry safely.
      }
    }

    // Printify already accepted `publishing_succeeded`. A local database error
    // here must converge to published, never to failed.
    if (phase === "persist") {
      const external = externalStoreHandle(productId, product, deps);
      const patch = publishedPatch(external, now().toISOString());
      let reconciled = null;
      for (let retry = 0; retry < FINAL_SAVE_RETRIES; retry += 1) {
        reconciled = await deps
          .saveProductPatch(productId, patch, attemptId)
          .catch(() => null);
        if (reconciled) break;
      }

      if (reconciled) {
        return {
          status: "published",
          product: reconciled,
          printifyProductId: printifyProductId ?? "",
        };
      }

      // If the database remains unavailable, stay publishing (hidden) instead
      // of failed. A retry can finish the local side without contradicting the
      // already-unlocked Printify product.
      await deps
        .saveProductPatch(
          productId,
          {
            printify: {
              publishingStatus: "publishing",
              publishError: reason,
            },
          },
          attemptId,
        )
        .catch(() => null);

      throw new PublishFailureError(reason);
    }

    const updated = await deps
      .saveProductPatch(
        productId,
        {
          printify: {
            publishingStatus: "failed",
            publishError: reason,
          },
        },
        attemptId,
      )
      .catch(() => null);

    const failure = new PublishFailureError(reason);
    if (updated) {
      Object.assign(failure, { product: updated });
    }
    throw failure;
  }
}

/**
 * Apply the signed `product:publish:started` event exactly once.
 *
 * Printify retries webhooks on any non-2xx response, so the event id is the
 * idempotency key. A replay returns without changing product state.
 */
export async function processPrintifyPublishStarted(
  event: PrintifyPublishStartedEvent,
  deps: PublishStartedDeps,
  config: { shopId?: number } = {},
): Promise<WebhookResult> {
  if (event.type !== "product:publish:started") {
    return { applied: false, ignored: "type" };
  }

  const shopId = event.resource?.data?.shop_id;
  if (
    config.shopId !== undefined &&
    (shopId === undefined || Number(shopId) !== config.shopId)
  ) {
    return { applied: false, ignored: "shop" };
  }

  const eventId = typeof event.id === "string" ? event.id.trim() : "";
  const printifyProductId = String(event.resource?.id ?? "").trim();
  if (!eventId || !printifyProductId) {
    return { applied: false, ignored: "event-id" };
  }

  const product = await deps.findByPrintifyId(printifyProductId);
  if (!product) {
    return { applied: false, ignored: "product" };
  }
  if (!isPublishStartedApplicable(product)) {
    return { applied: false, ignored: "terminal" };
  }

  const applied = await deps.markStarted({
    productId: product.id,
    eventId,
    printifyProductId,
  });

  return applied
    ? { applied: true }
    : { applied: false, duplicate: true };
}
