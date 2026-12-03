import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ContentPage } from "@/components/storefront/content-page";
import { PHONE_MODELS } from "@/lib/catalog/catalog-config";
import { getProducts } from "@/lib/catalog/repository";

export const metadata: Metadata = {
  title: "About",
  description:
    "Foldren is a small studio making printed phone cases to order, shipped with tracking to the destinations we serve.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const { total } = await getProducts({ perPage: 1 });
  const deviceCount = PHONE_MODELS.length;

  return (
    <ContentPage
      eyebrow="About Foldren"
      title="A studio for the object in your pocket."
      description="Foldren makes phone cases: a rigid shell in a small collection of original artwork. Each case is made only after an order is placed."
      meta="Made to order · Tracked delivery"
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">At a glance</p>
          <dl className="mt-4 space-y-4 text-sm">
            <div>
              <dt className="font-medium text-ink">{total} designs</dt>
              <dd className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Across five categories, each in up to three colourways.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-ink">{deviceCount} devices</dt>
              <dd className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                iPhone and Samsung Galaxy.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-ink">Made after you order</dt>
              <dd className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                We do not hold finished cases in stock. See{" "}
                <Link href="/faq" className="underline underline-offset-4">
                  delivery times
                </Link>{" "}
                for the current estimate.
              </dd>
            </div>
          </dl>
          <Link
            href="/shop"
            className="focus-ring mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground no-underline transition-colors hover:bg-primary/90"
          >
            Shop the collection
            <ArrowRight className="size-3.5" />
          </Link>
        </>
      }
    >
      <h2>Why cases</h2>
      <p>
        A phone case is the object you touch most, and the one most likely to be
        an afterthought. We started Foldren because the alternatives felt like a
        choice between protection and personality — a bulky shell that hides the
        device, or a thin print that starts peeling in a month.
      </p>
      <p>
        Our answer is deliberately narrow: one rigid shell, a small catalogue of
        original artwork, and a print that goes edge to edge.
      </p>

      <h2 id="production">Production</h2>
      <p>
        Nothing is printed until an order exists. Once you check out, the case is
        produced to order, checked and shipped to the address you gave us. The
        current production and delivery estimate is shown at checkout before you
        pay, and in the{" "}
        <Link href="/faq">FAQ</Link>.
      </p>
      <p>
        Cases use a rigid polycarbonate shell with flexible edges and cutouts
        sized for the device you select. Full product specifications are on each
        product page; we do not publish drop, impact or anti-yellowing ratings
        because we have not tested them to a standard we can name.
      </p>

      <h2 id="sustainability">A lighter footprint</h2>
      <p>
        Print-on-demand is not a perfect system, but it avoids the largest waste
        in traditional retail: cases produced speculatively and never sold. We
        would rather make one case because someone ordered it than make a
        thousand on the chance that they will.
      </p>
      <p>
        Packaging and carrier options can vary by destination. We will publish
        more specific detail once it can be verified — until then we would rather
        make no blanket environmental claim.
      </p>

      <h2>The collection</h2>
      <p>
        The catalogue stays small. Start with{" "}
        <Link href="/shop?category=minimal">Minimal</Link>,{" "}
        <Link href="/shop?category=texture">Texture</Link> or{" "}
        <Link href="/shop?category=art">Art</Link>, or browse{" "}
        <Link href="/shop">every case</Link>. If you are unsure about your
        device, our <Link href="/faq">FAQ</Link> covers compatibility.
      </p>
    </ContentPage>
  );
}
