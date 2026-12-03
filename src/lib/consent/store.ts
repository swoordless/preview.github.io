"use client";

import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE_MS,
  CONSENT_STORAGE_KEY,
  isConsentFresh,
  parseConsentRecord,
  serializeConsentCookie,
  type ConsentRecord,
} from "./types";

/**
 * Client-side consent persistence.
 *
 * localStorage is the source of truth. A first-party cookie mirrors the same
 * record so server-rendered responses and future server-side gating can read
 * the choice without a request to our API. Neither contains personal data.
 *
 * Every access is wrapped: private mode, blocked storage and quota errors must
 * never break the store. A visitor whose storage is unavailable is treated as
 * having no consent, which keeps optional scripts off.
 */

export function readStoredConsent(now: number = Date.now()): ConsentRecord | null {
  if (typeof window === "undefined") return null;

  try {
    const record = parseConsentRecord(
      window.localStorage.getItem(CONSENT_STORAGE_KEY),
    );
    return isConsentFresh(record, now) ? record : null;
  } catch {
    return null;
  }
}

// `useSyncExternalStore` requires getSnapshot to return the *same* object until
// the underlying store changes. Parsing JSON on every call would create a new
// object each time and loop forever, so cache by the raw storage string.
let cachedRaw: string | null | undefined;
let cachedRecord: ConsentRecord | null = null;

/** Stable client snapshot for `useSyncExternalStore`. */
export function getConsentSnapshot(): ConsentRecord | null {
  if (typeof window === "undefined") return null;

  let raw: string | null;
  try {
    raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    raw = null;
  }

  if (raw === cachedRaw) return cachedRecord;
  cachedRaw = raw;
  cachedRecord = readStoredConsent();
  return cachedRecord;
}

/** Server/hydration snapshot: no choice exists until the client reads storage. */
export function getServerConsentSnapshot(): null {
  return null;
}

function invalidateSnapshot(): void {
  cachedRaw = undefined;
  cachedRecord = null;
}

export function writeStoredConsent(record: ConsentRecord): void {
  if (typeof window === "undefined") return;

  invalidateSnapshot();

  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage may be blocked; the cookie below is a best-effort mirror.
  }

  try {
    // No Max-Age on withdrawal? Keep the same lifetime: the record itself says
    // the categories are off, and the age check still applies.
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    const maxAge = Math.floor(CONSENT_MAX_AGE_MS / 1000);
    document.cookie = `${CONSENT_COOKIE}=${serializeConsentCookie(record)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
  } catch {
    // Ignore: cookies can be disabled independently of localStorage.
  }

  // Notify other tabs and the analytics gate in this tab.
  try {
    window.dispatchEvent(
      new CustomEvent<ConsentRecord>("foldren:consent", { detail: record }),
    );
  } catch {
    // CustomEvent is available in every browser we support; ignore otherwise.
  }
}

export function clearStoredConsent(): void {
  if (typeof window === "undefined") return;

  invalidateSnapshot();

  try {
    window.localStorage.removeItem(CONSENT_STORAGE_KEY);
  } catch {
    // Ignore.
  }

  try {
    document.cookie = `${CONSENT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  } catch {
    // Ignore.
  }
}

/**
 * Subscribe to consent changes made in this tab or another one. Returns an
 * unsubscribe function.
 */
export function subscribeToConsent(
  listener: (record: ConsentRecord | null) => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  function onCustom(event: Event) {
    if (event instanceof CustomEvent) {
      listener((event.detail as ConsentRecord | undefined) ?? null);
    }
  }

  function onStorage(event: StorageEvent) {
    if (event.key !== CONSENT_STORAGE_KEY) return;
    listener(readStoredConsent());
  }

  window.addEventListener("foldren:consent", onCustom);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener("foldren:consent", onCustom);
    window.removeEventListener("storage", onStorage);
  };
}
