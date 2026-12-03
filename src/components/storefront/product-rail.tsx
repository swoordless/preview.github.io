import { cn } from "@/lib/utils";
import type { Product } from "@/lib/catalog/types";

import { ProductCard } from "./product-card";

interface ProductRailProps {
  products: Product[];
  className?: string;
  label: string;
}

/**
 * Horizontally scrollable on phones (native snap), grid from tablet up.
 * Avoids the cramped two-column grid that most storefront templates use on
 * small screens.
 */
export function ProductRail({ products, className, label }: ProductRailProps) {
  if (products.length === 0) return null;

  return (
    <div
      className={cn(
        /* Snap positions are measured from the scrollport edge and ignore the
           container's own padding, so without scroll-padding the mandatory snap
           pulls the rail flush against the viewport on load. The inset must
           match the px-5 gutter exactly. */
        "no-scrollbar scroll-snap-x -mx-5 flex gap-4 overflow-x-auto px-5 pb-1 [scroll-padding-inline:1.25rem] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 lg:grid-cols-4",
        className,
      )}
      role="list"
      aria-label={label}
    >
      {products.map((product) => (
        <div
          key={product.id}
          role="listitem"
          className="w-[74vw] max-w-[19rem] shrink-0 snap-start sm:w-auto sm:max-w-none"
        >
          <ProductCard product={product} />
        </div>
      ))}
    </div>
  );
}
