import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";

import { GridReveal } from "@/components/motion/grid-reveal";
import { ProductCard } from "@/components/storefront/product-card";
import { ShopFilters } from "@/components/storefront/shop/shop-filters";
import { getCategory, getPhoneModel, PRODUCT_CATEGORIES } from "@/lib/catalog/catalog-config";
import { getPriceBounds, getProducts } from "@/lib/catalog/repository";
import {
  buildShopHref,
  hasActiveFilters,
  parseShopSearchParams,
  SHOP_COLLECTIONS,
  type ShopSearchParams,
} from "@/lib/catalog/shop-url";
import { formatPriceShort, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shop all cases",
  description:
    "Every Foldren case, printed to order. Filter by design category or phone model and find your surface.",
  alternates: { canonical: "/shop" },
};

const PER_PAGE = 12;

function FilterPill({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full bg-secondary px-3 text-xs text-ink transition-colors hover:bg-accent"
    >
      {label}
      <span aria-hidden="true" className="text-stone">
        ×
      </span>
      <span className="sr-only">Remove filter</span>
    </Link>
  );
}

function Pagination({
  params,
  page,
  totalPages,
}: {
  params: ShopSearchParams;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);
  const visible = pages.filter(
    (candidate) =>
      totalPages <= 7 ||
      candidate === 1 ||
      candidate === totalPages ||
      Math.abs(candidate - page) <= 1,
  );

  return (
    <nav
      aria-label="Pagination"
      className="mt-14 flex items-center justify-between border-t border-line pt-6"
    >
      {page > 1 ? (
        <Link
          href={buildShopHref(params, { page: page - 1 })}
          rel="prev"
          className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-secondary"
        >
          <ChevronLeft className="size-4" />
          Previous
        </Link>
      ) : (
        <span className="inline-flex items-center gap-1.5 px-3 py-2 text-[0.8125rem] text-muted-foreground">
          <ChevronLeft className="size-4" />
          Previous
        </span>
      )}

      <div className="hidden items-center gap-1 sm:flex">
        {visible.map((candidate, index) => {
          const previous = visible[index - 1];
          const gap = previous !== undefined && candidate - previous > 1;

          return (
            <span key={candidate} className="flex items-center gap-1">
              {gap ? (
                <span aria-hidden="true" className="px-1 text-xs text-muted-foreground">
                  …
                </span>
              ) : null}
              <Link
                href={buildShopHref(params, { page: candidate })}
                aria-current={candidate === page ? "page" : undefined}
                className={cn(
                  "focus-ring flex size-11 items-center justify-center rounded-full text-[0.8125rem] tabular-nums transition-colors",
                  candidate === page
                    ? "bg-ink font-medium text-white"
                    : "text-ink hover:bg-secondary",
                )}
              >
                {candidate}
              </Link>
            </span>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground tabular-nums sm:hidden">
        Page {page} of {totalPages}
      </p>

      {page < totalPages ? (
        <Link
          href={buildShopHref(params, { page: page + 1 })}
          rel="next"
          className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-secondary"
        >
          Next
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className="inline-flex items-center gap-1.5 px-3 py-2 text-[0.8125rem] text-muted-foreground">
          Next
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseShopSearchParams(await searchParams);

  const [result, priceBounds] = await Promise.all([
    getProducts({
      q: params.q,
      category: params.category,
      collection: params.collection,
      phoneModel: params.phone,
      sort: params.sort,
      page: params.page,
      perPage: PER_PAGE,
    }),
    getPriceBounds(),
  ]);

  const category =
    params.category && params.category !== "all"
      ? getCategory(params.category)
      : undefined;
  const collection = SHOP_COLLECTIONS.find((item) => item.value === params.collection);
  const phone = params.phone ? getPhoneModel(params.phone) : undefined;

  const title = params.q
    ? `Results for “${params.q}”`
    : collection?.label ?? category?.name ?? "All cases";

  const description = params.q
    ? "Searching design names, colourways and categories across the collection."
    : category?.description ??
      (collection?.value === "new"
        ? "The latest additions, printed in small batches as they are ordered."
        : collection?.value === "best-sellers"
          ? "A selection of the designs ordered most often. Ranking comes from order data, not from reviews."
          : "Precision-printed shells for every supported device. Choose a category, a device, or browse everything.");

  return (
    <>
      <section className="border-b border-line bg-paper">
        <div className="container-page py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="focus-ring inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-ink">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-ink">
                Shop
              </li>
            </ol>
          </nav>

          <div className="hero-stagger mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-eyebrow text-muted-foreground">
                {collection ? "Collection" : category ? "Category" : "The collection"}
              </p>
              <h1 className="mt-3 text-balance text-[clamp(2.25rem,6vw,3.75rem)] leading-[0.98] font-medium tracking-[-0.045em] text-ink">
                {title}
              </h1>
              <p className="mt-4 max-w-xl text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>

            <p className="shrink-0 text-sm text-muted-foreground">
              <span className="font-medium text-ink tabular-nums">{result.total}</span>{" "}
              {pluralize(result.total, "case")} · from{" "}
              <span className="tabular-nums">{formatPriceShort(priceBounds.min)}</span>
            </p>
          </div>
        </div>
      </section>

      <div className="border-b border-line">
        <div className="container-page flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
          <nav
            aria-label="Categories"
            className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0"
          >
            <Link
              href={buildShopHref(params, { category: "all", page: 1 })}
              aria-current={params.category === "all" ? "page" : undefined}
              className={cn(
                "focus-ring shrink-0 rounded-full border px-4 py-3 text-[0.8125rem] font-medium transition-colors",
                params.category === "all"
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-white text-ink hover:bg-secondary",
              )}
            >
              All
            </Link>
            {PRODUCT_CATEGORIES.map((item) => (
              <Link
                key={item.slug}
                href={buildShopHref(params, { category: item.slug, page: 1 })}
                aria-current={params.category === item.slug ? "page" : undefined}
                className={cn(
                  "focus-ring shrink-0 rounded-full border px-4 py-3 text-[0.8125rem] font-medium transition-colors",
                  params.category === item.slug
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-white text-ink hover:bg-secondary",
                )}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <ShopFilters params={params} />
        </div>
      </div>

      {hasActiveFilters(params) ? (
        <div className="container-page flex flex-wrap items-center gap-2 pt-5">
          {params.q ? (
            <FilterPill
              label={`“${params.q}”`}
              href={buildShopHref(params, { q: undefined, page: 1 })}
            />
          ) : null}
          {phone ? (
            <FilterPill
              label={phone.name}
              href={buildShopHref(params, { phone: undefined, page: 1 })}
            />
          ) : null}
          <Link
            href="/shop"
            className="focus-ring ml-1 rounded-sm text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-ink"
          >
            Clear all
          </Link>
        </div>
      ) : null}

      <section className="container-page pt-8 pb-16 sm:pt-10 sm:pb-20">
        {result.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-line bg-paper px-6 py-20 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-white">
              <SearchX className="size-5 text-stone" strokeWidth={1.5} />
            </span>
            <h2 className="mt-5 text-lg font-medium tracking-[-0.01em] text-ink">
              No cases match those filters.
            </h2>
            <p className="mt-2 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
              Try a different device, another category, or clear the filters to
              see the full collection.
            </p>
            <Link
              href="/shop"
              className="focus-ring mt-6 inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Clear filters
            </Link>
          </div>
        ) : (
          <>
            <h2 className="sr-only">Products</h2>
            <GridReveal className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
              {result.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </GridReveal>

            <Pagination
              params={params}
              page={result.page}
              totalPages={result.totalPages}
            />
          </>
        )}
      </section>
    </>
  );
}
