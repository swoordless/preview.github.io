import type { Metadata } from "next";
import Link from "next/link";

import { CookieSettingsButton } from "@/components/consent/cookie-consent";
import {
  LegalReviewNotice,
  PolicyVersion,
  RelatedPolicies,
} from "@/components/legal/legal-ui";
import { ContentPage } from "@/components/storefront/content-page";
import { businessConfig } from "@/lib/config/business";
import { CONSENT_MAX_AGE_MS, CONSENT_STORAGE_KEY } from "@/lib/consent/types";
import { POLICY_LAST_UPDATED_BY_KEY } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: "Cookie policy",
  description:
    "Every cookie and local-storage key Foldren uses, what it is for, how long it lasts and how to change your choice.",
  alternates: { canonical: "/cookies" },
};

const MONTHS = Math.round(CONSENT_MAX_AGE_MS / (1000 * 60 * 60 * 24 * 30));

type StorageRow = {
  key: string;
  type: string;
  category: "Strictly necessary" | "Functional" | "Analytics" | "Marketing";
  purpose: string;
  duration: string;
  /** Provider that sets it, for third-party storage. */
  setBy: string;
};

const STORAGE: StorageRow[] = [
  {
    key: "forma:cart:v1",
    type: "Local storage",
    category: "Strictly necessary",
    purpose:
      "Remembers the items, colourways and device models in your cart between visits and tabs.",
    duration: "Until you clear it or complete checkout",
    setBy: "Foldren",
  },
  {
    key: "forma_session",
    type: "Cookie (httpOnly)",
    category: "Strictly necessary",
    purpose:
      "Keeps you signed in. Holds a random token that is checked against a hashed value in our database.",
    duration: "30 days, or until you sign out",
    setBy: "Foldren",
  },
  {
    key: "forma_oauth_google",
    type: "Cookie (httpOnly)",
    category: "Strictly necessary",
    purpose:
      "Used only during Google sign-in to keep the request and its one-time verification value together. Deleted when sign-in finishes or expires.",
    duration: "10 minutes",
    setBy: "Foldren",
  },
  {
    key: CONSENT_STORAGE_KEY,
    type: "Local storage",
    category: "Strictly necessary",
    purpose:
      "Stores your cookie choice, including which categories you allowed and when you decided.",
    duration: `${MONTHS} months, then we ask again`,
    setBy: "Foldren",
  },
  {
    key: "foldren_consent",
    type: "Cookie (first-party)",
    category: "Strictly necessary",
    purpose:
      "A mirror of the cookie choice above so server-rendered pages can respect it.",
    duration: `${MONTHS} months`,
    setBy: "Foldren",
  },
  {
    key: "foldren:analytics:purchases",
    type: "Session storage",
    category: "Strictly necessary",
    purpose:
      "Remembers which order numbers have already been reported, so a reload does not count a purchase twice. No personal data.",
    duration: "Until the tab closes",
    setBy: "Foldren",
  },
  {
    key: "Vercel Web Analytics",
    type: "Third-party script and requests",
    category: "Analytics",
    purpose:
      "Aggregate page views and the shopping events listed below. Used only after you allow analytics.",
    duration: "Per Vercel's retention for the plan; not profiled to you",
    setBy: "Vercel",
  },
  {
    key: "Vercel Speed Insights",
    type: "Third-party script and requests",
    category: "Analytics",
    purpose:
      "Core Web Vitals and page-load performance, used only after you allow analytics.",
    duration: "Per Vercel's retention for the plan",
    setBy: "Vercel",
  },
];

const EVENTS = [
  "A product page was viewed, with the product reference and price.",
  "An item was added to or removed from the cart, with quantity and price.",
  "Checkout was started, with item count and subtotal.",
  "A purchase completed, with the order reference, value and item count.",
  "A search was used, with the length of the query only - never the text.",
];

