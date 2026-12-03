import type { HydratedDocument } from "mongoose";

import { getProductBySlugForFulfillment } from "@/lib/catalog/repository";
import type { ProductFinishSlug } from "@/lib/catalog/types";
import type { OrderDocument } from "@/lib/db/models/order";
import { isPrintifyConfigured } from "@/lib/printify/config";
import { createPrintifyOrder } from "@/lib/printify/client";

/**
 * Hands a paid order to the print-on-demand provider.
 *
 * This runs after the money has already moved, so every provider failure is
 * recorded on the order instead of thrown: the customer must never see a
 * failed payment because a print API hiccuped. The order is retried from the
 * admin screen.
 *
 * Printify is the only fulfillment provider. The order's `gelatoOrderId` and
 * `gelatoStatus` fields are kept as provider-neutral legacy storage names so
 * existing order history stays readable without a data migration.
 */
export async function fulfillOrder(
  order: HydratedDocument<OrderDocument>,
): Promise<void> {
  if (!order.shippingAddress) {
    order.gelatoStatus = "skipped (no shipping address)";
    return;
  }

  // Customer artwork is not in the catalog, so sending these lines to Printify
  // would print a stock design instead. They are prepared by the studio.
  if (order.items.some((item) => item.design)) {
    order.gelatoStatus = "manual (custom artwork)";
    return;
  }

  if (!isPrintifyConfigured()) {
    order.gelatoStatus = "skipped (no provider configured)";
    return;
  }

  const address = order.shippingAddress;

  try {
    const lineItems = [];
    let canFulfill = true;
    for (const item of order.items) {
      // Paid orders must keep fulfilling while a product is hidden for a
      // republish, so this deliberately bypasses the storefront visibility gate.
      const product = await getProductBySlugForFulfillment(item.slug);
      const productId = product?.printify?.productId;
      const finish: ProductFinishSlug =
        item.finishSlug === "matte" ? "matte" : "glossy";
      const variantKey = `${item.phoneModelId ?? ""}:${finish}`;

      // Multi-device products need the exact model + finish variant. Only
      // legacy single-device products may use the older finish-level mapping;
      // a missing exact match must fail closed rather than print the wrong device.
      let variantId = product?.printify?.variantIds?.[variantKey] ?? null;
      if (!variantId && product && (product.phoneModels?.length ?? 0) <= 1) {
        variantId =
          product.printify?.finishVariantIds?.[finish] ??
          product.printify?.variantId ??
          null;
      }
      if (!productId || !variantId) {
        canFulfill = false;
        break;
      }
      lineItems.push({
        product_id: productId,
        variant_id: Number(variantId),
        quantity: item.quantity,
      });
    }

    if (!canFulfill || lineItems.length === 0) {
      order.gelatoStatus = "skipped (missing printify mapping)";
      return;
    }

    const printifyOrder = await createPrintifyOrder({
      externalId: order._id.toString(),
      lineItems,
      shippingMethod: 1,
      addressTo: {
        first_name: address.firstName ?? "",
        last_name: address.lastName ?? "",
        email: address.email ?? "",
        phone: address.phone ?? undefined,
        country: address.country ?? "US",
        region: address.state ?? undefined,
        address1: address.addressLine1 ?? "",
        address2: address.addressLine2 ?? undefined,
        city: address.city ?? "",
        zip: address.postCode ?? "",
      },
    });
    order.gelatoOrderId = printifyOrder.id;
    order.gelatoStatus = "created (printify)";
  } catch (error) {
    order.gelatoStatus = `printify failed: ${error instanceof Error ? error.message : "unknown"}`;
  }
}
