import type {
  PrintifyCatalogVariant,
  PrintifyProductInput,
} from "./publish-service";
import { printifyApiBase, printifyShopIdNumber, printifyToken } from "./config";
import { PrintifyRequestError } from "./errors";

function requireShopId(): string {
  const id = printifyShopIdNumber();
  if (!id) {
    throw new PrintifyRequestError(undefined, { errors: { shop_id: true } });
  }
  return String(id);
}

async function printifyFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = printifyToken();
  if (!token) {
    throw new PrintifyRequestError(undefined, { errors: { configuration: true } });
  }

  const response = await fetch(`${printifyApiBase()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });

  // Never copy an upstream body into an error message or a log. Only the HTTP
  // status and validation field names are surfaced by PrintifyRequestError.
  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw new PrintifyRequestError(response.status, payload);
  }

  return (payload ?? {}) as T;
}

export interface PrintifyShop {
  id: number;
  title: string;
}

export interface PrintifyProduct {
  id: string;
  title: string;
  description: string;
  variants: Array<{
    id: number;
    title: string;
    price: number;
    is_enabled: boolean;
    sku?: string;
  }>;
  images: Array<{ src: string; is_default: boolean }>;
}

export interface PrintifyWebhook {
  id: string;
  topic: string;
  url: string;
  shop_id: number;
}

export async function listShops(): Promise<PrintifyShop[]> {
  return printifyFetch<PrintifyShop[]>("/shops.json");
}

export async function listProducts(
  page = 1,
  limit = 50,
): Promise<{ data: PrintifyProduct[]; last_page: number }> {
  const shopId = requireShopId();
  return printifyFetch<{ data: PrintifyProduct[]; last_page: number }>(
    `/shops/${shopId}/products.json?page=${page}&limit=${limit}`,
  );
}

/**
 * Finds a previously created product by its deterministic first-variant SKU.
 * Bounded paging keeps a retry cheap when no orphan exists.
 */
export async function findPrintifyProductBySku(
  sku: string,
  maxPages = 10,
): Promise<string | null> {
  for (let page = 1; page <= maxPages; page += 1) {
    const result = await listProducts(page, 100);
    const match = result.data.find((product) =>
      product.variants.some((variant) => variant.sku === sku),
    );
    if (match) return match.id;
    if (!result.data.length || page >= result.last_page) return null;
  }
  return null;
}

export async function getProduct(productId: string): Promise<PrintifyProduct> {
  const shopId = requireShopId();
  return printifyFetch<PrintifyProduct>(
    `/shops/${shopId}/products/${encodeURIComponent(productId)}.json`,
  );
}

export async function listBlueprintVariants(
  blueprintId: number,
  printProviderId: number,
): Promise<PrintifyCatalogVariant[]> {
  const result = await printifyFetch<
    { variants?: PrintifyCatalogVariant[] } | PrintifyCatalogVariant[]
  >(
    `/catalog/blueprints/${blueprintId}/print_providers/${printProviderId}/variants.json`,
  );

  if (Array.isArray(result)) return result;
  return result?.variants ?? [];
}

export async function uploadPrintifyImage(input: {
  fileName: string;
  contents: string;
}): Promise<{ id: string }> {
  return printifyFetch<{ id: string }>("/uploads/images.json", {
    method: "POST",
    body: JSON.stringify({
      file_name: input.fileName,
      contents: input.contents,
    }),
  });
}

export async function createPrintifyProduct(
  input: PrintifyProductInput,
): Promise<{ id: string }> {
  const shopId = requireShopId();
  return printifyFetch<{ id: string }>(`/shops/${shopId}/products.json`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updatePrintifyProduct(
  productId: string,
  input: PrintifyProductInput,
): Promise<unknown> {
  const shopId = requireShopId();
  return printifyFetch<unknown>(
    `/shops/${shopId}/products/${encodeURIComponent(productId)}.json`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    },
  );
}

export async function publishPrintifyProduct(
  productId: string,
  details: Record<string, boolean>,
): Promise<unknown> {
  const shopId = requireShopId();
  return printifyFetch<unknown>(
    `/shops/${shopId}/products/${encodeURIComponent(productId)}/publish.json`,
    {
      method: "POST",
      body: JSON.stringify(details),
    },
  );
}

export async function markPrintifyPublishingSucceeded(
  productId: string,
  external: { id: string; handle: string },
): Promise<unknown> {
  const shopId = requireShopId();
  return printifyFetch<unknown>(
    `/shops/${shopId}/products/${encodeURIComponent(productId)}/publishing_succeeded.json`,
    {
      method: "POST",
      body: JSON.stringify({ external }),
    },
  );
}

export async function markPrintifyPublishingFailed(
  productId: string,
  reason: string,
): Promise<unknown> {
  const shopId = requireShopId();
  return printifyFetch<unknown>(
    `/shops/${shopId}/products/${encodeURIComponent(productId)}/publishing_failed.json`,
    {
      method: "POST",
      body: JSON.stringify({ reason }),
    },
  );
}

export async function listWebhooks(): Promise<PrintifyWebhook[]> {
  const shopId = requireShopId();
  const result = await printifyFetch<PrintifyWebhook[] | { data: PrintifyWebhook[] }>(
    `/shops/${shopId}/webhooks.json`,
  );
  return Array.isArray(result) ? result : (result?.data ?? []);
}

export interface PrintifyAddress {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  country: string;
  region?: string;
  address1: string;
  address2?: string;
  city: string;
  zip: string;
}

export async function createPrintifyOrder(input: {
  externalId: string;
  lineItems: Array<{ product_id: string; variant_id: number; quantity: number }>;
  shippingMethod: number;
  addressTo: PrintifyAddress;
}): Promise<{ id: string; [key: string]: unknown }> {
  const shopId = requireShopId();
  return printifyFetch<{ id: string; [key: string]: unknown }>(
    `/shops/${shopId}/orders.json`,
    {
      method: "POST",
      body: JSON.stringify({
        external_id: input.externalId,
        line_items: input.lineItems,
        shipping_method: input.shippingMethod,
        address_to: input.addressTo,
      }),
    },
  );
}
