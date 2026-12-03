import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import {
  LegalReviewNotice,
  RelatedPolicies,
} from "@/components/legal/legal-ui";
import { BusinessDetails } from "@/components/storefront/business-details";
import { ContentPage } from "@/components/storefront/content-page";
import { businessConfig } from "@/lib/config/business";
import { POLICY_LAST_UPDATED } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: "Your data requests",
  description:
    "How to ask Foldren for a copy of your data, correct it, delete your account or object to processing, and what happens next.",
  alternates: { canonical: "/data-requests" },
};

const SUBJECT = "Data request";

const BODY = [
  "Hello Foldren,",
  "",
  "I would like to make a data request.",
  "",
  "Request type (delete one): access / correction / deletion / portability / objection / marketing opt-out / account closure",
  "Account email:",
  "Order number (if relevant):",
  "",
  "Please tell me if you need anything else to verify this request.",
  "",
  "Thank you,",
].join("\n");

const MAILTO = `mailto:${businessConfig.email}?subject=${encodeURIComponent(
  SUBJECT,
)}&body=${encodeURIComponent(BODY)}`;

export default function DataRequestsPage() {
  return (
    <ContentPage
      eyebrow="Privacy"
      title="Ask us about your data."
      description="One page for every privacy request: a copy, a correction, deletion, portability, an objection, or simply stopping marketing email. No account required to ask."
      meta={`Last updated ${POLICY_LAST_UPDATED}`}
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">Send a request</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            The button opens your email app with the details we need already
            filled in. You can also write to us directly.
          </p>
          <a
            href={MAILTO}
            className="focus-ring mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground no-underline transition-colors hover:bg-primary/90"
          >
            Start a request
            <ArrowUpRight className="size-3.5" />
          </a>
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              We do not ask for ID by default. We may ask a follow-up question if
              we cannot tell whether the request comes from the account holder.
            </p>
          </div>
        </>
      }
    >
      <LegalReviewNotice>
        This page describes the process the store can actually support today. It
        is not a certification, and the response deadlines below are the statutory
        maxima of the laws named, not a promise that every request is identical in
        every country.
      </LegalReviewNotice>

      <h2>What you can ask for</h2>
      <ul>
        <li>
          <strong>Access:</strong> a copy of the personal data we hold about you,
          with an explanation of why we hold it.
        </li>
        <li>
          <strong>Correction:</strong> fix an inaccurate name, address or email.
          You can also update account details yourself when signed in.
        </li>
        <li>
          <strong>Deletion:</strong> close your account and delete data we do not
          have to keep. Order and tax records may be retained for the period the law
          requires; we will tell you what is kept and why.
        </li>
        <li>
          <strong>Portability:</strong> a machine-readable export of the data you
          provided, where the law provides that right.
        </li>
        <li>
          <strong>Objection or restriction:</strong> ask us to stop or limit a
          particular use, including direct marketing. Marketing stops immediately.
        </li>
        <li>
          <strong>Withdraw consent:</strong> for analytics or marketing at any time.
          Analytics can be switched off in{" "}
          <Link href="/cookies">cookie settings</Link> without emailing us.
        </li>
      </ul>

      <h2>How to make a request</h2>
      <ol>
        <li>
          Email{" "}
          <a href={`mailto:${businessConfig.email}`}>{businessConfig.email}</a> from
          the address on the account, or include the order number if you checked out
          as a guest.
        </li>
        <li>
          Tell us which right you are using. &ldquo;Please delete my account&rdquo;
          is enough; you do not need to quote a statute.
        </li>
        <li>
          If we cannot verify that the request comes from you, we may ask one
          clarifying question or for one matching order reference. We will not ask
          for a passport or full card number for an ordinary request.
        </li>
        <li>
          We acknowledge the request, then respond within the deadline that applies
          to you — normally one month under the GDPR and UK GDPR, 45 days under the
          CCPA/CPRA, and the period set by Law 09-08 in Morocco. If a request is
          genuinely complex we may extend once, and we will tell you before the
          original deadline.
        </li>
      </ol>

      <h2>What happens next</h2>
      <p>
        Most requests are handled within a few business days. Deletion removes the
        account record, session records and marketing subscription. Order records
        needed for accounting, tax or an open dispute are kept, with access
        restricted, until the retention period ends; after that they are deleted or
        anonymised. Where data has already been passed to a payment provider or
        carrier, we will explain what they hold and how to contact them, because
        they are separate controllers for some of their processing.
      </p>

      <h2>Authorised agents</h2>
      <p>
        You may use an agent to make a request on your behalf. We may ask for
        written permission signed by you and, where necessary, verification that the
        agent is authorised. This protects your data from someone impersonating you.
      </p>

      <h2>If we refuse</h2>
      <p>
        We will explain the reason in writing, including any legal exemption we rely
        on. You may then complain to a supervisory authority — the CNDP in Morocco,
        or the data protection authority in your country of residence in the EEA or
        UK — without affecting any other legal remedy.
      </p>

      <h2>Who to contact</h2>
      <BusinessDetails compact />
      <p>
        This page is about personal data. For order, delivery or refund questions,
        see <Link href="/contact">contact</Link> or the{" "}
        <Link href="/refund-policy">refund policy</Link>.
      </p>

      <RelatedPolicies current="privacy" />
    </ContentPage>
  );
}
