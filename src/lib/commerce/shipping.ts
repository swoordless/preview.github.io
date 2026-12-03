/**
 * Shipping rules.
 *
 * Rates are published per destination region and charged per item: the first
 * unit at one price, every additional unit at a second. They are applied on the
 * server in `prepareCheckout` and shown to the customer before payment; nothing
 * sent by the browser is trusted.
 *
 * The delivery windows are transit time after production, not total time from
 * order. Production is 48 hours and is described separately in the UI.
 */

export type ShippingRegion = "us" | "canada" | "europe" | "rest";
export type ShippingMethodId = "economy" | "standard";

export interface ShippingMethod {
  id: ShippingMethodId;
  name: string;
  description: string;
  /** Price in cents for the first unit in the parcel. */
  firstItemCents: number;
  /** Price in cents for each unit after the first. */
  additionalItemCents: number;
  minDays: number;
  maxDays: number;
}

export interface ShippingRegionConfig {
  id: ShippingRegion;
  label: string;
  /** Methods a customer in this region can choose, cheapest first. */
  methods: ShippingMethod[];
}

const economy: ShippingMethod = {
  id: "economy",
  name: "Economy",
  description: "Tracked, printed in the nearest facility",
  firstItemCents: 439,
  additionalItemCents: 99,
  minDays: 4,
  maxDays: 8,
};

const usStandard: ShippingMethod = {
  id: "standard",
  name: "Standard",
  description: "Faster tracked delivery",
  firstItemCents: 499,
  additionalItemCents: 150,
  minDays: 2,
  maxDays: 5,
};

const canadaStandard: ShippingMethod = {
  id: "standard",
  name: "Standard",
  description: "Tracked international delivery",
  firstItemCents: 939,
  additionalItemCents: 109,
  minDays: 10,
  maxDays: 30,
};

const europeStandard: ShippingMethod = {
  id: "standard",
  name: "Standard",
  description: "Tracked international delivery",
  firstItemCents: 1599,
  additionalItemCents: 199,
  minDays: 10,
  maxDays: 30,
};

const restStandard: ShippingMethod = {
  id: "standard",
  name: "Standard",
  description: "Tracked international delivery",
  firstItemCents: 1299,
  additionalItemCents: 199,
  minDays: 10,
  maxDays: 30,
};

export const SHIPPING_REGIONS: ShippingRegionConfig[] = [
  { id: "us", label: "United States", methods: [economy, usStandard] },
  { id: "canada", label: "Canada", methods: [canadaStandard] },
  { id: "europe", label: "Europe", methods: [europeStandard] },
  { id: "rest", label: "Rest of the world", methods: [restStandard] },
];

/**
 * Europe as charged here: the EU, the EEA and the two non-EU countries that
 * route through the same hubs. The UK is included because it ships with the
 * European network rather than the rest-of-world one.
 */
const EUROPE_COUNTRIES = new Set([
  "AT", "BE", "BG", "CH", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR",
  "GB", "GR", "HR", "HU", "IE", "IS", "IT", "LI", "LT", "LU", "LV", "MT",
  "NL", "NO", "PL", "PT", "RO", "SE", "SI", "SK",
]);

/** Cheapest possible first item, used for "from" pricing in marketing copy. */
export const LOWEST_FIRST_ITEM_CENTS = Math.min(
  ...SHIPPING_REGIONS.flatMap((region) =>
    region.methods.map((method) => method.firstItemCents),
  ),
);

export function normalizeCountry(value: unknown): string | null {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  return /^[A-Z]{2}$/.test(code) ? code : null;
}

export function shippingRegionFor(country: string): ShippingRegion {
  const code = normalizeCountry(country);
  if (code === "US") return "us";
  if (code === "CA") return "canada";
  if (code && EUROPE_COUNTRIES.has(code)) return "europe";
  return "rest";
}

export function getShippingRegion(
  region: ShippingRegion,
): ShippingRegionConfig | undefined {
  return SHIPPING_REGIONS.find((entry) => entry.id === region);
}

export function shippingMethodsFor(country: string): ShippingMethod[] {
  return getShippingRegion(shippingRegionFor(country))?.methods ?? [];
}

export function isShippingMethodId(value: unknown): value is ShippingMethodId {
  return value === "economy" || value === "standard";
}

export function getShippingMethod(
  country: string,
  id: ShippingMethodId,
): ShippingMethod | undefined {
  return shippingMethodsFor(country).find((method) => method.id === id);
}

/**
 * The method a checkout actually uses. A stored preference such as Economy is
 * downgraded to Standard when the address is outside the region that offers it,
 * so a stale cart can never be charged for a service we do not sell there.
 */
export function resolveShippingMethod(
  country: string,
  preferred: unknown,
): ShippingMethod {
  const methods = shippingMethodsFor(country);
  const match = methods.find((method) => method.id === preferred);
  return match ?? methods[0] ?? restStandard;
}

export function calculateShipping(
  method: ShippingMethod,
  itemCount: number,
): number {
  if (itemCount <= 0) return 0;
  return method.firstItemCents + (itemCount - 1) * method.additionalItemCents;
}

export function formatDeliveryWindow(method: ShippingMethod): string {
  return `${method.minDays}–${method.maxDays} business days`;
}
