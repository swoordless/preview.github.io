import type { Metadata } from "next";

import {
  CustomDesignPage,
  type CustomDesignProductOption,
} from "@/components/storefront/custom-design-page";
import { getPhoneModel } from "@/lib/catalog/catalog-config";
import { isProductFinishSlug } from "@/lib/catalog/finishes";
import { getProducts } from "@/lib/catalog/repository";
import type { ProductFinishSlug } from "@/lib/catalog/types";
import { getCustomDesignStyle } from "@/lib/custom-design/styles";

export const metadata: Metadata = {
  title: "Create your own design",
  description:
    "Upload your artwork to personalize a Foldren phone case, privately and securely.",
  alternates: { canonical: "/custom-design" },
};

type SearchParamValue = string | string[] | undefined;

function firstValue(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function CustomDesignRoute({
  searchParams,
}: {
  searchParams: Promise<Record<string, SearchParamValue>>;
}) {
  const params = await searchParams;
  const selectedStyle = getCustomDesignStyle(firstValue(params.style));
  const requestedProduct = firstValue(params.product) ?? selectedStyle?.sourceSlug;
  const requestedPhoneModel = firstValue(params.phoneModel);
  const requestedFinish = firstValue(params.finish);
  const requestedColor = firstValue(params.color);

  const { items } = await getProducts({ perPage: 48 });
  const product =
    items.find((entry) => entry.slug === requestedProduct) ?? items[0] ?? null;
  const initialProductSlug = product?.slug ?? "";

  const options: CustomDesignProductOption[] = items.map((entry) => ({
    id: entry.id,
    slug: entry.slug,
    name: entry.name,
    price: entry.price,
    pattern: entry.pattern,
    category: entry.category,
    colors: entry.colors.map((color) => ({
      slug: color.slug,
      name: color.name,
      hex: color.hex,
      accentHex: color.accentHex,
      pattern: color.pattern,
    })),
  }));

  const initialPhoneModelId =
    requestedPhoneModel && getPhoneModel(requestedPhoneModel)
      ? requestedPhoneModel
      : "";
  const initialColorSlug =
    product && requestedColor && product.colors.some((color) => color.slug === requestedColor)
      ? requestedColor
      : product?.colors[0]?.slug ?? "";
  const initialFinishSlug: ProductFinishSlug = isProductFinishSlug(requestedFinish)
    ? requestedFinish
    : "glossy";

  return (
    <CustomDesignPage
      key={`${initialProductSlug}:${initialPhoneModelId}:${initialFinishSlug}:${initialColorSlug}:${selectedStyle?.id ?? ""}`}
      products={options}
      initialProductSlug={initialProductSlug}
      initialPhoneModelId={initialPhoneModelId}
      initialFinishSlug={initialFinishSlug}
      initialColorSlug={initialColorSlug}
      initialStyleId={selectedStyle?.id}
    />
  );
}
