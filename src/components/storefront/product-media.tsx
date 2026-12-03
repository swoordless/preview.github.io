import type {
  Product,
  ProductColor,
  ProductFinishSlug,
} from "@/lib/catalog/types";
import { productBackdrop } from "@/lib/color";
import { cn } from "@/lib/utils";

import { CaseArtwork } from "./case-artwork";

interface ProductMediaProps {
  product: Product;
  color?: ProductColor;
  finish?: ProductFinishSlug;
  className?: string;
  /** Slightly larger case for hero/editorial use. */
  scale?: "card" | "hero";
  showBackdrop?: boolean;
}

/**
 * Product "photography" surface: a tinted studio backdrop with the generated
 * case artwork floating inside. Replaced by real Cloudinary imagery later.
 */
export function ProductMedia({
  product,
  color,
  finish = "glossy",
  className,
  scale = "card",
  showBackdrop = true,
}: ProductMediaProps) {
  const activeColor = color ?? product.colors[0];
  const pattern = activeColor.pattern ?? product.pattern;
  const transparent = product.category === "clear";
  const imageUrl = activeColor.imageUrl ?? product.imageUrl ?? null;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden",
        showBackdrop && "rounded-[1.5rem]",
        className,
      )}
      style={
        showBackdrop && !imageUrl
          ? { backgroundImage: productBackdrop(activeColor.hex, activeColor.accentHex) }
          : undefined
      }
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={`${product.name} — ${activeColor.name}`}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center",
            scale === "card" ? "px-[16%] py-[9%]" : "px-[10%] py-[6%]",
          )}
        >
          <div className="h-full max-h-[92%] w-auto drop-shadow-[0_24px_38px_rgba(30,30,28,0.18)]">
            <CaseArtwork
              pattern={pattern}
              base={activeColor.hex}
              accent={activeColor.accentHex}
              transparent={transparent}
              finish={finish}
              className="h-full w-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
}
