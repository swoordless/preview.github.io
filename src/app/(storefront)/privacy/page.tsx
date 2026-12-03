import type { Metadata } from "next";
import Link from "next/link";

import {
  LegalReviewNotice,
  PolicyVersion,
  RelatedPolicies,
} from "@/components/legal/legal-ui";
import { BusinessDetails, LegalPlaceholder } from "@/components/storefront/business-details";
import { ContentPage } from "@/components/storefront/content-page";
import { businessConfig } from "@/lib/config/business";
import { POLICY_LAST_UPDATED_BY_KEY } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "What Foldren collects, why, who processes it, how long it is kept and how to exercise your privacy rights.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Privacy, in plain language."
      description="We collect the minimum needed to print, ship and support an order. This page explains what that means in practice, what is optional, and how to get a copy or ask us to delete it."
      meta={`Last updated ${POLICY_LAST_UPDATED_BY_KEY.privacy}`}
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">Privacy contact</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Questions about your data, or a request to access, correct or delete
            it:
          </p>
          <a
            href={`mailto:${businessConfig.email}?subject=${encodeURIComponent("Privacy request")}`}
            className="focus-ring mt-3 block text-sm font-medium text-ink no-underline transition-colors hover:text-brand"
          >
            {businessConfig.email}
          </a>
          <div className="mt-5 border-t border-line pt-4">
            <Link
              href="/data-requests"
              className="focus-ring inline-flex min-h-11 items-center rounded-sm text-xs font-medium text-ink underline underline-offset-4"
            >
              How to make a data request
            </Link>
          </div>
        </>
      }
    >
      <LegalReviewNotice />

      <h2>Who we are</h2>
      <p>
        {businessConfig.storeName} sells phone cases through this storefront. The
        legal entity responsible for your personal data (the &ldquo;controller&rdquo;)
        is:
      </p>
      <BusinessDetails compact />
      <p>
        Where this policy says &ldquo;we&rdquo; or &ldquo;us&rdquo;, it means that
        entity. Where it says &ldquo;you&rdquo;, it means the person using the
        store or placing an order.
      </p>

      <h2>What we collect</h2>
      <p>
        Only what a specific task needs. We do not buy contact lists, and we do not
        build advertising profiles.
      </p>

      <h3>When you create an account</h3>
      <ul>
        <li>
          <strong>Name and email address.</strong> Used to sign you in, greet you
          and send order and account messages. Required for an account.
        </li>
        <li>
          <strong>Password.</strong> Stored only as a salted scrypt hash. We never
          store the password itself and cannot read it. Google accounts do not
          have a Foldren password.
        </li>
        <li>
          <strong>Google sign-in.</strong> If you choose &ldquo;Continue with
          Google&rdquo;, Google sends us your name, email address, a verified-email
          flag and your Google account identifier. We store those account details
          and the terms version you accepted; we never receive your Google
          password.
        </li>
        <li>
          <strong>Consent records.</strong> The version of the terms you accepted
          and the time you accepted it; separately, whether you opted into
          marketing email and when.
        </li>
      </ul>

      <h3>When you order</h3>
      <ul>
        <li>
          <strong>Order details:</strong> recipient name, email address, shipping
          address, optional company name, optional phone number, the items,
          colourways and device models ordered, and the amount paid.
        </li>
        <li>
          <strong>Payment records:</strong> the payment provider, a transaction or
          payment-intent identifier, status and timestamps. Card and bank details
          go directly to the payment provider; they never reach our servers.
        </li>
      </ul>

      <h3>When you contact us</h3>
      <ul>
        <li>
          <strong>Support messages:</strong> your email address and whatever you
          choose to include, including attachments.
        </li>
      </ul>

      <h3>When you browse</h3>
      <ul>
        <li>
          <strong>Essential storage:</strong> your cart and session, kept in your
          browser or as a first-party cookie. See the{" "}
          <Link href="/cookies">cookie policy</Link>.
        </li>
        <li>
          <strong>Aggregate measurement, only with permission:</strong> page views
          and shopping events (for example &ldquo;a case was added to a
          cart&rdquo;). Nothing is collected until you allow the analytics
          category, and the event vocabulary has no field for an email, name,
          address, phone number or free-text search query.
        </li>
        <li>
          <strong>Server logs:</strong> IP address, browser type, requested page
          and timestamp, generated by our hosting provider for security and
          reliability.
        </li>
      </ul>

      <h3>What we do not collect</h3>
      <ul>
        <li>Full card numbers, CVV codes or bank credentials.</li>
        <li>Precise location, contacts, photos or device files.</li>
        <li>
          Special-category data such as health, religion, ethnicity or political
          opinions.
        </li>
        <li>Data about children. See &ldquo;Children&rdquo; below.</li>
      </ul>

      <h2>Why we use it, and on what basis</h2>
      <p>
        Where the GDPR or UK GDPR applies, each purpose rests on one legal basis.
        &ldquo;Contract&rdquo; means we need the data to do what you asked us to
        do; &ldquo;legal obligation&rdquo; means a law requires it;
        &ldquo;consent&rdquo; means you chose it and can take it back.
      </p>
      <div className="not-prose my-6 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">
            Purposes of processing and their legal bases
          </caption>
          <thead className="bg-paper text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Purpose
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Data
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Legal basis
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              [
                "Create and run your account",
                "Name, email, password hash or Google account identifier",
                "Contract",
              ],
              [
                "Take payment and prevent payment fraud",
                "Order details, payment identifiers, IP address",
                "Contract; legitimate interests",
              ],
              [
                "Print and deliver your order",
                "Name, address, phone if required, order details",
                "Contract",
              ],
              [
                "Handle returns, refunds and support",
                "Order details, correspondence",
                "Contract; legal obligation",
              ],
              [
                "Keep accounting and tax records",
                "Order and payment records",
                "Legal obligation",
              ],
              ["Send marketing email", "Email address, consent record", "Consent"],
              [
                "Measure aggregate site usage",
                "Page views, shopping events",
                "Consent",
              ],
              [
                "Secure the store and stop abuse",
                "IP address, request metadata",
                "Legitimate interests",
              ],
            ].map(([purpose, data, basis]) => (
              <tr key={purpose} className="border-t border-line align-top">
                <th scope="row" className="px-4 py-3 font-medium text-ink">
                  {purpose}
                </th>
                <td className="px-4 py-3 text-muted-foreground">{data}</td>
                <td className="px-4 py-3 text-muted-foreground">{basis}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        We do not use your data for automated decisions that produce legal or
        similarly significant effects. We do not sell personal data, and we do not
        share it for cross-context behavioural advertising.
      </p>

      <h2>Who processes it</h2>
      <p>
        We use a small number of service providers. Each receives only what its
        task needs, under a contract that restricts it to our instructions.
      </p>
      <div className="not-prose my-6 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">
            Service providers and what they process
          </caption>
          <thead className="bg-paper text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Provider
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Purpose
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Data
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              [
                "Stripe",
                "Card payment processing and fraud checks",
                "Name, email, billing details, payment identifiers",
              ],
              [
                "PayPal",
                "PayPal payment processing",
                "Name, email, shipping address, payment identifiers",
              ],
              [
                "Google",
                "Optional Google sign-in and verified-email confirmation",
                "Name, email address, verified-email flag, Google account identifier",
              ],
              [
                "Vercel",
                "Hosting, delivery, aggregate analytics when permitted",
                "Request metadata, IP address, page views",
              ],
              [
                "MongoDB Atlas",
                "Database hosting for accounts and orders",
                "Account and order records",
              ],
              [
                "Print production partner",
                "Printing and carrier handover",
                "Recipient name, shipping address, order artwork",
              ],
              [
                "Email delivery provider",
                "Transactional and newsletter email",
                "Name, email address, message metadata",
              ],
            ].map(([provider, purpose, data]) => (
              <tr key={provider} className="border-t border-line align-top">
                <th scope="row" className="px-4 py-3 font-medium text-ink">
                  {provider}
                </th>
                <td className="px-4 py-3 text-muted-foreground">{purpose}</td>
                <td className="px-4 py-3 text-muted-foreground">{data}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        The production partner and email provider are not yet named here because
        the contracts are not finalised. Their names will be published before the
        store accepts live orders. Current contracts:{" "}
        <LegalPlaceholder label="Production partner and email provider — to be confirmed" />
        .
      </p>
      <p>
        We may also disclose data where a law, court order or regulator requires
        it, or to protect our rights or someone&rsquo;s safety. If the business is
        sold or merged, customer data may transfer as part of that transaction;
        this policy would continue to apply until updated.
      </p>

      <h2>International transfers</h2>
      <p>
        We are established in{" "}
        {businessConfig.country ?? <LegalPlaceholder label="country" />}, and our
        providers operate in several countries, including the United States. Where
        data leaves the EEA, the UK or Switzerland, transfers rely on an adequacy
        decision or the provider&rsquo;s standard contractual clauses and
        supplementary measures. You can ask us for the relevant safeguard by
        emailing the address above.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>
          <strong>Account data:</strong> while the account is open, then deleted or
          anonymised after a short grace period, unless we must keep it for an
          unresolved dispute.
        </li>
        <li>
          <strong>Order and tax records:</strong> for the period required by
          accounting and tax law in the country of establishment —{" "}
          <LegalPlaceholder label="retention period — to be confirmed with an accountant" />
          .
        </li>
        <li>
          <strong>Support messages:</strong> up to{" "}
          <LegalPlaceholder label="retention period — owner to confirm" /> after the
          matter is closed.
        </li>
        <li>
          <strong>Newsletter subscription:</strong> until you unsubscribe, plus a
          short suppression record so we do not email you again by mistake.
        </li>
        <li>
          <strong>Consent records:</strong> kept for as long as we rely on the
          consent, and afterwards only as evidence that it was given or withdrawn.
        </li>
        <li>
          <strong>Server logs:</strong> a short operational period set by the
          hosting provider; not used to build profiles.
        </li>
      </ul>

      <h2>Your rights</h2>
      <p>
        Depending on where you live, you may have some or all of the following
        rights:
      </p>
      <ul>
        <li>To know whether we hold data about you, and to receive a copy.</li>
        <li>To have inaccurate data corrected.</li>
        <li>To have data deleted, where no legal duty requires us to keep it.</li>
        <li>To restrict or object to processing, including direct marketing.</li>
        <li>To receive your data in a portable, machine-readable format.</li>
        <li>To withdraw consent at any time, without affecting past processing.</li>
        <li>
          To complain to a supervisory authority (see &ldquo;Complaints&rdquo;).
        </li>
      </ul>
      <p>
        Email{" "}
        <a href={`mailto:${businessConfig.email}`}>{businessConfig.email}</a> or
        follow the steps on the{" "}
        <Link href="/data-requests">data requests page</Link>. We may ask for
        information to verify that the request comes from you, and we will respond
        within the deadline the applicable law sets. You will not be charged for a
        normal request.
      </p>

      <h2>Morocco: Law 09-08</h2>
      <p>
        If you are in Morocco, processing of personal data is governed by Law
        09-08 and supervised by the Commission Nationale de contrôle de la
        protection des Données Personnelles (CNDP). You may ask us for access,
        correction or deletion, object to processing, or lodge a complaint with the
        CNDP. The registration formalities that apply to the controller are{" "}
        <LegalPlaceholder label="CNDP formalities — to be confirmed by local counsel" />
        .
      </p>

      <h2>California: CCPA/CPRA</h2>
      <p>
        If you are a California resident and the CCPA applies to us, you have the
        right to know what personal information we collect, to request deletion or
        correction, to opt out of sale or sharing, to limit use of sensitive
        personal information, and not to be discriminated against for exercising
        those rights. We do not sell personal information and do not share it for
        cross-context behavioural advertising, so there is no sale or sharing to
        opt out of. To make a request, use the{" "}
        <Link href="/data-requests">data requests page</Link>.
      </p>

      <h2>Security</h2>
      <p>
        Passwords are hashed with scrypt, sessions are httpOnly cookies with hashed
        tokens, payment card data is handled only by the payment provider, and
        administrative access is restricted. No system is perfectly secure; if a
        breach affects your rights, we will notify you and any regulator as
        required by law.
      </p>

      <h2>Cookies and local storage</h2>
      <p>
        Essential storage keeps the cart and sign-in working. Optional categories
        are off until you allow them, and you can change or withdraw that choice
        from &ldquo;Cookie settings&rdquo; in the footer. Full detail, including
        the exact keys and lifetimes, is in the{" "}
        <Link href="/cookies">cookie policy</Link>.
      </p>

      <h2>Children</h2>
      <p>
        The store is not directed at children under 16. We do not knowingly collect
        their personal data. If you believe a child has provided data, contact us
        and we will delete it.
      </p>

      <h2>Complaints</h2>
      <p>
        Please contact us first so we can try to fix the problem. You also have the
        right to complain to your local data protection authority — in Morocco, the
        CNDP; in the EU or UK, the authority where you live or work. The
        supervisory authority for the controller&rsquo;s establishment is{" "}
        <LegalPlaceholder label="lead supervisory authority — to be confirmed" />
        .
      </p>

      <h2>Changes</h2>
      <p>
        We update this policy when our practice changes. The version and date at
        the bottom of the page change with it, and a material change is announced on
        the storefront. A consent you gave stays tied to the version you saw.
      </p>

      <PolicyVersion policy="privacy" />
      <RelatedPolicies current="privacy" />
    </ContentPage>
  );
}
