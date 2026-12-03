import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Search } from "lucide-react";

import { ProductCard } from "@/components/storefront/product-card";
import { SiteFooter } from "@/components/storefront/site-footer";
import { SiteHeader } from "@/components/storefront/site-header";
import { getFeaturedProducts } from "@/lib/catalog/repository";

export const metadata: Metadata = {
  title: "Page not found",
  description:
    "The page you are looking for does not exist. Browse the Foldren collection instead.",
};

/**
 * Global 404. Lives at the root so unmatched URLs still get the storefront
 * frame. Featured products give the visitor somewhere useful to go instead of a
 * dead end.
 */
export default async function NotFound() {
  const suggestions = await getFeaturedProducts(3);

  return (
    <>
      <a
        href="#main"
        className="focus-ring sr-only fixed top-3 left-3 z-50 rounded-full bg-ink px-4 py-2 text-sm text-white focus:not-sr-only"
      >
        Skip to content
      </a>
      <SiteHeader assistantEnabled />
      <main id="main" className="flex-1">
        <section className="container-page pt-16 pb-14 sm:pt-24 sm:pb-16">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div>
              <p className="text-eyebrow text-muted-foreground">Error 404</p>
              <h1 className="mt-4 text-balance text-[clamp(3rem,10vw,7rem)] leading-[0.9] font-medium tracking-[-0.055em] text-ink">
                This page
                <br />
                <span className="font-editorial font-normal">
                  slipped through.
                </span>
              </h1>
              <p className="mt-6 max-w-md text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                The link may be old, or the design may have left the collection.
                Nothing is broken on your end.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/shop"
                  className="focus-ring inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Shop all cases
                </Link>
                <Link
                  href="/"
                  className="focus-ring inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-secondary"
                >
                  <ArrowLeft className="size-4" />
                  Back home
                </Link>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-line bg-paper p-6 sm:p-8">
              <span className="flex size-10 items-center justify-center rounded-full bg-white">
                <Search className="size-4 text-stone" strokeWidth={1.6} />
              </span>
              <p className="mt-5 text-sm font-medium text-ink">
                Looking for something specific?
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Search the collection by design name, colour or device, or start
                from the full catalogue.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Link
                  href="/shop?sort=newest"
                  className="focus-ring rounded-sm text-xs font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-brand"
                >
                  Browse new arrivals
                </Link>
                <Link
                  href="/faq"
                  className="focus-ring rounded-sm text-xs font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-brand"
                >
                  Read the FAQ
                </Link>
                <Link
                  href="/contact"
                  className="focus-ring rounded-sm text-xs font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-brand"
                >
                  Contact the studio
                </Link>
              </div>
            </div>
          </div>
        </section>

        {suggestions.length > 0 ? (
          <section className="border-t border-line bg-paper">
            <div className="container-page py-14 sm:py-16">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-eyebrow text-muted-foreground">
                    While you are here
                  </p>
                  <h2 className="mt-3 text-[1.5rem] font-medium tracking-[-0.03em] text-ink sm:text-[1.875rem]">
                    A few considered cases.
                  </h2>
                </div>
                <Link
                  href="/shop"
                  className="focus-ring hidden shrink-0 rounded-full border border-line px-4 py-2 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-white sm:inline-flex"
                >
                  View all
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-3">
                {suggestions.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}
