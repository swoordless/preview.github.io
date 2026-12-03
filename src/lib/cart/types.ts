import {
  getProductFinishName,
  isProductFinishSlug,
} from "../catalog/finishes";
import type { CasePattern, ProductFinishSlug } from "../catalog/types";
import { isCustomDesignRef } from "../custom-design/types";
import type { CustomDesignRef } from "../custom-design/types";

/**
 * A cart line is fully self-describing: it stores the presentation data needed
 * to render the thumbnail and the price the customer saw.
 *
 * Prices are still re-validated on the server at checkout — the client copy is
 * for display only and must never be trusted for charging.
 */

export interface CartLine {
  /**
   * `${productId}:${colorSlug}:${phoneModelId}:${finishSlug}` for catalogue
   * lines; custom lines append `:custom:<designPathname>`.
   */
  id: string;
  productId: string;
  slug: string;
  name: string;
  pattern: CasePattern;
  base: string;
  accent: string;
  transparent: boolean;
  colorSlug: string;
  colorName: string;
  finishSlug: ProductFinishSlug;
  finishName: string;
  phoneModelId: string;
  phoneModelName: string;
  /** Unit price in cents, as displayed when the line was added. */
  unitPrice: number;
  quantity: number;
  /** Present only for a customer's uploaded artwork. */
  design?: CustomDesignRef;
}

export type NewCartLine = Omit<CartLine, "id" | "quantity">;

export const MAX_LINE_QUANTITY = 10;

export function createLineId(
  productId: string,
  colorSlug: string,
  phoneModelId: string,
  finishSlug: ProductFinishSlug = "glossy",
  designKey?: string,
): string {
  const base = `${productId}:${colorSlug}:${phoneModelId}:${finishSlug}`;
  return designKey ? `${base}:custom:${designKey}` : base;
}

export function toCartLine(input: NewCartLine, quantity = 1): CartLine {
  return {
    ...input,
    id: createLineId(
      input.productId,
      input.colorSlug,
      input.phoneModelId,
      input.finishSlug,
      input.design?.pathname,
    ),
    quantity: clampQuantity(quantity),
  };
}

export function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(quantity)));
}

/** Defensive validation for data restored from localStorage. */
export function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Record<string, unknown>;

  return (
    typeof line.id === "string" &&
    typeof line.productId === "string" &&
    typeof line.slug === "string" &&
    typeof line.name === "string" &&
    typeof line.colorSlug === "string" &&
    typeof line.colorName === "string" &&
    isProductFinishSlug(line.finishSlug) &&
    typeof line.finishName === "string" &&
    typeof line.phoneModelId === "string" &&
    typeof line.phoneModelName === "string" &&
    typeof line.unitPrice === "number" &&
    line.unitPrice >= 0 &&
    typeof line.quantity === "number" &&
    line.quantity >= 1 &&
    line.quantity <= MAX_LINE_QUANTITY &&
    typeof line.base === "string" &&
    typeof line.accent === "string" &&
    typeof line.pattern === "string" &&
    typeof line.transparent === "boolean" &&
    (line.design === undefined || isCustomDesignRef(line.design))
  );
}

/**
 * Older carts predate finishes. Treat those lines as Glossy, derive the finish
 * name from the shared catalogue and rebuild the id so it cannot be forged by
 * stale or edited localStorage.
 */
export function normalizeCartLine(value: unknown): CartLine | null {
  if (!value || typeof value !== "object") return null;
  const line = value as Record<string, unknown>;
  const finishSlug = isProductFinishSlug(line.finishSlug)
    ? line.finishSlug
    : "glossy";

  const hasDesign = line.design !== undefined && line.design !== null;
  const design = hasDesign
    ? isCustomDesignRef(line.design)
      ? line.design
      : null
    : undefined;
  if (design === null) return null;

  const candidate = {
    ...line,
    id: createLineId(
      typeof line.productId === "string" ? line.productId : "",
      typeof line.colorSlug === "string" ? line.colorSlug : "",
      typeof line.phoneModelId === "string" ? line.phoneModelId : "",
      finishSlug,
      design?.pathname,
    ),
    finishSlug,
    finishName: getProductFinishName(finishSlug),
    quantity: clampQuantity(Number(line.quantity)),
  };

  if (!isCartLine(candidate)) return null;

  return toCartLine(
    {
      productId: candidate.productId,
      slug: candidate.slug,
      name: candidate.name,
      pattern: candidate.pattern as CasePattern,
      base: candidate.base,
      accent: candidate.accent,
      transparent: candidate.transparent,
      colorSlug: candidate.colorSlug,
      colorName: candidate.colorName,
      finishSlug: candidate.finishSlug,
      finishName: candidate.finishName,
      phoneModelId: candidate.phoneModelId,
      phoneModelName: candidate.phoneModelName,
      unitPrice: candidate.unitPrice,
      ...(design ? { design } : {}),
    },
    candidate.quantity,
  );
}

/** Normalizes stored lines and merges ones that resolve to the same id. */
export function normalizeCartLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];

  const lines: CartLine[] = [];
  const indexById = new Map<string, number>();

  for (const entry of value) {
    const line = normalizeCartLine(entry);
    if (!line) continue;

    const index = indexById.get(line.id);
    if (index === undefined) {
      indexById.set(line.id, lines.length);
      lines.push(line);
      continue;
    }

    lines[index] = {
      ...lines[index],
      quantity: clampQuantity(lines[index].quantity + line.quantity),
    };
  }

  return lines;
}
