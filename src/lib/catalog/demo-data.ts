import type { Product, ProductColor, CasePattern, ProductCategorySlug } from "./types";
import { PHONE_MODEL_IDS } from "./catalog-config";

/**
 * DEMO CATALOG — DEVELOPMENT ONLY.
 *
 * This file is the single source of realistic demonstration products used while
 * the MongoDB catalog is not yet wired up (Phase 1). It is imported exclusively
 * through `repository.ts`, which is the seam that Phase 2 replaces with
 * database-backed queries.
 *
 * Nothing here is a real commercial product: names, prices and copy are
 * illustrative. Fulfillment provider mappings are intentionally omitted because
 * real product IDs must come from the live Printify catalog, never invented.
 *
 * Ratings and review counts are zero on purpose. Invented star ratings are
 * fabricated endorsements; the UI hides the rating block until a product has at
 * least one real, verifiable review. Do not fill these with demo numbers.
 */

interface DemoProductInput {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  details: string;
  category: ProductCategorySlug;
  pattern: CasePattern;
  price: number;
  compareAtPrice?: number;
  colors: ProductColor[];
  collections?: Product["collections"];
  rating: number;
  reviewCount: number;
  createdAt: string;
  phoneModels?: string[];
}

function createProduct(input: DemoProductInput): Product {
  return {
    id: `demo_${input.slug}`,
    slug: input.slug,
    name: input.name,
    tagline: input.tagline,
    description: input.description,
    details: input.details,
    category: input.category,
    pattern: input.pattern,
    price: input.price,
    compareAtPrice: input.compareAtPrice,
    colors: input.colors,
    phoneModels: input.phoneModels ?? PHONE_MODEL_IDS,
    collections: input.collections ?? {},
    rating: input.rating,
    reviewCount: input.reviewCount,
    status: "active",
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  };
}

const color = (
  slug: string,
  name: string,
  hex: string,
  accentHex: string,
  pattern?: CasePattern,
): ProductColor => ({ slug, name, hex, accentHex, pattern });

