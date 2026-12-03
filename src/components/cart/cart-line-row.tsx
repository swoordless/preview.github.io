"use client";

import { Minus, Plus, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { MAX_LINE_QUANTITY, type CartLine } from "@/lib/cart/types";
import { formatPrice } from "@/lib/format";
import { CaseArtwork } from "@/components/storefront/case-artwork";
import { CustomDesignThumbnail } from "@/components/storefront/custom-design-thumbnail";

interface CartLineRowProps {
  line: CartLine;
  onQuantityChange: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  compact?: boolean;
}

export function CartLineRow({
  line,
  onQuantityChange,
  onRemove,
  compact = false,
}: CartLineRowProps) {
  const lineTotal = line.unitPrice * line.quantity;

  return (
    <li className="flex gap-4 py-5">
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-xl bg-secondary",
          compact ? "size-20" : "h-24 w-20",
        )}
      >
        <div className="absolute inset-0 flex items-center justify-center p-2.5">
          {line.design ? (
            <CustomDesignThumbnail
              design={line.design}
              className="max-h-full max-w-full"
            />
          ) : (
            <CaseArtwork
              pattern={line.pattern}
              base={line.base}
              accent={line.accent}
              transparent={line.transparent}
              finish={line.finishSlug}
              className="h-full w-auto"
            />
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[0.875rem] font-medium text-ink">
              {line.name}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {line.colorName} · {line.finishName} · {line.phoneModelName}
            </p>
            {line.design ? (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                Custom design · {line.design.filename}
              </p>
            ) : null}
          </div>
          <p className="shrink-0 text-[0.875rem] font-medium tabular-nums text-ink">
            {formatPrice(lineTotal)}
          </p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <div
            className="inline-flex items-center rounded-full border border-line"
            role="group"
            aria-label={`Quantity for ${line.name}`}
          >
            <button
              type="button"
              onClick={() => onQuantityChange(line.id, line.quantity - 1)}
              disabled={line.quantity <= 1}
              className="focus-ring flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-35"
              aria-label={`Decrease quantity of ${line.name}`}
            >
              <Minus className="size-3" />
            </button>
            <span
              className="min-w-6 text-center text-xs font-medium tabular-nums"
              aria-live="polite"
            >
              {line.quantity}
            </span>
            <button
              type="button"
              onClick={() => onQuantityChange(line.id, line.quantity + 1)}
              disabled={line.quantity >= MAX_LINE_QUANTITY}
              className="focus-ring flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-35"
              aria-label={`Increase quantity of ${line.name}`}
            >
              <Plus className="size-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onRemove(line.id)}
            className="focus-ring flex min-h-11 items-center justify-center rounded-full px-0 text-muted-foreground transition-colors hover:text-destructive"
            aria-label={`Remove ${line.name} from cart`}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </li>
  );
}
