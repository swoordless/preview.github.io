import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Clock, Globe2, PackageCheck } from "lucide-react";

import { ContentPage } from "@/components/storefront/content-page";
import { formatPrice } from "@/lib/format";
import { siteConfig } from "@/lib/config/site";
import {
  formatDeliveryWindow,
  SHIPPING_REGIONS,
} from "@/lib/commerce/shipping";

export const metadata: Metadata = {
  title: "Shipping",
  description:
    "Production times, delivery windows and shipping rates for Foldren cases, printed to order and shipped to the countries we serve.",
  alternates: { canonical: "/shipping" },
};

const steps = [
  {
    icon: PackageCheck,
    title: "Printed to order",
    description:
      "Your case enters production after your order is placed. Nothing is pre-printed, so production time is separate from delivery; the current estimate is shown at checkout.",
  },
  {
    icon: Clock,
    title: "Packed and dispatched",
    description:
      "Each case is checked by hand, packed flat and handed to the carrier with tracking.",
  },
  {
    icon: Globe2,
    title: "Delivered to you",
    description:
      "In the United States, Economy takes 4–8 business days and Standard 2–5. Everywhere else, Standard takes 10–30. The clock starts when production is complete.",
  },
] as const;

export default function ShippingPage() {
  return (
    <ContentPage
      eyebrow="Support"
      title="Shipping, without the guesswork."
      description="Every case is printed after you order it. Here is exactly what happens between checkout and your doorstep."
      meta="Rates are charged per item and set by destination. Delivery estimates start when production is complete."
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">How it is priced</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            A first-case rate, then a lower rate for every case after it in the
            same parcel. The exact amount for your address is shown at checkout,
            before you pay.
          </p>
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Need an update on an existing order? Email the studio with your
              order number.
            </p>
            <a
              href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Shipping question")}`}
              className="focus-ring mt-3 inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-ink no-underline"
            >
              {siteConfig.supportEmail}
              <ArrowUpRight className="size-3.5" />
            </a>
          </div>
        </>
      }
    >
      <h2>How it works</h2>
      <ol>
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <li key={step.title} className="flex gap-3">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary">
                <Icon className="size-3.5 text-ink" strokeWidth={1.6} />
              </span>
              <span>
                <strong>{step.title}.</strong> {step.description}
              </span>
            </li>
          );
        })}
      </ol>

      <h2>Rates and delivery windows</h2>
      <p>
        Every case, in every size, ships by the methods listed for its
        destination. Prices are in USD and are charged per item: the first case
        at one rate, each additional case at a lower one.
      </p>

      {SHIPPING_REGIONS.map((region) => (
        <div key={region.id}>
          <h3>{region.label}</h3>
          <div className="mt-3 overflow-hidden rounded-2xl border border-line">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Shipping rates for {region.label}
              </caption>
              <thead className="bg-paper text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Method
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Delivery after production
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    First case
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Each extra
                  </th>
                </tr>
              </thead>
              <tbody>
                {region.methods.map((method) => (
                  <tr key={method.id} className="border-t border-line">
                    <th scope="row" className="px-4 py-4 font-medium text-ink">
                      {method.name}
                      <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                        {method.description}
                      </span>
                    </th>
                    <td className="px-4 py-4 text-muted-foreground">
                      {formatDeliveryWindow(method)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums text-ink">
                      {formatPrice(method.firstItemCents)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums text-ink">
                      {formatPrice(method.additionalItemCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">
        Delivery estimates start when production is complete, not at checkout.
        Shipping to Alaska, Hawaii, Puerto Rico and unincorporated territories of
        the United States can take an extra 7–12 business days. The exact amount
        for your address is shown before you pay.
      </p>

      <h2>Where we ship</h2>
      <p>
        Foldren ships to the countries we currently serve, with tracked
        delivery. The exact options, cost and estimated window for your address
        are shown at checkout before you pay. If your country is not offered
        there, we cannot ship to it yet.
      </p>
      <p>
        If your country is not available at checkout, it means we do not yet have
        a production route we can stand behind.{" "}
        <Link href="/contact">Tell us where you are</Link> — demand helps us
        prioritise new routes.
      </p>

      <h2>Customs and duties</h2>
      <p>
        International orders may be subject to import duties or taxes charged by
        your local authority. These are the responsibility of the recipient and
        are not included in the order total. We declare orders at their paid
        value and cannot mark a shipment as a gift.
      </p>

      <h2>Tracking</h2>
      <p>
        A tracking link is emailed as soon as the carrier scans your parcel. If
        tracking has not updated for several business days, or the link never
        arrived, email the studio with your order number and we will chase it
        with the production facility.
      </p>

      <h2>Delays and lost parcels</h2>
      <p>
        Production and carrier delays happen. If your order is outside the
        delivery window, contact us before opening a dispute — we can usually
        resolve it faster. Parcels confirmed lost in transit are reprinted or
        refunded at no cost to you. See <Link href="/returns">returns</Link> for
        the full policy.
      </p>
    </ContentPage>
  );
}
