import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ContentPage } from "@/components/storefront/content-page";
import { PHONE_MODELS } from "@/lib/catalog/catalog-config";
import { siteConfig } from "@/lib/config/site";
import {
  formatDeliveryWindow,
  getShippingRegion,
  type ShippingRegion,
} from "@/lib/commerce/shipping";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers about Foldren device compatibility, production times, shipping, returns and case care.",
  alternates: { canonical: "/faq" },
};

/** Cheapest method in a region, so the FAQ states a real "from" price. */
function firstCaseFrom(region: ShippingRegion): string {
  const config = getShippingRegion(region);
  const method = config?.methods[0];
  return method ? formatPrice(method.firstItemCents) : "";
}

function deliveryIn(region: ShippingRegion, methodId: string): string {
  const config = getShippingRegion(region);
  const method =
    config?.methods.find((entry) => entry.id === methodId) ?? config?.methods[0];
  return method ? formatDeliveryWindow(method) : "";
}

const faqs = [
  {
    value: "compatibility",
    question: "Which phones do you support?",
    answer:
      `The current collection covers ${PHONE_MODELS.length} models across iPhone and Samsung Galaxy. Each product page lists every supported model, and the shop can be filtered by device. If your model is not listed, we do not have a verified fit for it yet — we would rather say no than ship a case that does not fit.`,
  },
  {
    value: "production",
    question: "How long does production take?",
    answer:
      `Cases are produced after your order is placed. Because nothing is pre-printed, that production time is separate from delivery time; the current estimate is shown at checkout before you pay. In the United States, delivery then takes ${deliveryIn("us", "economy")} by Economy and ${deliveryIn("us", "standard")} by Standard. Everywhere else, Standard takes ${deliveryIn("rest", "standard")}. Carriers describe these as estimates, not guarantees.`,
  },
  {
    value: "shipping",
    question: "Where do you ship, and what does it cost?",
    answer:
      `We ship to the countries we currently serve, with tracked delivery. Rates are charged per item and set by destination: from ${firstCaseFrom("us")} for a first case in the United States, ${firstCaseFrom("canada")} to Canada, ${firstCaseFrom("rest")} to the rest of the world and ${firstCaseFrom("europe")} to Europe, with a lower rate for each additional case. The exact options and amount for your address are shown at checkout before you pay.`,
  },
  {
    value: "tracking",
    question: "Will I get a tracking number?",
    answer:
      "Yes. A tracking link is emailed as soon as the case leaves production. If it has not arrived within the delivery window, contact us with your order number and we will resend it.",
  },
  {
    value: "returns",
    question: "Can I return a case?",
    answer:
      "Unused cases can be returned within 30 days of delivery for a full refund. Because every case is made to order, we ask that you check the device and colour carefully before ordering. See the returns page for the step-by-step process.",
  },
  {
    value: "quality",
    question: "Will the print look exactly like the preview?",
    answer:
      "The preview is a rendered approximation. Colour can shift slightly between screens and production runs, and print placement may vary by a millimetre or two depending on the device cutouts. We proof every design on the actual device before it enters the collection.",
  },
  {
    value: "care",
    question: "How should I clean my case?",
    answer:
      "Wipe it with a soft, slightly damp cloth. Avoid abrasive cleaners, alcohol-based solvents and prolonged direct sunlight. Remove the case before wireless charging if your device or charger runs hot.",
  },
  {
    value: "wholesale",
    question: "Do you offer wholesale or collaborations?",
    answer:
      "We are open to small stockists and design collaborations. Email the studio with a short introduction, the quantities you have in mind and where you are based.",
  },
] as const;

export default function FaqPage() {
  return (
    <ContentPage
      eyebrow="Support"
      title="Questions, answered."
      description="The things people ask most about fit, production, delivery and care. If your question is not here, email the studio."
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">Still unsure?</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Tell us your device and what you are trying to work out. A real
            person will reply.
          </p>
          <a
            href={`mailto:${siteConfig.supportEmail}`}
            className="focus-ring mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground no-underline transition-colors hover:bg-primary/90"
          >
            Email the studio
            <ArrowUpRight className="size-3.5" />
          </a>
          <div className="mt-5 border-t border-line pt-4">
            <Link
              href="/contact"
              className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-medium text-ink no-underline"
            >
              All contact options
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </>
      }
    >
      <h2 className="sr-only">Common questions</h2>
      <Accordion multiple className="border-t border-line">
        {faqs.map((faq) => (
          <AccordionItem
            key={faq.value}
            value={faq.value}
            className="border-b border-line"
          >
            <AccordionTrigger className="py-5 text-[0.9375rem] leading-snug hover:no-underline">
              {faq.question}
            </AccordionTrigger>
            <AccordionContent className="pb-5 text-[0.875rem] leading-relaxed text-muted-foreground">
              <p>{faq.answer}</p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <h2>Delivery &amp; returns</h2>
      <p>
        Full details live on the <Link href="/shipping">shipping</Link> and{" "}
        <Link href="/returns">returns</Link> pages. For anything else, use the
        contact options in the sidebar.
      </p>
    </ContentPage>
  );
}
