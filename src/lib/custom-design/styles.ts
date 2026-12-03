import type { CasePattern, ProductCategorySlug } from "@/lib/catalog/types";

/**
 * The four entry points shown in the homepage's Customize your own section.
 * `sourceSlug` points at a real catalogue product so the card inherits the
 * storefront's existing case artwork and current pricing.
 */
export interface CustomDesignStyle {
  id: "your-photo" | "your-artwork" | "your-pattern" | "your-design";
  title: string;
  description: string;
  sourceSlug: string;
  category: ProductCategorySlug;
  pattern: CasePattern;
  fallbackBase: string;
  fallbackAccent: string;
}

export const CUSTOM_DESIGN_STYLES: readonly CustomDesignStyle[] = [
  {
    id: "your-photo",
    title: "Your Photo",
    description: "Turn your favorite photo into a phone case.",
    sourceSlug: "veined-stone",
    category: "texture",
    pattern: "marble",
    fallbackBase: "#F4F2EE",
    fallbackAccent: "#B7B3AC",
  },
  {
    id: "your-artwork",
    title: "Your Artwork",
    description: "Upload your own artwork and make it personal.",
    sourceSlug: "arc-study-no-2",
    category: "art",
    pattern: "arcs",
    fallbackBase: "#EFE7DA",
    fallbackAccent: "#C1553B",
  },
  {
    id: "your-pattern",
    title: "Your Pattern",
    description: "Create a case with your own unique pattern.",
    sourceSlug: "chequer",
    category: "art",
    pattern: "checker",
    fallbackBase: "#F2F2F0",
    fallbackAccent: "#6E7355",
  },
  {
    id: "your-design",
    title: "Your Design",
    description: "Build your own design from scratch.",
    sourceSlug: "grid-paper",
    category: "minimal",
    pattern: "grid",
    fallbackBase: "#FBFAF7",
    fallbackAccent: "#C9C6BE",
  },
] as const;

export type CustomDesignStyleId = CustomDesignStyle["id"];

export function isCustomDesignStyleId(value: unknown): value is CustomDesignStyleId {
  return (
    typeof value === "string" &&
    CUSTOM_DESIGN_STYLES.some((style) => style.id === value)
  );
}

export function getCustomDesignStyle(value: unknown): CustomDesignStyle | undefined {
  if (!isCustomDesignStyleId(value)) return undefined;
  return CUSTOM_DESIGN_STYLES.find((style) => style.id === value);
}
