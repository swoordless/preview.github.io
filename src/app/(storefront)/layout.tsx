import type { ReactNode } from "react";

import { SiteFooter } from "@/components/storefront/site-footer";
import { SiteHeader } from "@/components/storefront/site-header";

/**
 * Storefront chrome. Kept in a route group so future surfaces (checkout,
 * account, admin) can opt into a different frame without duplicating the
 * root document.
 */
export default function StorefrontLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <a
        href="#main"
        className="focus-ring sr-only fixed top-3 left-3 z-50 inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-sm text-white focus:not-sr-only"
      >
        Skip to content
      </a>
      <SiteHeader assistantEnabled />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
