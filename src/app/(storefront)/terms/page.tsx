import type { Metadata } from "next";
import Link from "next/link";

import {
  LegalReviewNotice,
  PolicyVersion,
  RelatedPolicies,
} from "@/components/legal/legal-ui";
import { LegalPlaceholder } from "@/components/storefront/business-details";
import { ContentPage } from "@/components/storefront/content-page";
import { businessConfig } from "@/lib/config/business";
import { siteConfig } from "@/lib/config/site";
import { POLICY_LAST_UPDATED } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: "Terms & conditions",
  description:
    "The terms that apply when you browse the Foldren storefront or order a made-to-order phone case.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Terms of sale."
      description="The agreement between you and Foldren when you use this store or place an order. Short sentences, no buried clauses."
      meta={`Last updated ${POLICY_LAST_UPDATED}`}
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">Questions</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            If anything here is unclear, ask before you order.
          </p>
          <a
            href={`mailto:${businessConfig.email}?subject=${encodeURIComponent("Terms question")}`}
            className="focus-ring mt-3 block text-sm font-medium text-ink no-underline transition-colors hover:text-brand"
          >
            {businessConfig.email}
          </a>
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              The governing-law, dispute-resolution and statutory-withdrawal
              clauses must be completed by counsel for the controller&rsquo;s
              jurisdiction before the store accepts live orders.
            </p>
          </div>
        </>
      }
    >
      <LegalReviewNotice />

      <h2>Who you are contracting with</h2>
      <p>
        This storefront is operated by {businessConfig.storeName}. The contracting
        party is{" "}
        {businessConfig.legalName ?? (
          <LegalPlaceholder label="legal business name — to be confirmed" />
        )}
        , established in{" "}
        {businessConfig.country ?? <LegalPlaceholder label="country" />}, contactable
        at{" "}
        <a href={`mailto:${businessConfig.email}`}>{businessConfig.email}</a>.
      </p>

      <h2>Using the store</h2>
      <p>
        By browsing or ordering, you agree to these terms. If you do not agree,
        please do not use the store. You must be at least 16 years old, or have
        permission from a parent or guardian, to place an order. You are responsible
        for keeping your account password confidential and for activity under your
        account.
      </p>

      <h2>Products and previews</h2>
      <p>
        Every case is printed to order. Product images are rendered
        representations: colour can shift slightly between screens and production
        runs, and print placement may vary by a millimetre or two around device
        cutouts. These variations are a normal part of print-on-demand and are not
        defects. Descriptions state what the case is made of and how it is produced;
        where a protection or durability claim is not backed by documentation, it is
        not made.
      </p>
      <p>
        Device names and trademarks belong to their respective owners. Foldren is
        not affiliated with, endorsed by or sponsored by Apple, Samsung, Google or
        any other device manufacturer. A device name only indicates compatibility.
      </p>

      <h2>Orders and acceptance</h2>
      <p>
        An order is an offer to buy. It is accepted when we send an order
        confirmation and production begins. We may decline or cancel an order if the
        item is unavailable, the device variant is not supported, the price was
        listed in error, or we suspect fraud. If we cancel after payment, we refund
        the full amount to the original payment method.
      </p>
      <p>
        Please check the device model and colourway before confirming. Because
        production starts quickly, changes and cancellations are only possible
        before the order enters production — see the{" "}
        <Link href="/refund-policy">refund policy</Link>.
      </p>

      <h2>Prices, taxes and payment</h2>
      <p>
        Prices are shown in {siteConfig.currency}. Shipping is calculated at
        checkout from the destination you enter and is shown before you pay. Where
        tax is collected, it is itemised at checkout. Payment is processed by
        Stripe (cards) or PayPal; we never see or store your full card details. Your
        order is not confirmed until payment is authorised.
      </p>
      <p>
        International orders may incur import duties or taxes charged by your local
        authority. Those charges are your responsibility and are not collected by
        us. We cannot predict them and do not reimburse them.
      </p>

      <h2>Delivery</h2>
      <p>
        Production and delivery windows are estimates, not guarantees. Once a parcel
        is with the carrier, its progress is outside our direct control, though we
        will help trace a missing order. Risk passes to you on delivery to the
        address you supplied. Full detail is on the{" "}
        <Link href="/shipping">shipping page</Link>.
      </p>

      <h2>Returns, refunds and withdrawal</h2>
      <p>
        Returns and refunds are governed by the{" "}
        <Link href="/refund-policy">refund policy</Link>. Nothing there limits
        mandatory consumer rights available to you, including any statutory right to
        withdraw from a distance sale. Because cases are made to order, the
        withdrawal rules for personalised goods may apply; the refund policy explains
        how we handle that in practice.
      </p>

      <h2>Intellectual property</h2>
      <p>
        The Foldren name, wordmark, artwork, photography, copy and site design are
        owned by us or licensed to us. You may not reproduce, resell or use them
        commercially without written permission. Buying a case does not transfer any
        intellectual property rights in the design, and the case is for personal use.
      </p>

      <h2>Acceptable use</h2>
      <ul>
        <li>Do not attempt to disrupt, scrape or reverse engineer the store.</li>
        <li>Do not submit false orders or fraudulent payment details.</li>
        <li>
          Do not use the store to break any applicable law or to infringe
          someone&rsquo;s rights.
        </li>
      </ul>

      <h2>Liability</h2>
      <p>
        Nothing in these terms excludes liability that cannot lawfully be excluded,
        including for death or personal injury caused by negligence, for fraud, or
        for defective products under mandatory consumer law. To the extent permitted
        by law, we are not liable for indirect or consequential loss, or for loss
        arising from normal print variation, carrier delays or events outside our
        reasonable control.
      </p>

      <h2>Governing law and disputes</h2>
      <p>
        These terms are governed by the laws of{" "}
        <LegalPlaceholder label="governing jurisdiction — to be confirmed by counsel" />
        , without affecting the mandatory consumer protections of your country of
        residence. If you are a consumer in the EU, UK or another jurisdiction with
        mandatory local rights, you keep the benefit of those rights and may bring
        proceedings in your local courts where the law allows.
      </p>
      <p>
        Questions and disputes go to{" "}
        <a href={`mailto:${businessConfig.email}`}>{businessConfig.email}</a> first,
        so we can try to resolve the matter directly. Alternative dispute resolution
        arrangements for consumers are{" "}
        <LegalPlaceholder label="ADR arrangements — to be confirmed" />.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        We may update these terms as the store develops. The version that applies to
        your order is the one published when you place it. Material changes are
        announced on this page with a new version and date.
      </p>

      <PolicyVersion policy="terms" />
      <RelatedPolicies current="terms" />
    </ContentPage>
  );
}