function CategoryPill({ category }: { category: StorageRow["category"] }) {
  const tone =
    category === "Strictly necessary"
      ? "bg-ink text-white"
      : "bg-secondary text-ink";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-medium tracking-[0.04em] uppercase ${tone}`}
    >
      {category === "Strictly necessary" ? "Necessary" : category}
    </span>
  );
}

export default function CookiesPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Cookies, honestly listed."
      description="A full inventory of what this store keeps in your browser, why, and for how long. Optional storage is off until you allow it, and the choice is yours to change."
      meta={`Last updated ${POLICY_LAST_UPDATED_BY_KEY.cookies}`}
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">Your choice</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Change which optional categories may run. Strictly necessary storage
            stays on because the store cannot work without it.
          </p>
          <div className="mt-4">
            <CookieSettingsButton className="focus-ring inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90" />
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              If your browser blocks storage, optional categories stay off and the
              cart will not persist between pages.
            </p>
          </div>
        </>
      }
    >
      <LegalReviewNotice>
        This policy describes storage that is actually implemented in the store
        today. It is a working draft for legal review, not a statement of
        certification. Adding a new provider or key requires updating this page and
        the policy version before it ships.
      </LegalReviewNotice>

      <h2>What counts as storage</h2>
      <p>
        Cookies are small files a site stores in your browser and sends with
        requests. Local storage and session storage hold data without sending it
        automatically. This policy covers all three, because they raise the same
        question: what is kept on your device, and did you agree to it?
      </p>

      <h2>How consent works here</h2>
      <ul>
        <li>
          <strong>Nothing optional runs before you choose.</strong> On a first
          visit the banner offers &ldquo;Accept all&rdquo;, &ldquo;Reject
          optional&rdquo; and &ldquo;Customise preferences&rdquo;. The two choices
          are equally easy to reach.
        </li>
        <li>
          <strong>The choice is recorded.</strong> We keep the categories you
          allowed, the action you took, the policy version you saw and a timestamp
          — in your browser. No profile is built from it.
        </li>
        <li>
          <strong>Rejecting is not punished.</strong> The store, cart, account and
          checkout work identically with every optional category off.
        </li>
        <li>
          <strong>Withdrawal is immediate for events.</strong> Changing your choice
          stops new measurement straight away. Scripts already loaded are removed by
          reloading the page, which the store does for you when you withdraw.
        </li>
        <li>
          <strong>We ask again after {MONTHS} months</strong> or when this policy
          changes materially, so an old choice cannot authorise new processing.
        </li>
      </ul>

      <h2>What is stored</h2>
      <div className="not-prose my-6 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
          <caption className="sr-only">
            Cookies and storage keys used by the store
          </caption>
          <thead className="bg-paper text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Name
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Category
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Purpose
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Duration
              </th>
            </tr>
          </thead>
          <tbody>
            {STORAGE.map((row) => (
              <tr key={row.key} className="border-t border-line align-top">
                <th scope="row" className="px-4 py-4 font-mono text-xs font-medium text-ink">
                  {row.key}
                  <span className="mt-1 block font-sans text-[0.6875rem] font-normal text-muted-foreground">
                    {row.type} · set by {row.setBy}
                  </span>
                </th>
                <td className="px-4 py-4">
                  <CategoryPill category={row.category} />
                </td>
                <td className="max-w-[22rem] px-4 py-4 text-muted-foreground">
                  {row.purpose}
                </td>
                <td className="px-4 py-4 text-muted-foreground">{row.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>If you allow analytics, these events are sent</h3>
      <ul>
        {EVENTS.map((event) => (
          <li key={event}>{event}</li>
        ))}
      </ul>
      <p>
        There is no field for a name, email address, street address, phone number
        or the text of a search. Request URLs are stripped of query strings and
        fragments before they leave the page. No advertising or cross-site
        tracking is used, and the marketing category is currently unused.
      </p>

      <h2>What we do not use</h2>
      <ul>
        <li>Advertising, retargeting or conversion pixels.</li>
        <li>Social media trackers or embedded video players.</li>
        <li>Session recording, heatmaps or cross-device fingerprinting.</li>
        <li>Analytics that build a profile of an individual visitor.</li>
      </ul>

      <h2>Third parties</h2>
      <p>
        Vercel is our hosting provider and is the only optional third party for
        aggregate analytics and performance measurement. It receives the request
        that delivers the page and the events listed above, and is bound by its
        data processing terms.
      </p>
      <p>
        Google is the identity provider for the optional &ldquo;Continue with
        Google&rdquo; button. Choosing it takes you to Google, which returns your
        name, email address, verified-email flag and Google account identifier so
        we can create or recognise your account. We do not use Google Analytics,
        advertising cookies or Google sign-in on pages where you do not choose it.
        Payment pages are provided by Stripe and PayPal under their own privacy
        notices; their fraud-prevention storage is necessary to take a payment
        securely.
      </p>

      <h2>Managing storage yourself</h2>
      <p>
        Every major browser lets you view, block or delete cookies and site data.
        Blocking strictly necessary storage will not stop you reading the store, but
        the cart will not persist between pages and you will not stay signed in. Our{" "}
        <Link href="/cookies">cookie settings</Link> are the supported way to change
        optional categories without breaking the essentials.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about this policy can go to{" "}
        <a href={`mailto:${businessConfig.email}`}>{businessConfig.email}</a>. For
        personal data more broadly, see the{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>

      <PolicyVersion policy="cookies" />
      <RelatedPolicies current="cookies" />
    </ContentPage>
  );
}
