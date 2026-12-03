"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

import {
  getConsentSnapshot,
  getServerConsentSnapshot,
  subscribeToConsent,
  writeStoredConsent,
} from "@/lib/consent/store";
import {
  ALL_ON,
  createConsentRecord,
  OPTIONAL_OFF,
  type ConsentPreferences,
  type ConsentRecord,
  type ConsentSource,
  type OptionalConsentCategory,
} from "@/lib/consent/types";

/**
 * Consent state for the whole app.
 *
 * The provider owns the decision and the two surfaces that change it (the
 * first-visit banner and the settings dialog). Anything that needs to know
 * whether a category is allowed calls `hasConsent`, which reads the current
 * record rather than a cached copy.
 *
 * Precedence: a stored, current, unexpired record wins. If storage is empty,
 * blocked or the record is stale, every optional category is treated as off and
 * the banner is offered again.
 *
 * Storage is read through `useSyncExternalStore`, so there is no effect that
 * sets state after mount (which would cause a cascading render and a flash of
 * the banner for returning visitors). Both the server and the hydration render
 * see `null`; the client snapshot arrives immediately afterwards.
 */

interface ConsentContextValue {
  /** False during the first client render, before storage has been read. */
  ready: boolean;
  record: ConsentRecord | null;
  preferences: ConsentPreferences;
  hasConsent: (category: OptionalConsentCategory) => boolean;
  acceptAll: (source?: ConsentSource) => void;
  rejectOptional: (source?: ConsentSource) => void;
  savePreferences: (
    preferences: Pick<ConsentPreferences, "functional" | "analytics" | "marketing">,
    source?: ConsentSource,
  ) => void;
  withdraw: (source?: ConsentSource) => void;
  bannerOpen: boolean;
  settingsOpen: boolean;
  openBanner: () => void;
  openSettings: () => void;
  closeSettings: () => void;
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

/**
 * A second external store with a different server snapshot lets us derive a
 * "hydrated" flag during render. It is false for SSR and the hydration pass,
 * true on every client render after that — without an effect.
 */
const subscribeToNothing = () => () => {};

export function ConsentProvider({ children }: { children: ReactNode }) {
  const record = useSyncExternalStore(
    subscribeToConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  const ready = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [manualBannerOpen, setManualBannerOpen] = useState(false);

  // The banner is derived, not stored: it shows once storage has been read and
  // no current decision exists, and stays hidden while the settings dialog is
  // open. Any save/accept/reject/withdraw writes a record, which closes it.
  const bannerOpen =
    ready && !settingsOpen && (manualBannerOpen || record === null);

  const persist = useCallback(
    (
      preferences: ConsentPreferences,
      action: ConsentRecord["action"],
      source: ConsentSource,
    ) => {
      const next = createConsentRecord({ categories: preferences, action, source });
      writeStoredConsent(next);
      setManualBannerOpen(false);
      setSettingsOpen(false);
    },
    [],
  );

  const acceptAll = useCallback(
    (source: ConsentSource = "banner") => persist(ALL_ON, "accept-all", source),
    [persist],
  );

  const rejectOptional = useCallback(
    (source: ConsentSource = "banner") => persist(OPTIONAL_OFF, "reject-optional", source),
    [persist],
  );

  const savePreferences = useCallback(
    (
      preferences: Pick<ConsentPreferences, "functional" | "analytics" | "marketing">,
      source: ConsentSource = "settings",
    ) =>
      persist(
        {
          necessary: true,
          functional: preferences.functional,
          analytics: preferences.analytics,
          marketing: preferences.marketing,
        },
        "custom",
        source,
      ),
    [persist],
  );

  const withdraw = useCallback(
    (source: ConsentSource = "settings") => persist(OPTIONAL_OFF, "withdrawn", source),
    [persist],
  );

  const openBanner = useCallback(() => setManualBannerOpen(true), []);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const preferences = record?.categories ?? OPTIONAL_OFF;

  const hasConsent = useCallback(
    (category: OptionalConsentCategory) => record?.categories[category] === true,
    [record],
  );

  const value = useMemo<ConsentContextValue>(
    () => ({
      ready,
      record,
      preferences,
      hasConsent,
      acceptAll,
      rejectOptional,
      savePreferences,
      withdraw,
      bannerOpen,
      settingsOpen,
      openBanner,
      openSettings,
      closeSettings,
    }),
    [
      ready,
      record,
      preferences,
      hasConsent,
      acceptAll,
      rejectOptional,
      savePreferences,
      withdraw,
      bannerOpen,
      settingsOpen,
      openBanner,
      openSettings,
      closeSettings,
    ],
  );

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function useConsent(): ConsentContextValue {
  const context = useContext(ConsentContext);
  if (!context) {
    throw new Error("useConsent must be used inside <ConsentProvider>");
  }
  return context;
}
