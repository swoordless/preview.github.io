import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  createLineId,
  isCartLine,
  normalizeCartLine,
  normalizeCartLines,
  toCartLine,
} from "../src/lib/cart/types.ts";
import {
  getProductFinishName,
  isProductFinishSlug,
  PRODUCT_FINISHES,
} from "../src/lib/catalog/finishes.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

function line(finishSlug = "glossy") {
  return {
    productId: "product-1",
    slug: "quiet-terrazzo",
    name: "Quiet Terrazzo",
    pattern: "terrazzo",
    base: "#F1EADF",
    accent: "#B4694A",
    transparent: false,
    colorSlug: "default",
    colorName: "Default",
    finishSlug,
    finishName: getProductFinishName(finishSlug),
    phoneModelId: "iphone-16",
    phoneModelName: "iPhone 16",
    unitPrice: 2999,
  };
}

describe("product finish options", () => {
  it("offers exactly Glossy and Matte on every product", () => {
    assert.deepEqual(
      PRODUCT_FINISHES.map((finish) => [finish.slug, finish.name]),
      [
        ["glossy", "Glossy"],
        ["matte", "Matte"],
      ],
    );
    assert.equal(isProductFinishSlug("glossy"), true);
    assert.equal(isProductFinishSlug("matte"), true);
    assert.equal(isProductFinishSlug("satin"), false);
    assert.equal(getProductFinishName("matte"), "Matte");
  });

  it("keys cart lines by finish so both options can coexist", () => {
    const glossy = toCartLine(line("glossy"), 1);
    const matte = toCartLine(line("matte"), 2);

    assert.equal(createLineId("p", "c", "m", "glossy"), "p:c:m:glossy");
    assert.notEqual(glossy.id, matte.id);
    assert.equal(glossy.finishSlug, "glossy");
    assert.equal(matte.finishName, "Matte");
    assert.equal(isCartLine(glossy), true);
    assert.equal(isCartLine(matte), true);
  });

  it("rejects stored lines with a missing or unknown finish", () => {
    const missing = { ...line(), finishSlug: undefined };
    const unknown = { ...line(), finishSlug: "satin" };

    assert.equal(isCartLine(missing), false);
    assert.equal(isCartLine(unknown), false);
  });

  it("migrates legacy stored lines to Glossy without trusting their id", () => {
    const legacy = {
      ...line(),
      id: "product-1:default:iphone-16",
      finishSlug: undefined,
      finishName: undefined,
      quantity: 3,
    };
    const normalized = normalizeCartLine(legacy);

    assert.ok(normalized);
    assert.equal(normalized.id, "product-1:default:iphone-16:glossy");
    assert.equal(normalized.finishSlug, "glossy");
    assert.equal(normalized.finishName, "Glossy");
    assert.equal(normalized.quantity, 3);
  });

  it("deduplicates migrated and explicit lines that resolve to one finish", () => {
    const legacy = {
      ...line(),
      id: "product-1:default:iphone-16",
      finishSlug: undefined,
      finishName: undefined,
      quantity: 1,
    };
    const lines = normalizeCartLines([legacy, { ...line("glossy"), quantity: 2 }]);

    assert.equal(lines.length, 1);
    assert.equal(lines[0].quantity, 3);
    assert.equal(lines[0].id, "product-1:default:iphone-16:glossy");
  });

  it("carries the finish from selection through checkout to the order", () => {
    const productDetail = read("src/components/storefront/product-detail.tsx");
    const prepareCheckout = read("src/lib/orders/prepare-checkout.ts");
    const orderModel = read("src/lib/db/models/order.ts");
    const paypalCheckout = read("src/components/checkout/paypal-checkout.tsx");
    const stripeCheckout = read("src/components/checkout/stripe-checkout.tsx");
    const paypalRoute = read("src/app/api/paypal/create-order/route.ts");

    assert.match(productDetail, /name="finish"/);
    assert.match(productDetail, /size-5 shrink-0 accent-primary/);
    assert.match(productDetail, /finishSlug: selectedFinish\.slug/);
    assert.match(prepareCheckout, /finish unavailable/i);
    assert.match(prepareCheckout, /isProductFinishSlug\(rawFinishValue\)/);
    // Legacy orders have no finish, so the schema defaults them to Glossy
    // instead of making old documents fail validation when saved.
    assert.match(orderModel, /finishSlug: \{ type: String, default: "glossy" \}/);
    assert.match(orderModel, /finishName: \{ type: String, default: "Glossy" \}/);
    assert.match(paypalCheckout, /finishSlug: l\.finishSlug/);
    assert.match(stripeCheckout, /finishSlug: line\.finishSlug/);
    assert.match(paypalRoute, /\$\{item\.finishSlug\}/);
  });

  it("uses per-finish Printify variants with a default fallback", () => {
    const productModel = read("src/lib/db/models/product.ts");
    const fulfillment = read("src/lib/orders/fulfillment.ts");
    const productForm = read("src/components/admin/product-form.tsx");
    const browser = read("src/components/admin/printify-catalog-browser.tsx");

    assert.match(productModel, /finishVariantIds/);
    assert.match(fulfillment, /finishVariantIds/);
    assert.match(fulfillment, /printify\?\.variantId/);
    assert.match(productForm, /Printify Glossy variant ID/);
    assert.match(productForm, /Printify Matte variant ID/);
    assert.match(browser, /Printify Glossy variant ID/);
  });

  it("shows the chosen finish in cart, checkout and order history", () => {
    const cartRow = read("src/components/cart/cart-line-row.tsx");
    const summary = read("src/components/checkout/checkout-placeholder.tsx");
    const adminOrders = read("src/app/admin/orders/page.tsx");
    const accountOrders = read("src/app/(storefront)/account/orders/page.tsx");

    for (const source of [cartRow, summary]) {
      assert.match(source, /finishName/);
    }
    assert.match(adminOrders, /item\.finishName/);
    assert.match(accountOrders, /item\.finishName/);
  });

  it("keeps the product preview deterministic across both finishes", () => {
    const artwork = read("src/components/storefront/case-artwork.tsx");
    const media = read("src/components/storefront/product-media.tsx");

    assert.match(artwork, /finish\?: ProductFinishSlug/);
    assert.match(artwork, /finish === "matte"/);
    assert.match(media, /finish\?: ProductFinishSlug/);
  });
});
