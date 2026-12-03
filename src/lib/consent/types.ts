import { COOKIE_POLICY_VERSION } from "@/lib/legal/policies";

/**
 * Consent model.
 *
 * Four categories, matching the cookie policy. `necessary` is not optional: it
 * covers the session cookie and the cart, without which the store cannot work.
 * Every other category starts off and stays off until the visitor turns it on.
 *
 * The record is deliberately small and versioned:
 *  - `policyVersion` lets us invalidate consent after a policy change.
 *  - `decidedAt` is the timestamp the visitor made the choice (or the last
 *    change), which is what "record consent timestamps" means in practice.
 *  - `action` records *how* the choice was made, including withdrawal.
 *
 * No personal data is stored in the consent record.
 */

export const CONSENT_CATEGORIES = [
  "necessary",
  "functional",
  "analytics",
  "marketing",
] as const;

export type ConsentCategory = (typeof CONSENT_CATEGORIES)[number];
export type OptionalConsentCategory = Exclude<ConsentCategory, "necessary">;

export interface ConsentPreferences {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
}

export type ConsentAction =
  | "accept-all"
  | "reject-optional"
  | "custom"
  | "withdrawn";

export type ConsentSource = "banner" | "settings";

export interface ConsentRecord {
  recordVersion: number;
  policyVersion: string;
  categories: ConsentPreferences;
  action: ConsentAction;
  source: ConsentSource;
  /** ISO-8601 timestamp of the decision. */
  decidedAt: string;
}

export const CONSENT_RECORD_VERSION = 1;
export const CONSENT_STORAGE_KEY = "foldren:consent:v1";
export const CONSENT_COOKIE = "foldren_consent";

/**
 * Re-ask after six months. Long enough not to nag, short enough that a stale
 * choice is refreshed. Adjust only together with the cookie policy text.
 */
export const CONSENT_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 182;

export const CONSENT_CATEGORY_META: Record<
  ConsentCategory,
  {
    label: string;
    summary: string;
    detail: string;
    required: boolean;
  }
> = {
  necessary: {
    label: "Strictly necessary",
    summary: "Always on",
    detail:
      "Keeps your cart and keeps you signed in. The store cannot work without these. They never track you across other sites.",
    required: true,
  },
  functional: {
    label: "Functional",
    summary: "Optional",
    detail:
      "Remembers optional choices such as a preferred delivery country. Nothing breaks if these are off.",
    required: false,
  },
  analytics: {
    label: "Analytics",
    summary: "Optional",
    detail:
      "Aggregate, privacy-conscious measurement of page views and shopping events so we can see what is used and what is not. No profiles, no advertising identifiers.",
    required: false,
  },
  marketing: {
    label: "Marketing",
    summary: "Optional",
    detail:
      "Currently unused. If advertising or remarketing is ever added, it stays off until you turn this on.",
    required: false,
  },
};

export const OPTIONAL_OFF: ConsentPreferences = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
};

export const ALL_ON: ConsentPreferences = {
  necessary: true,
  functional: true,
  analytics: true,
  marketing: true,
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Runtime validation for anything read back from storage. */
export function isConsentRecord(value: unknown): value is ConsentRecord {
  if (!isPlainObject(value)) return false;

  const categories = value.categories;
  if (!isPlainObject(categories)) return false;
  if (categories.necessary !== true) return false;
  if (typeof categories.functional !== "boolean") return false;
  if (typeof categories.analytics !== "boolean") return false;
  if (typeof categories.marketing !== "boolean") return false;

  const action = value.action;
  if (
    action !== "accept-all" &&
    action !== "reject-optional" &&
    action !== "custom" &&
    action !== "withdrawn"
  ) {
    return false;
  }

  if (value.source !== "banner" && value.source !== "settings") return false;
  if (typeof value.policyVersion !== "string") return false;
  if (typeof value.decidedAt !== "string") return false;
  if (Number.isNaN(Date.parse(value.decidedAt))) return false;

  return true;
}

/**
 * A record is usable only if it is structurally valid, was made against the
 * current cookie policy, and is not older than the re-ask window.
 */
export function isConsentFresh(
  record: ConsentRecord | null,
  now: number = Date.now(),
): record is ConsentRecord {
  if (!record) return false;
  if (record.policyVersion !== COOKIE_POLICY_VERSION) return false;
  const decided = Date.parse(record.decidedAt);
  if (Number.isNaN(decided)) return false;
  return now - decided < CONSENT_MAX_AGE_MS;
}

export function parseConsentRecord(raw: string | null): ConsentRecord | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isConsentRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function createConsentRecord(input: {
  categories: ConsentPreferences;
  action: ConsentAction;
  source: ConsentSource;
  now?: Date;
}): ConsentRecord {
  return {
    recordVersion: CONSENT_RECORD_VERSION,
    policyVersion: COOKIE_POLICY_VERSION,
    categories: {
      necessary: true,
      functional: input.categories.functional,
      analytics: input.categories.analytics,
      marketing: input.categories.marketing,
    },
    action: input.action,
    source: input.source,
    decidedAt: (input.now ?? new Date()).toISOString(),
  };
}

/** Every optional category off, recorded as an explicit withdrawal. */
export function withdrawnRecord(source: ConsentSource = "settings"): ConsentRecord {
  return createConsentRecord({
    categories: OPTIONAL_OFF,
    action: "withdrawn",
    source,
  });
}

/** Compact value for the first-party cookie mirror; not a security boundary. */
export function serializeConsentCookie(record: ConsentRecord): string {
  return encodeURIComponent(JSON.stringify(record));
}
