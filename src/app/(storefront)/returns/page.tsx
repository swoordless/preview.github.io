import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { LegalReviewNotice, RelatedPolicies } from "@/components/legal/legal-ui";
import { ContentPage } from "@/components/storefront/content-page";
import { siteConfig } from "@/lib/config/site";
import { POLICY_LAST_UPDATED } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: "Returns & refunds",
  description:
    "How to return or exchange a Foldren case within 30 days, what is covered and how refunds are issued.",
  alternates: { canonical: "/returns" },
};

export default function ReturnsPage() {
  return (
    <ContentPage
      eyebrow="Support"
      title="Returns, step by step."
      description="If a case is not right, you have 30 days from delivery to return it unused. Here is the whole process, including the parts most stores hide."
      meta={`Operational guide · Last updated ${POLICY_LAST_UPDATED}`}
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">Start a return</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Email the order number and the reason for the return. We will reply
            with the return address for your region.
          </p>
          <a
            href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Return request")}`}
            className="focus-ring mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground no-underline transition-colors hover:bg-primary/90"
          >
            Email a return request
            <ArrowUpRight className="size-3.5" />
          </a>
          <div className="mt-5 border-t border-line pt-4">
            <Link
              href="/refund-policy"
              className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-medium text-ink no-underline"
            >
              Read the refund policy
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </>
      }
    >
      <LegalReviewNotice>
        This page is the practical guide. The binding terms, including statutory
        withdrawal rights, are in the{" "}
        <Link href="/refund-policy">refund policy</Link>.
      </LegalReviewNotice>

      <h2>The 30-day window</h2>
      <p>
        You can return an unused case within 30 days of delivery for a refund of the
        item price. The case must be in the condition you received it: no scratches,
        no marks, no signs of having been fitted to a phone. Please keep the
        original packaging where possible.
      </p>
      <p>
        Return shipping is paid by the customer unless the case arrived damaged,
        defective or incorrect. In those cases we cover the return and the
        replacement.
      </p>

      <h2>How to return</h2>
      <ol>
        <li>
          Email{" "}
          <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a> with
          your order number and reason. Include a photo if the case is damaged.
        </li>
        <li>
          We reply with the return address for your region and any instructions.
        </li>
        <li>
          Ship the case back in protective packaging. Use a tracked service — we
          cannot refund a parcel that never arrives.
        </li>
        <li>
          Once the case is received and inspected, the refund is issued to the
          original payment method.
        </li>
      </ol>

      <h2>Refund timing</h2>
      <p>
        Refunds are approved within two business days of inspection. The payment
        provider — Stripe for card payments, PayPal for PayPal — typically returns
        funds within 3–10 business days, though your bank may add its own processing
        time. Original shipping charges are refunded only when the return is due to
        our error or the law requires it.
      </p>

      <h2>Exchanges</h2>
      <p>
        Need a different device size or colourway? The fastest route is to return the
        unused case for a refund and place a new order, because each case is printed
        individually. If you are exchanging within the same design, email us and we
        will help you sort the sizing before you send anything back.
      </p>

      <h2>Damaged, defective or wrong item</h2>
      <p>
        Email us within 7 days of delivery with your order number and photos of the
        case, the issue and the outer packaging. We will arrange a replacement or
        refund at no cost. Please do not send a damaged case back before contacting
        us — we may not need it.
      </p>

      <h2>What cannot be returned</h2>
      <ul>
        <li>Cases that have been used, fitted or damaged after delivery.</li>
        <li>Personalised items, once production has started.</li>
        <li>Items returned after the 30-day window without prior agreement.</li>
      </ul>
      <p>
        This guide does not limit any statutory rights you have under the law of your
        country of residence. See the{" "}
        <Link href="/refund-policy">refund policy</Link> for the statutory withdrawal
        period and the exceptions.
      </p>

      <h2>Order changes and cancellations</h2>
      <p>
        Because production starts quickly, changes are only possible before the order
        enters production — usually within a few hours of checkout. Email us
        immediately with your order number and we will tell you honestly whether the
        change is still possible. Once printed, an order can only be handled through
        the returns process above.
      </p>

      <RelatedPolicies current="refunds" />
    </ContentPage>
  );
}
