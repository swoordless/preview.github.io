import type { MetadataRoute } from "next";

import { getAllProductSlugs, getProducts } from "@/lib/catalog/repository";
import { siteConfig } from "@/lib/config/site";

const CONTENT_UPDATED = new Date("2026-11-10");

const staticRoutes: Array<{
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
}> = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/shop", priority: 0.9, changeFrequency: "weekly" },
  { path: "/custom-design", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/shipping", priority: 0.5, changeFrequency: "monthly" },
  { path: "/returns", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/cookies", priority: 0.3, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, { items }] = await Promise.all([
    getAllProductSlugs(),
    getProducts({ perPage: 48 }),
  ]);

  const updatedBySlug = new Map(
    items.map((product) => [product.slug, new Date(product.updatedAt)]),
  );

  const productRoutes: MetadataRoute.Sitemap = slugs.map((slug) => ({
    url: `${siteConfig.url}/products/${slug}`,
    lastModified: updatedBySlug.get(slug) ?? CONTENT_UPDATED,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [
    ...staticRoutes.map((route) => ({
      url: `${siteConfig.url}${route.path}`,
      lastModified: CONTENT_UPDATED,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...productRoutes,
  ];
}
