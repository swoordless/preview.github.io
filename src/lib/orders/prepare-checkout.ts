import { calculateCartTotals, type CartTotals } from "@/lib/cart/totals";
import { clampQuantity, createLineId, type CartLine } from "@/lib/cart/types";
import { getProductBySlug } from "@/lib/catalog/repository";
import { getProductFinish, isProductFinishSlug } from "@/lib/catalog/finishes";
import type { ProductFinishSlug } from "@/lib/catalog/types";
import {
  CheckoutValidationError,
  validateIncomingDesign,
} from "@/lib/custom-design/incoming";
import type { CustomDesignRef } from "@/lib/custom-design/types";

export { CheckoutValidationError, validateIncomingDesign };
import {
  normalizeCountry,
  resolveShippingMethod,
  shippingRegionFor,
  type ShippingMethodId,
  type ShippingRegion,
} from "@/lib/commerce/shipping";
import { DiscountError, resolveDiscount } from "@/lib/discounts/resolve";

/**
 * Server-side checkout preparation, shared by every payment provider.
 *
 * The browser sends what it thinks the cart is; this module rebuilds it from
 * the catalog and the shipping rules before a single cent is charged. Nothing
 * in the returned totals can be influenced by the client.
 */

export interface OrderItemInput {
  productId: string;
  slug: string;
  name: string;
  colorSlug: string;
  colorName: string;
  finishSlug: ProductFinishSlug;
  finishName: string;
  phoneModelId: string;
  phoneModelName: string;
  unitPrice: number;
  quantity: number;
  /** Private, signed artwork reference for a customer-designed case. */
  design?: CustomDesignRef;
}

export interface ShippingAddressInput {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postCode: string;
  country: string;
  email: string;
  phone?: string;
  companyName?: string;
}

export interface PreparedCheckout {
  items: OrderItemInput[];
  cartLines: CartLine[];
  totals: CartTotals;
  /** The code that produced `totals.discount`, or null when none was used. */
  discountCode: string | null;
  shippingMethodId: ShippingMethodId;
  shippingRegion: ShippingRegion;
  shippingAddress: ShippingAddressInput;
}

interface IncomingLine {
  slug?: unknown;
  colorSlug?: unknown;
  finishSlug?: unknown;
  phoneModelId?: unknown;
  phoneModelName?: unknown;
  quantity?: unknown;
  design?: unknown;
}

function text(value: unknown): string | undefined {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed.length > 0 ? trimmed : undefined;
}

export function sanitizeAddress(value: unknown): ShippingAddressInput | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;

  const firstName = text(raw.firstName);
  const lastName = text(raw.lastName);
  const addressLine1 = text(raw.addressLine1);
  const city = text(raw.city);
  const postCode = text(raw.postCode);
  const country = text(raw.country);
  const email = text(raw.email);

  // Anything less than a deliverable address is not worth storing: print-on-demand
  // providers reject it and the customer would have been charged for nothing.
  if (!firstName || !lastName || !addressLine1 || !city || !postCode || !country || !email) {
    return undefined;
  }

  return {
    firstName,
    lastName,
    addressLine1,
    addressLine2: text(raw.addressLine2),
    city,
    state: text(raw.state),
    postCode,
    country,
    email,
    phone: text(raw.phone),
    companyName: text(raw.companyName),
  };
}

