import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

import { Price } from "./price";
import { ProductMedia } from "./product-media";
import { StarRating } from "./star-rating";

interface ProductCardProps {
  product: Product;
  className?: string;
  /** Slightly larger type for the lead card in an editorial grid. */
  large?: boolean;
}

export function ProductCard({ product, className, large }: ProductCardProps) {
  const badge = product.collections.newArrival
    ? "New"
    : product.collections.bestSeller
      ? "Best seller"
      : null;

  return (
    <article className={cn("group relative", className)}>
      <Link
        href={`/products/${product.slug}`}
        className="focus-ring block rounded-sm"
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-secondary">
          <div className="absolute inset-0 transition-transform duration-[900ms] ease-[var(--ease-out-quint)] group-hover:scale-[1.04]">
            <ProductMedia
              product={product}
              className="h-full w-full rounded-none"
            />
          </div>

          {badge ? (
            <span className="absolute top-3 left-3 bg-white/90 px-2.5 py-1 text-[0.6875rem] font-medium tracking-[0.14em] text-ink uppercase backdrop-blur-sm">
              {badge}
            </span>
          ) : null}

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between bg-white/95 px-4 py-3 text-[0.6875rem] font-medium tracking-[0.16em] text-ink uppercase backdrop-blur-sm transition-transform duration-500 ease-[var(--ease-out-quint)] group-hover:translate-y-0"
          >
            View case
            <ArrowUpRight className="size-3.5" strokeWidth={1.6} />
          </span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              className={cn(
                "truncate font-medium tracking-[-0.02em] text-ink",
                large ? "text-lg sm:text-xl" : "text-[0.9375rem]",
              )}
            >
              {product.name}
            </h3>
            <p className="mt-0.5 truncate text-[0.8125rem] text-muted-foreground">
              {product.tagline}
            </p>
          </div>
          <Price
            amount={product.price}
            compareAt={product.compareAtPrice}
            className="shrink-0 pt-0.5"
          />
        </div>

        <div className="mt-2.5 flex items-center justify-end gap-3">
          <StarRating
            rating={product.rating}
            reviewCount={product.reviewCount}
            showCount={false}
          />
        </div>
      </Link>
    </article>
  );
}
