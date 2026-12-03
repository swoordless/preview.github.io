/**
 * Keyless answers for Foldren Assist.
 *
 * When no Coarena key is configured, these rules answer the questions the
 * storefront can answer truthfully from its own catalog and policies. Anything
 * else is routed to the studio rather than guessed.
 */

import { PHONE_MODELS } from "@/lib/catalog/catalog-config";
import type { Product } from "@/lib/catalog/types";
import {
  formatDeliveryWindow,
  SHIPPING_REGIONS,
} from "@/lib/commerce/shipping";
import { siteConfig } from "@/lib/config/site";
import { formatPrice } from "@/lib/format";

function listProducts(products: Product[]): string {
  return products
    .slice(0, 3)
    .map(
      (product) =>
        `- ${product.name} — ${formatPrice(product.price)} — /products/${product.slug}`,
    )
    .join("\n");
}

export function answerLocally(question: string, products: Product[]): string {
  const q = question.toLowerCase();

  if (/cancel|change (my )?order|track (my |an )?order|my order|where.*order/.test(q)) {
    return `I can't look up, change or cancel an order. Email ${siteConfig.supportEmail} with your order number and the studio will help. Changes are only possible before production starts.`;
  }

  if (/return|refund|exchange/.test(q)) {
    return `Unused cases can be returned within 30 days of delivery for a full refund of the item price. Return shipping is paid by the customer unless the case arrived damaged, defective or incorrect. For a damaged or wrong item, email ${siteConfig.supportEmail} within 7 days of delivery with your order number and photos.`;
  }

  if (/care|clean|wash|wipe|scratch/.test(q)) {
    return "Wipe your case with a soft, slightly damp cloth. Avoid abrasive cleaners, alcohol-based solvents and prolonged direct sunlight.";
  }

  const model = PHONE_MODELS.find((item) => q.includes(item.name.toLowerCase()));
  if (model) {
    const matches = products.filter((product) =>
      product.phoneModels.includes(model.id),
    );
    return matches.length
      ? `These cases fit ${model.name}:\n${listProducts(matches)}`
      : `We don't currently have a case listed for ${model.name}. Browse /shop for the devices we cover, or email ${siteConfig.supportEmail}.`;
  }

  if (/ship|deliver|how long|arrive|postage|tracking/.test(q)) {
    const us = SHIPPING_REGIONS.find((region) => region.id === "us")!;
    const [economy, standard] = us.methods;
    return [
      "Every case is printed to order within 48 hours, then shipped with tracking.",
      `In the US: Economy ${formatPrice(economy.firstItemCents)} for the first case (${formatDeliveryWindow(economy)} after production), Standard ${formatPrice(standard.firstItemCents)} (${formatDeliveryWindow(standard)}).`,
      "Canada, Europe and the rest of the world are priced by destination at checkout. Import duties and taxes are the recipient's responsibility.",
    ].join(" ");
  }

  if (/cheap|budget|under|less than|price|cost|how much|affordable/.test(q)) {
    const capMatch = q.match(/(?:under|less than|below)\s*\$?(\d+)/);
    const cap = capMatch ? Number(capMatch[1]) * 100 : null;
    const matches = [...products]
      .filter(
        (product) =>
          (cap === null || product.price <= cap) &&
          (!/minimal/.test(q) || product.category === "minimal"),
      )
      .sort((a, b) => a.price - b.price);

    return matches.length
      ? `Here are cases from our current catalog:\n${listProducts(matches)}`
      : `No case in the catalog fits that budget right now. Browse /shop for current prices.`;
  }

  if (/minimal|recommend|suggest|something|looking for|design|pattern|which case/.test(q)) {
    const featured = products.filter((product) => product.collections.featured);
    const matches = /minimal/.test(q)
      ? products.filter((product) => product.category === "minimal")
      : featured.length
        ? featured
        : products;

    return matches.length
      ? `A few cases from the current catalog:\n${listProducts(matches)}`
      : "I don't have a match in the current catalog. Browse /shop to see what is available.";
  }

  return `I can help with device fit, prices, shipping, returns and case care. Ask something like "Which case fits an iPhone 16 Pro?", or email ${siteConfig.supportEmail} for anything else.`;
}
