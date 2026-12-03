import { siteConfig } from "./site";

/**
 * Business identity shown on the storefront and in the legal pages.
 *
 * EVERYTHING HERE IS OPTIONAL ON PURPOSE. A store must not display a company
 * name, address or registration number it cannot prove, so an unset value is
 * returned as `null` and the UI renders a clearly marked placeholder instead of
 * making something up. Fill these in through environment variables once the
 * details are confirmed.
 *
 * These are `NEXT_PUBLIC_` variables because the footer and policy pages render
 * on the client too. They are business identity details, never secrets — do not
 * put API keys or personal data here.
 */

function read(key: string): string | null {
  const raw = process.env[key];
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export interface BusinessConfig {
  /** Trading name. Confirmed by the store owner. */
  storeName: string;
  /** Registered legal entity, e.g. "Foldren SARL". `null` until confirmed. */
  legalName: string | null;
  /** Commercial register / RC number. `null` until confirmed. */
  registrationNumber: string | null;
  /** Tax or VAT identifier. `null` until confirmed. */
  taxId: string | null;
  addressLines: string[];
  country: string | null;
  /** Official business inbox for legal and partnership communications. */
  email: string;
  phone: string | null;
  supportHours: string | null;
}

export const businessConfig: BusinessConfig = {
  storeName: "Foldren",
  legalName: read("NEXT_PUBLIC_BUSINESS_LEGAL_NAME"),
  registrationNumber: read("NEXT_PUBLIC_BUSINESS_REGISTRATION_NUMBER"),
  taxId: read("NEXT_PUBLIC_BUSINESS_TAX_ID"),
  addressLines: [
    read("NEXT_PUBLIC_BUSINESS_ADDRESS_LINE1"),
    read("NEXT_PUBLIC_BUSINESS_ADDRESS_LINE2"),
    read("NEXT_PUBLIC_BUSINESS_CITY"),
    read("NEXT_PUBLIC_BUSINESS_POSTAL_CODE"),
  ].filter((line): line is string => Boolean(line)),
  country: read("NEXT_PUBLIC_BUSINESS_COUNTRY"),
  email: siteConfig.businessEmail,
  phone: read("NEXT_PUBLIC_BUSINESS_PHONE"),
  supportHours: read("NEXT_PUBLIC_BUSINESS_SUPPORT_HOURS"),
};

/**
 * Fields that still need the owner's confirmation. The footer and legal pages
 * show a single, quiet notice when this is non-empty; it is never phrased as a
 * legal statement, only as "not configured yet".
 */
export function missingBusinessDetails(): string[] {
  const missing: string[] = [];
  if (!businessConfig.legalName) missing.push("Legal business name");
  if (businessConfig.addressLines.length === 0) missing.push("Business address");
  if (!businessConfig.country) missing.push("Country of establishment");
  return missing;
}

/** One-line postal address for footers, or `null` when unconfirmed. */
export function businessAddressLine(): string | null {
  if (businessConfig.addressLines.length === 0) return null;
  return [businessConfig.addressLines.join(", "), businessConfig.country]
    .filter(Boolean)
    .join(", ");
}
