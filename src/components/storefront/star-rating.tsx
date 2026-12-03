import { Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatRating } from "@/lib/format";

interface StarRatingProps {
  rating: number;
  reviewCount?: number;
  className?: string;
  size?: "sm" | "md";
  showCount?: boolean;
}

export function StarRating({
  rating,
  reviewCount,
  className,
  size = "sm",
  showCount = true,
}: StarRatingProps) {
  // No reviews means no rating. Rendering stars from an empty or invented
  // average would be a fabricated endorsement, so the block simply disappears.
  if (!Number.isFinite(rating) || rating <= 0 || (reviewCount ?? 0) <= 0) {
    return null;
  }

  const iconSize = size === "sm" ? "size-3" : "size-3.5";
  const rounded = Math.round(rating * 2) / 2;

  return (
    <span
      className={cn("inline-flex items-center gap-1.5", className)}
      aria-label={`Rated ${formatRating(rating)} out of 5${
        reviewCount ? ` from ${reviewCount} reviews` : ""
      }`}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, index) => {
          const filled = index + 1 <= rounded;
          const half = !filled && index + 0.5 === rounded;

          return (
            <span key={index} className="relative inline-flex">
              <Star
                className={cn(iconSize, "text-[#c9c4b8]")}
                strokeWidth={1.5}
                fill="none"
              />
              {filled || half ? (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: half ? "50%" : "100%" }}
                >
                  <Star
                    className={cn(iconSize, "text-[#1e1e1c]")}
                    strokeWidth={1.5}
                    fill="currentColor"
                  />
                </span>
              ) : null}
            </span>
          );
        })}
      </span>
      {showCount ? (
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatRating(rating)}
          {typeof reviewCount === "number" ? ` (${reviewCount})` : null}
        </span>
      ) : null}
    </span>
  );
}