export const DEMO_PRODUCTS: Product[] = [
  createProduct({
    slug: "terrazzo-sand",
    name: "Terrazzo Sand",
    tagline: "A quiet mosaic, poured by hand.",
    description:
      "Warm aggregate flecks scattered across a matte shell. Each fragment sits at a slightly different depth, so the surface catches light as you turn it.",
    details:
      "Printed edge-to-edge on a rigid polycarbonate shell with a soft-touch matte finish. Raised camera bezel around the lens opening. Cutouts for buttons, ports and wireless charging.",
    category: "texture",
    pattern: "terrazzo",
    price: 3400,
    colors: [
      color("sand", "Sand", "#F1EADF", "#B4694A"),
      color("clay", "Clay", "#E4C9B6", "#8A4A33"),
      color("ink", "Ink", "#232322", "#E8DFD0"),
    ],
    collections: { bestSeller: true, featured: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-08-02T10:00:00.000Z",
  }),
  createProduct({
    slug: "veined-stone",
    name: "Veined Stone",
    tagline: "Marble, without the weight.",
    description:
      "A single continuous vein runs from bezel to base. Printed at high resolution so the stone reads as depth rather than pattern.",
    details:
      "High-resolution edge-to-edge print sealed under a satin finish. Polycarbonate shell with flexible edges for easier fitting.",
    category: "texture",
    pattern: "marble",
    price: 3800,
    colors: [
      color("carrara", "Carrara", "#F4F2EE", "#B7B3AC"),
      color("noir", "Noir", "#1F1F1E", "#8C8880"),
      color("sage", "Sage", "#DDE3D6", "#7C8B76"),
    ],
    collections: { bestSeller: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-06-14T10:00:00.000Z",
  }),
  createProduct({
    slug: "dusk-gradient",
    name: "Dusk Gradient",
    tagline: "The last twenty minutes of light.",
    description:
      "A slow blend from warm horizon to deep violet. No hard edges, no graphics — just a field of colour that shifts with the room.",
    details:
      "Smooth gradient printed with a fine dot screen that resists banding. Matte shell with a subtle satin edge highlight.",
    category: "minimal",
    pattern: "gradient",
    price: 3200,
    colors: [
      color("dusk", "Dusk", "#2B2A4A", "#E8A07A"),
      color("dawn", "Dawn", "#F2D6C4", "#7C6BA8"),
      color("mist", "Mist", "#DCE3E8", "#8FA6B8"),
    ],
    collections: { newArrival: true, featured: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-10-21T10:00:00.000Z",
  }),
  createProduct({
    slug: "monstera-study",
    name: "Monstera Study",
    tagline: "One leaf, drawn slowly.",
    description:
      "A botanical study reduced to its silhouette. The negative space does most of the work.",
    details:
      "Edge-to-edge botanical print on a matte shell. Slightly recessed sides for grip and a raised camera bezel.",
    category: "nature",
    pattern: "botanical",
    price: 3600,
    colors: [
      color("bone", "Bone", "#F3EFE6", "#3F5B45"),
      color("forest", "Forest", "#2F3E33", "#D9E2CE"),
    ],
    collections: { bestSeller: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-07-03T10:00:00.000Z",
  }),
  createProduct({
    slug: "tidal-lines",
    name: "Tidal Lines",
    tagline: "Repetition, and the small changes in it.",
    description:
      "Hand-drawn contour lines ripple across the shell like tide marks on sand. From a distance it reads as texture; up close, as drawing.",
    details:
      "Fine-line artwork printed edge to edge. Matte polycarbonate with a slightly chalky hand-feel.",
    category: "minimal",
    pattern: "waves",
    price: 3400,
    colors: [
      color("chalk", "Chalk", "#F5F3EF", "#3C4A55"),
      color("slate", "Slate", "#3A4148", "#C8D0D6"),
      color("sand", "Sand", "#E8DCCB", "#6B5B48"),
    ],
    collections: { newArrival: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-10-08T10:00:00.000Z",
  }),
  createProduct({
    slug: "arc-study-no-2",
    name: "Arc Study No. 2",
    tagline: "Geometry with a soft edge.",
    description:
      "Concentric arcs, cropped by the case outline. A small study in balance that changes character as you rotate the phone.",
    details:
      "Screen-printed arcs with a matte top coat. Rigid back panel, flexible edges for easier fitting.",
    category: "art",
    pattern: "arcs",
    price: 3900,
    colors: [
      color("ecru", "Ecru", "#EFE7DA", "#C1553B"),
      color("cobalt", "Cobalt", "#2C4C8A", "#F0E6D6"),
      color("charcoal", "Charcoal", "#2A2A28", "#D8CFC0"),
    ],
    collections: { featured: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-09-11T10:00:00.000Z",
  }),
  createProduct({
    slug: "grid-paper",
    name: "Grid Paper",
    tagline: "For people who think in squares.",
    description:
      "A precise 5 mm grid printed faintly enough to disappear until you look for it.",
    details:
      "Ultra-fine grid print on a matte shell. The faintest design in the collection by design.",
    category: "minimal",
    pattern: "grid",
    price: 3000,
    colors: [
      color("paper", "Paper", "#FBFAF7", "#C9C6BE"),
      color("graphite", "Graphite", "#2E2E2D", "#5A5A57"),
    ],
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-05-19T10:00:00.000Z",
  }),
  createProduct({
    slug: "chequer",
    name: "Chequer",
    tagline: "A pattern that refuses to be quiet.",
    description:
      "An oversized chequer in two low-contrast tones. Graphic from across the room, restrained in the hand.",
    details:
      "Full-bleed print with a matte finish. Slightly thicker shell for a more substantial feel.",
    category: "art",
    pattern: "checker",
    price: 3400,
    colors: [
      color("olive", "Olive", "#E7E3D2", "#6E7355"),
      color("mono", "Mono", "#F2F2F0", "#26262A"),
      color("rust", "Rust", "#EFE1D5", "#A9502F"),
    ],
    collections: { newArrival: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-10-30T10:00:00.000Z",
  }),
  createProduct({
    slug: "ink-bloom",
    name: "Ink Bloom",
    tagline: "Something spreading, slowly.",
    description:
      "A single drop of ink caught mid-bloom. Printed with soft edges so the shape feels wet rather than drawn.",
    details:
      "High-fidelity organic artwork with smooth tonal transitions. Matte shell, satin edge.",
    category: "art",
    pattern: "ink",
    price: 3800,
    colors: [
      color("sumi", "Sumi", "#F0EDE8", "#1C1C1C"),
      color("indigo", "Indigo", "#1F2A3A", "#A8BED6"),
    ],
    collections: { bestSeller: true, featured: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-08-27T10:00:00.000Z",
  }),
  createProduct({
    slug: "atlas-sunset",
    name: "Atlas Sunset",
    tagline: "Named for the mountains we grew up under.",
    description:
      "A horizon of layered colour, from terracotta to pale apricot. Our first design, and still the one we give away most.",
    details:
      "Layered horizon print with a warm matte finish. Printed to order rather than stocked.",
    category: "art",
    pattern: "sunset",
    price: 3600,
    colors: [
      color("atlas", "Atlas", "#E9C6A8", "#7C3F2E"),
      color("night", "Night", "#2A2735", "#D98E63"),
    ],
    collections: { featured: true, bestSeller: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-04-02T10:00:00.000Z",
  }),
  createProduct({
    slug: "raw-linen",
    name: "Raw Linen",
    tagline: "Woven texture, printed flat.",
    description:
      "A close-up study of undyed linen, with the slubs and irregularities left in.",
    details:
      "Textured print that mimics a woven surface without adding thickness. Matte, grippy finish.",
    category: "texture",
    pattern: "linen",
    price: 3500,
    colors: [
      color("oat", "Oat", "#EDE4D6", "#BBA98F"),
      color("stone", "Stone", "#D9D5CC", "#8F887C"),
      color("moss", "Moss", "#DFE0D0", "#7C8064"),
    ],
    collections: { newArrival: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-09-29T10:00:00.000Z",
  }),
  createProduct({
    slug: "orbit",
    name: "Orbit",
    tagline: "One line, going around.",
    description:
      "A single hairline orbit traces the perimeter of the case, disappearing behind the camera module.",
    details:
      "Minimal line print on a matte shell. The thinnest design in the collection.",
    category: "minimal",
    pattern: "orbit",
    price: 3700,
    colors: [
      color("bone", "Bone", "#F4F1EA", "#2B2B29"),
      color("graphite", "Graphite", "#2B2B2A", "#E9E5DC"),
      color("blue", "Blue", "#DCE6F2", "#2F6BFF"),
    ],
    collections: { newArrival: true, featured: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-10-16T10:00:00.000Z",
  }),
  createProduct({
    slug: "clear-frame",
    name: "Clear Frame",
    tagline: "The phone, unobstructed.",
    description:
      "A fully transparent shell with a barely-there frame. No print, no tint — just protection that disappears.",
    details:
      "Clear polycarbonate shell with flexible edges for easier fitting.",
    category: "clear",
    pattern: "gradient",
    price: 2900,
    colors: [color("clear", "Clear", "#F7F8F8", "#FFFFFF", "gradient")],
    collections: { bestSeller: true },
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-03-11T10:00:00.000Z",
    phoneModels: [
      "iphone-16-pro-max",
      "iphone-16-pro",
      "iphone-16",
      "iphone-15-pro-max",
      "iphone-15-pro",
      "iphone-15",
      "galaxy-s25-ultra",
      "galaxy-s25",
      "pixel-9-pro",
    ],
  }),
  createProduct({
    slug: "sand-dune",
    name: "Sand Dune",
    tagline: "Wind, recorded in curves.",
    description:
      "Soft dune contours in two warm neutrals. The kind of case that goes with everything you own.",
    details:
      "Warm neutral print with a soft-touch matte finish. Precision camera and port cutouts.",
    category: "nature",
    pattern: "waves",
    price: 3400,
    colors: [
      color("dune", "Dune", "#EADFCB", "#A9855F"),
      color("shadow", "Shadow", "#D8CDBA", "#6E5B47"),
    ],
    rating: 0,
    reviewCount: 0,
    createdAt: "2026-07-22T10:00:00.000Z",
  }),
];
