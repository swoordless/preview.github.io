"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";

import { useConsent } from "@/components/consent/consent-provider";

/**
 * Consent gate for optional measurement.
 *
 * `next/dynamic` keeps the provider bundle (and its script tags) out of the
 * initial payload. Nothing renders, and therefore nothing loads, until the
 * visitor has granted the analytics category.
 *
 * Withdrawal is handled by a reload: a script that has already been injected
 * cannot be un-injected, so the only honest way to stop it is to start the page
 * again without it. Custom events stop immediately either way, because
 * `track()` re-checks consent on every call.
 */
const AnalyticsRuntime = dynamic(
  () => import("./analytics-runtime").then((mod) => mod.AnalyticsRuntime),
  { ssr: false },
);

export function AnalyticsGate() {
  const { ready, hasConsent } = useConsent();
  const granted = ready && hasConsent("analytics");
  const wasGranted = useRef(false);

  useEffect(() => {
    if (granted) {
      wasGranted.current = true;
      return;
    }
    if (wasGranted.current) {
      wasGranted.current = false;
      window.location.reload();
    }
  }, [granted]);

  if (!granted) return null;
  return <AnalyticsRuntime />;
}