export async function prepareCheckout(payload: unknown): Promise<PreparedCheckout> {
  const body = payload as {
    lines?: unknown;
    shippingMethodId?: unknown;
    shippingAddress?: unknown;
    discountCode?: unknown;
  };
  const lines = body?.lines;

  if (!Array.isArray(lines) || lines.length === 0) {
    throw new CheckoutValidationError("Cart is empty.");
  }

  const items: OrderItemInput[] = [];
  const presentation = new Map<
    string,
    Pick<CartLine, "id" | "pattern" | "base" | "accent" | "transparent">
  >();

  for (const rawLine of lines as IncomingLine[]) {
    const slug = text(rawLine.slug);
    const colorSlug = text(rawLine.colorSlug);
    const rawFinishValue = rawLine.finishSlug;
    const phoneModelId = text(rawLine.phoneModelId);
    if (!slug || !colorSlug || !phoneModelId) {
      throw new CheckoutValidationError("One of the cart lines is incomplete.");
    }
    const design = validateIncomingDesign(rawLine.design);

    // Pre-finish carts have no value: they were sold as Glossy. An explicit but
    // unknown finish (including a malformed non-string) is rejected so the
    // wrong surface can never be produced.
    if (
      rawFinishValue !== undefined &&
      rawFinishValue !== null &&
      !isProductFinishSlug(rawFinishValue)
    ) {
      throw new CheckoutValidationError("Finish unavailable.");
    }
    const finishSlug: ProductFinishSlug = isProductFinishSlug(rawFinishValue)
      ? rawFinishValue
      : "glossy";
    const finish = getProductFinish(finishSlug);

    const product = await getProductBySlug(slug);
    if (!product || product.status !== "active") {
      throw new CheckoutValidationError(`Product unavailable: ${slug}`);
    }

    const color = product.colors.find((entry) => entry.slug === colorSlug);
    if (!color) {
      throw new CheckoutValidationError(`Colour unavailable: ${colorSlug}`);
    }

    items.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      colorSlug: color.slug,
      colorName: color.name,
      finishSlug: finish.slug,
      finishName: finish.name,
      phoneModelId,
      phoneModelName: text(rawLine.phoneModelName) ?? phoneModelId,
      unitPrice: product.price,
      quantity: clampQuantity(Number(rawLine.quantity)),
      ...(design ? { design } : {}),
    });

    const id = createLineId(
      product.id,
      color.slug,
      phoneModelId,
      finish.slug,
      design?.pathname,
    );
    presentation.set(id, {
      id,
      pattern: color.pattern ?? product.pattern,
      base: color.hex,
      accent: color.accentHex,
      transparent: product.category === "clear",
    });
  }

  const cartLines: CartLine[] = items.map((item) => ({
    ...presentation.get(
      createLineId(
        item.productId,
        item.colorSlug,
        item.phoneModelId,
        item.finishSlug,
        item.design?.pathname,
      ),
    )!,
    productId: item.productId,
    slug: item.slug,
    name: item.name,
    colorSlug: item.colorSlug,
    colorName: item.colorName,
    finishSlug: item.finishSlug,
    finishName: item.finishName,
    phoneModelId: item.phoneModelId,
    phoneModelName: item.phoneModelName,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
    ...(item.design ? { design: item.design } : {}),
  }));

  const shippingAddress = sanitizeAddress(body?.shippingAddress);
  if (!shippingAddress) {
    throw new CheckoutValidationError(
      "Add a shipping address before paying. Delivery and its cost depend on where the case goes.",
    );
  }

  // Shipping is priced per destination, so a two-letter code is the difference
  // between the US rate and the rest-of-world rate. Refuse anything else rather
  // than silently charging the wrong region.
  const country = normalizeCountry(shippingAddress.country);
  if (!country) {
    throw new CheckoutValidationError(
      "Enter the country as a two-letter code, such as US, CA or FR.",
    );
  }
  shippingAddress.country = country;

  const method = resolveShippingMethod(country, body?.shippingMethodId);

  const baseTotals = calculateCartTotals(cartLines, {
    shippingMethodId: method.id,
    country,
  });

  // A code is priced here, from the catalog subtotal — never from an amount the
  // browser sent.
  const discountCode = text(body?.discountCode) ?? null;
  let discount = 0;
  if (discountCode) {
    try {
      discount = (await resolveDiscount(discountCode, baseTotals.subtotal))
        .discountCents;
    } catch (error) {
      if (error instanceof DiscountError) {
        throw new CheckoutValidationError(error.message);
      }
      throw error;
    }
  }

  return {
    items,
    cartLines,
    totals: discount
      ? calculateCartTotals(cartLines, {
          shippingMethodId: method.id,
          country,
          discount,
        })
      : baseTotals,
    discountCode: discount ? discountCode : null,
    shippingMethodId: method.id,
    shippingRegion: shippingRegionFor(country),
    shippingAddress,
  };
}
