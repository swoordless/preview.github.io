import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import {
  LegalReviewNotice,
  PolicyVersion,
  RelatedPolicies,
} from "@/components/legal/legal-ui";
import { LegalPlaceholder } from "@/components/storefront/business-details";
import { ContentPage } from "@/components/storefront/content-page";
import { siteConfig } from "@/lib/config/site";
import { POLICY_LAST_UPDATED } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: "Refund policy",
  description:
    "Your rights to cancel, return or refund a Foldren order, including statutory withdrawal rights and how made-to-order cases are handled.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Refunds and cancellation."
      description="What you can cancel, what you can return, how long it takes and which rights you keep by law. The operational step-by-step guide lives on the returns page."
      meta={`Last updated ${POLICY_LAST_UPDATED}`}
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">Start here</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Email the order number and what went wrong. A photo helps for damage.
          </p>
          <a
            href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Refund or cancellation request")}`}
            className="focus-ring mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground no-underline transition-colors hover:bg-primary/90"
          >
            Email a request
            <ArrowUpRight className="size-3.5" />
          </a>
          <div className="mt-5 border-t border-line pt-4">
            <Link
              href="/returns"
              className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-medium text-ink no-underline"
            >
              Step-by-step returns guide
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </>
      }
    >
      <LegalReviewNotice>
        This refund policy is a draft for review. Statutory withdrawal periods and
        the treatment of made-to-order goods differ between the EU, the UK, the US
        and Morocco, and the paragraphs marked as placeholders need counsel&rsquo;s
        confirmation before launch.
      </LegalReviewNotice>

      <h2>Summary</h2>
      <ul>
        <li>
          <strong>Before production:</strong> cancel for a full refund. Production
          usually starts within hours, so ask immediately.
        </li>
        <li>
          <strong>Within 30 days of delivery:</strong> return an unused case for a
          refund of the item price.
        </li>
        <li>
          <strong>Damaged, defective or wrong item:</strong> tell us within 7 days
          of delivery and we cover the replacement or refund, including return
          shipping.
        </li>
        <li>
          <strong>Nothing here reduces rights you have by law</strong>, including
          statutory withdrawal and remedies for faulty goods.
        </li>
      </ul>

      <h2>Your statutory right to withdraw (EU, UK and similar)</h2>
      <p>
        If you are a consumer in the EU or UK, you generally have 14 days from
        delivery to withdraw from a distance sale without giving a reason, and a
        further 14 days to return the goods. We apply the same 14-day period to
        customers in jurisdictions with an equivalent right. To withdraw, email{" "}
        <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a> with
        your order number and a clear statement that you are cancelling — a
        one-line message is enough. We will confirm receipt and tell you where to
        send the case.
      </p>
      <p>
        We refund the item price and the standard delivery cost within 14 days of
        receiving the returned goods, or of proof that you sent them, whichever is
        earlier. You pay the cost of returning the goods unless they were faulty.
        You are only liable for diminished value caused by handling beyond what is
        necessary to establish the nature and characteristics of the case.
      </p>
      <p>
        Made-to-order is not the same as made-to-measure. Our cases are printed
        from a standard catalogue design after you order; they are not cut to your
        individual specifications. We therefore do not rely on the
        &ldquo;goods made to the consumer&rsquo;s specifications&rdquo; exemption
        unless counsel confirms it applies to a specific personalised product.
        Personalised products, if offered, will be identified as such before
        checkout.
      </p>

      <h2>Our 30-day return policy</h2>
      <p>
        Independently of the statutory period, you may return an unused case within
        30 days of delivery for a refund of the item price. &ldquo;Unused&rdquo;
        means the case has not been fitted to a phone, scratched, marked or
        damaged, and is ideally in its original packaging. This policy is more
        generous than the law requires; it does not replace your statutory rights.
      </p>

      <h2>Cancellation before production</h2>
      <p>
        Orders enter production quickly because each case is printed individually.
        If you email before production starts, we cancel and refund in full. If
        production has started, the return policy above applies instead. We will
        tell you which situation you are in rather than guessing.
      </p>

      <h2>Damaged, defective or incorrect items</h2>
      <p>
        Tell us within 7 days of delivery with your order number and photographs of
        the case, the issue and the outer packaging. We arrange a replacement or a
        full refund, including any return shipping, at no cost to you. Please do not
        send a damaged case back before contacting us: we may not need it, and we do
        not want you to pay postage unnecessarily.
      </p>
      <p>
        Where goods are faulty, you also have statutory remedies that last longer
        than 30 days. Those rights are unaffected by this policy.
      </p>

      <h2>What we cannot refund</h2>
      <ul>
        <li>
          Cases that have been used, fitted, altered or damaged after delivery,
          except where the damage is our fault or a manufacturing defect.
        </li>
        <li>
          Personalised items once production has started, where the
          personalisation was supplied by you — this will be stated at checkout
          before you pay.
        </li>
        <li>
          Returns sent after the applicable period without prior agreement.
        </li>
        <li>
          Import duties and taxes charged by your own customs authority, which we
          neither collect nor control.
        </li>
      </ul>

      <h2>How refunds are paid</h2>
      <p>
        Refunds go back to the original payment method: the card used through
        Stripe, or the PayPal account used. We approve a refund within two business
        days of approving the return, and the provider typically takes 3&ndash;10
        business days to show it. Your bank may add its own processing time. We
        cannot refund to a different card or account, because that is a common fraud
        route.
      </p>
      <p>
        Original shipping is refunded when the return is due to our error, when the
        item is faulty, or where the law requires it. Otherwise it is not refunded.
      </p>

      <h2>United States</h2>
      <p>
        Our 30-day return policy applies to US orders. It is a voluntary policy in
        addition to any rights you have under applicable state law, including
        implied warranty rights that cannot be waived. Nothing here asks you to
        waive those rights.
      </p>

      <h2>Morocco</h2>
      <p>
        For orders delivered in Morocco, the consumer-protection rules of Law
        31-08 apply alongside this policy. The return address and any local
        formalities are{" "}
        <LegalPlaceholder label="Moroccan return process — to be confirmed" />.
      </p>

      <h2>If we cancel your order</h2>
      <p>
        We may cancel if the device variant is unsupported, the item is unavailable,
        the price was listed in error, or we suspect fraud. If we cancel after
        payment, we refund the full amount, including shipping, to the original
        payment method.
      </p>

      <h2>How to contact us</h2>
      <p>
        Email{" "}
        <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a> with
        your order number. If you are not satisfied with our response, you may
        complain to the consumer authority in your country of residence; your right
        to do so is not affected by this policy.
      </p>

      <PolicyVersion policy="refunds" />
      <RelatedPolicies current="refunds" />
    </ContentPage>
  );
}
