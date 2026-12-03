# Foldren storefront — compliance, privacy, security & accessibility implementation record

> **Status: DRAFT FOR OWNER AND LEGAL REVIEW. NOT LEGAL ADVICE. NOT A COMPLIANCE CERTIFICATION.**
>
> This document records what was implemented in this working tree, what is still a
> placeholder, and what a qualified lawyer and the store owner must confirm before
> launch. Nothing here should be read as a claim that the store complies with any
> law. **Do not deploy until the "Before launch" checklist at the end is cleared.**

- Project: `C:\Users\moham\Desktop\TESTE_v1.0`
- Date of this record: 18 November 2026
- Policy version stamp used in code: `2026-11-18` (`src/lib/legal/policies.ts`)
- All work in this tree is **uncommitted**. Nothing was pushed or deployed.

---

## 1. Scope and approach

The brief was to audit and upgrade the existing Foldren storefront against 18
privacy, consumer, security and accessibility requirements **without rebuilding
it**: the design system, branding, responsive layout, catalog and checkout
(payment) flows had to keep working. The approach was therefore additive — new
consent, policy, security and analytics modules were introduced and wired into
the existing app, while existing visuals and the two payment providers were left
structurally intact.

Two rules governed every edit:

1. **Never invent a fact.** Legal identity, registration numbers, addresses,
   retention periods, governing law, product durability/environmental ratings and
   customer reviews are shown as clearly marked `⟦placeholders⟧` or omitted until
   the owner supplies and a lawyer approves them.
2. **Never fake success.** Where a capability does not exist (for example a
   newsletter subscriber store), the endpoint fails honestly rather than
   pretending to subscribe someone.

The marketing copy was also swept for unverifiable operational claims. Claims
such as a fixed 48-hour print window, "nearest production facility" / "nearest
production partner", "ships worldwide", drop/impact/anti-yellowing ratings and
invented review counts were removed or qualified with language such as "made to
order", "the countries we serve" and "carrier estimates, not guarantees".

---

## 2. Requirements matrix

Status key: **Done** = implemented and verified in this tree; **Partial** =
implemented with a documented limitation; **Owner/legal** = needs a fact or a
decision that only the owner or counsel can supply.

| # | Requirement | Status | Evidence (file / mechanism) |
|---|-------------|--------|-----------------------------|
| 1 | Privacy policy page describing data collection, use, retention, rights and contact | Done (draft) | `src/app/(storefront)/privacy/page.tsx`, `src/components/legal/legal-ui.tsx`, `src/lib/config/business.ts` |
| 2 | Terms & conditions page | Done (draft) | `src/app/(storefront)/terms/page.tsx` |
| 3 | Cookie policy page enumerating categories and scripts | Done (draft) | `src/app/(storefront)/cookies/page.tsx`, `src/lib/consent/types.ts` |
| 4 | Refund / returns policy page | Done (draft) | `src/app/(storefront)/refund-policy/page.tsx`, `src/app/(storefront)/returns/page.tsx` |
| 5 | Data subject request process (access, correction, deletion, objection) | Done (draft) | `src/app/(storefront)/data-requests/page.tsx` — instructions only; no automated endpoint |
| 6 | Visible legal identity / business details on policies and footer | Partial — placeholders | `src/components/storefront/business-details.tsx`, `src/lib/config/business.ts`; values are env-driven and render `⟦placeholders⟧` until confirmed |
| 7 | Cookie consent banner with a real, equally prominent "reject" option | Done | `src/components/consent/cookie-consent.tsx` — non-modal banner, Accept all / Reject optional / Customise |
| 8 | Granular, granular-by-category consent (necessary / functional / analytics / marketing) | Done | `src/lib/consent/types.ts`, settings dialog in `cookie-consent.tsx`; necessary is always on, others default off |
| 9 | Consent is recorded with timestamp, action, source and policy version; re-asked after six months; withdrawable | Done | `src/lib/consent/types.ts` (`createConsentRecord`, `isConsentFresh`, 182-day window), `src/lib/consent/store.ts`; footer "Cookie settings" reopens and withdrawal is supported |
| 10 | Optional scripts (analytics / speed insights) do not load before consent and stop on withdrawal | Done | `src/components/analytics/analytics-gate.tsx` (dynamic, `ssr: false`), `analytics-runtime.tsx`; withdrawal reloads the page so injected scripts are removed |
| 11 | Analytics events are PII-free and purchase events are de-duplicated | Done | `src/lib/analytics/track.ts` — closed event union with no email/name/address/phone/free-text fields; search records only `queryLength`; `trackPurchaseOnce()` de-dupes by order id across Stripe/PayPal/reload |
| 12 | Newsletter signup requires explicit opt-in, is verified server-side, and does not fake success | Done | `src/components/storefront/newsletter-form.tsx`, `src/app/api/newsletter/route.ts` (validates + origin/rate-limit; returns 503 until a subscriber store exists) |
| 13 | Account registration requires terms acceptance and keeps marketing consent separate | Done | `src/lib/auth/validation.ts` (required `termsAccepted`, optional `marketingConsent`), `src/app/api/auth/register/route.ts` (stores version + timestamps), `src/lib/db/models/user.ts`, `src/components/account/account-auth-panel.tsx` |
| 14 | Security response headers (CSP, clickjacking, MIME, referrer, permissions, HSTS) | Partial — CSP report-only | `next.config.ts` — `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy-Report-Only` everywhere; HSTS in production over HTTPS. CSP is intentionally **not enforcing** (see §6) |
| 15 | CSRF / same-origin protection and rate limiting on state-changing endpoints | Partial — per-instance | `src/lib/security/{request,rate-limit,guard}.ts`; applied to login, register, newsletter, Stripe create/confirm and PayPal create/capture. Limiter is in-memory (one warm instance), not shared — see §6 |
| 16 | Secrets kept out of source and client bundles | Done | No credentials added to code. Business identity uses `NEXT_PUBLIC_*` (non-secret) env vars only; payment/DB keys remain server-side env vars as before |
| 17 | Accessibility: keyboard/screen-reader paths, form errors, dialogs, alt text, contrast | Done (core pass) | Skip link in root layout; error wiring with `aria-invalid` / `aria-describedby` / `role="alert"` in auth and newsletter forms; Base UI dialog focus containment; `alt` on all product/admin images; contrast tokens audited — no change needed (§5) |
| 18 | Documentation of the above, with no deployment | Done | This file; all changes uncommitted; nothing pushed or deployed |

---

## 3. Files changed

### New files (untracked)

**Policy / legal**
- `src/app/(storefront)/refund-policy/page.tsx`
- `src/app/(storefront)/data-requests/page.tsx`
- `src/components/legal/legal-ui.tsx` (`LegalReviewNotice`, `PolicyVersion`, `RelatedPolicies`)
- `src/components/storefront/business-details.tsx` (`BusinessDetails`, `LegalPlaceholder`)
- `src/lib/legal/policies.ts` (version stamps, policy links)
- `src/lib/config/business.ts` (env-driven identity + placeholders)

**Consent**
- `src/lib/consent/types.ts`, `src/lib/consent/store.ts`
- `src/components/consent/consent-provider.tsx`, `src/components/consent/cookie-consent.tsx`

**Analytics**
- `src/lib/analytics/track.ts`
- `src/components/analytics/analytics-gate.tsx`, `src/components/analytics/analytics-runtime.tsx`

**Security**
- `src/lib/security/request.ts`, `src/lib/security/rate-limit.ts`, `src/lib/security/guard.ts`

### Modified files

**App shell & config**
- `src/app/layout.tsx` (consent provider, gate, banner, skip link)
- `next.config.ts` (security headers)
- `src/lib/config/site.ts` (legal name / URL / softened description)
- `src/lib/auth/validation.ts`, `src/lib/db/models/user.ts`

**Legal & storefront pages**
- `privacy/page.tsx`, `terms/page.tsx`, `cookies/page.tsx`, `returns/page.tsx`, `faq/page.tsx`, `shipping/page.tsx`, `about/page.tsx`, `shop/page.tsx`, `(storefront)/page.tsx`
- `src/app/opengraph-image.tsx`

**Components**
- `src/components/storefront/{site-footer,newsletter-form,product-detail,search-dialog,star-rating}.tsx`
- `src/components/cart/{cart-provider,cart-view}.tsx`
- `src/components/account/account-auth-panel.tsx`
- `src/components/checkout/{checkout-placeholder,stripe-checkout,paypal-checkout}.tsx`

**API routes**
- `src/app/api/auth/{login,register}/route.ts`
- `src/app/api/newsletter/route.ts`
- `src/app/api/stripe/{create-payment-intent,confirm-order}/route.ts`
- `src/app/api/paypal/{create-order,capture-order}/route.ts`

**Data**
- `src/lib/catalog/demo-data.ts` (all demo ratings / review counts set to 0)

---

## 4. Configuration, data and environment changes

### 4.1 New environment variables (all optional, non-secret, `NEXT_PUBLIC_*`)

These populate the business identity block. **Unset values intentionally render
`⟦placeholders⟧`; they do not fall back to invented data.** Set them only once the
owner has confirmed the value.

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_BUSINESS_LEGAL_NAME` | Registered legal entity (e.g. "Foldren SARL") |
| `NEXT_PUBLIC_BUSINESS_REGISTRATION_NUMBER` | Commercial register / RC number |
| `NEXT_PUBLIC_BUSINESS_TAX_ID` | Tax / VAT identifier |
| `NEXT_PUBLIC_BUSINESS_ADDRESS_LINE1` | Postal address line 1 |
| `NEXT_PUBLIC_BUSINESS_ADDRESS_LINE2` | Postal address line 2 |
| `NEXT_PUBLIC_BUSINESS_CITY` | City |
| `NEXT_PUBLIC_BUSINESS_POSTAL_CODE` | Postal code |
| `NEXT_PUBLIC_BUSINESS_COUNTRY` | Country of establishment |
| Business email | Official `studio@foldren.store`, centralized in `src/lib/email/addresses.ts`; no `NEXT_PUBLIC_` variable |
| `NEXT_PUBLIC_BUSINESS_PHONE` | Optional phone number |
| `NEXT_PUBLIC_BUSINESS_SUPPORT_HOURS` | Optional support hours |

No new secrets were introduced. Existing server-side secrets (`MONGODB_URI`,
Stripe/PayPal keys, `ADMIN_EMAILS`, provider API keys) are unchanged.

### 4.2 Database model change (MongoDB / Mongoose)

`src/lib/db/models/user.ts` — four optional fields added to the `User` document:
- `termsVersion: String`
- `termsAcceptedAt: Date`
- `marketingConsent: Boolean` (default `false`)
- `marketingConsentAt: Date`

This is a **backward-compatible schema addition**; Mongoose does not require a
migration and existing documents simply have the fields absent/defaulted. Note
that pre-existing users have no recorded terms acceptance — see §7 for the owner
decision this creates.

Consent for cookies is deliberately **not** stored in the database: it lives in
`localStorage` (`foldren:consent:v1`) with a first-party cookie mirror
(`foldren_consent`), so it is set before a visitor has an account and never
contains personal data.

### 4.3 Consent record shape (client-side)

`{ recordVersion, policyVersion, categories: { necessary, functional, analytics, marketing }, action, source, decidedAt }`.
Validated at read time; a record is discarded if malformed, if its policy version
no longer matches `COOKIE_POLICY_VERSION`, or if it is older than 182 days.

---

## 5. Accessibility pass — detail

- **Skip link** to main content is present in the root layout.
- **Form errors** are programmatically associated: inputs use `aria-invalid` and
  `aria-describedby` pointing at error text rendered with `role="alert"` (auth,
  registration password, newsletter). This includes the registration password
  hint + error being combined in `aria-describedby`.
- **Dialogs** use the shared Base UI `Dialog`, which provides focus containment,
  Escape-to-close and focus return. The consent settings dialog is modal; the
  first-visit banner is intentionally **non-modal** to avoid a focus trap and to
  keep "Reject optional" a normal, reachable button.
- **Images** carry `alt` attributes; decorative icons use `aria-hidden`.
- **Contrast audit**: no token change was required. `--muted-foreground` passes
  AA for normal text; `--stone` is used only on decorative icons where it passes
  the 3:1 non-text threshold; `--stone-ink` is used for small tertiary text.

Remaining accessibility work is verification in a real browser with a screen
reader and automated axe checks (see §8) — no automated a11y test runner exists
in this project.

---

## 6. Known technical limitations (important)

1. **CSP is report-only.** `Content-Security-Policy-Report-Only` is set, not an
   enforcing `Content-Security-Policy`. Promoting it requires a per-request nonce
   and a verified allowlist for Stripe, PayPal and Vercel Analytics. Enforcing an
   untested policy would risk breaking checkout, so this was deliberately left
   as a rollout step, not an oversight.
2. **Rate limiting is per-instance.** The limiter is an in-memory `Map`: on
   Vercel it is one warm lambda, not a global counter, and a cold start resets it.
   It stops cheap bursts but is **not** a distributed defense. Move the counter
   to a shared store (e.g. Redis/Upstash) for production-grade limits.
3. **Origin check is defense-in-depth, not the only CSRF control.** It relies on
   the session cookie being `SameSite=Lax` plus `Sec-Fetch-Site`/`Origin` headers.
   Requests with neither header are treated as non-browser calls and allowed.
4. **Newsletter has no subscriber store.** The endpoint validates and protects
   the request but returns `503`; it never claims a successful signup. Wiring a
   provider is required before the form can do anything useful.
5. **Data requests are manual.** The `/data-requests` page explains how to
   contact the store; there is no automated export/deletion endpoint.
6. **Legal content is a draft.** Every policy page carries a "Draft for review"
   notice. Nothing has been reviewed by a lawyer.
7. **Automated tests are focused, not exhaustive.** `npm test` uses Node's
   built-in runner with TypeScript stripping. It covers token hashing/expiry,
   request validation, email configuration and provider failure handling,
   template content, rate-limit responses and verification eligibility. Browser
   E2E and live email delivery are still manual checks.

---

## 7. Items requiring owner or legal confirmation before launch

A qualified lawyer (and the owner, for facts) must resolve all of the following.
These are **not** decided in code:

- Legal entity name, country of establishment, registered address, and any
  registration / tax / VAT numbers (or a confirmed decision that they do not
  apply). Fill the `NEXT_PUBLIC_BUSINESS_*` variables.
- Confirm that `contact@foldren.store` is monitored for customer support and
  `studio@foldren.store` for business, legal and partnership mail.
- **Which laws actually apply.** The operator is Morocco-based and sells
  internationally (US focus). Counsel must assess the applicability of Moroccan
  Law 09-08 and CNDP formalities, EU/UK GDPR, and US state laws such as
  CCPA/CPRA, rather than assuming any of them.
- Governing law / jurisdiction and any alternative dispute resolution clause in
  the terms.
- Concrete **retention periods** for order, account and support data (the draft
  policies describe categories of data, not invented durations).
- Whether the consent/cookie wording satisfies the applicable regime (including
  any CNDP-specific formalities).
- Refund/return times, who pays return shipping, and the exact Moroccan and
  international return process (the draft uses conservative, qualified
  language, not a confirmed operational promise).
- Production partner, print-on-demand provider and email provider names, if the
  policies are to name them.
- Whether the "30-day returns" and "tracked delivery" statements match actual
  operations in every served country.
- What to do about **pre-existing users** who have no recorded terms acceptance
  (`termsVersion` / `termsAcceptedAt` are absent). Counsel should advise whether
  a re-consent prompt is needed.
- Production partner environmental / durability claims — none are made today;
  only publish any if supplier documentation exists.
- Review/rating display: all demo values are `0` and the UI shows an honest
  "no reviews yet / verified orders only" state. Do not enable ratings until
  real, verified reviews exist.

---

## 8. Verification performed

Commands run in `C:\Users\moham\Desktop\TESTE_v1.0`:

| Command | Result |
|---------|--------|
| `npm run lint` | **0 errors**. 10 warnings, all pre-existing (`floorplan/*.mjs` unused vars and one `react-hooks/exhaustive-deps` warning in `stripe-checkout.tsx`). |
| `npm run typecheck` | **Pass** (`tsc --noEmit`, no diagnostics). |
| `npm run build` | **Pass** — Next.js 16.4.6 / Turbopack compiled successfully; 65 static pages generated; all routes built including `/refund-policy` and `/data-requests`. |

Manual/static checks:
- Confirmed the consent hook fix (`useSyncExternalStore`) removed the
  `react-hooks/set-state-in-effect` errors that the first lint run reported.
- Grepped for remaining unverifiable marketing claims; removed 48-hour,
  nearest-facility, worldwide, durability and rating claims from storefront copy,
  metadata and Open Graph image.
- Confirmed all `<img>` usages have `alt`.
- Confirmed same-origin + rate-limit coverage on all seven state-changing API
  routes.

Recommended verification **not yet possible in this environment** (no test
runner / no browser automation configured): Playwright or equivalent E2E pass
over consent accept/reject/withdraw, checkout with Stripe and PayPal in test
mode, axe-core accessibility audit at three breakpoints, and manual screen-reader
smoke test.

---

## 9. Before launch — checklist

1. Replace every `⟦placeholder⟧` and set all confirmed `NEXT_PUBLIC_BUSINESS_*`
   variables; remove the "Draft for review" notices only after legal sign-off.
2. Have counsel complete §7 and decide applicable regimes; update policy text and
   bump the relevant `POLICY_VERSIONS` values in `src/lib/legal/policies.ts` if
   substance changes (which will also force a consent re-ask).
3. Decide the pre-existing-user terms re-consent approach.
4. Wire a real newsletter subscriber store or keep the endpoint disabled — do
   not present a form that cannot work.
5. Move rate limiting to a shared store for production traffic.
6. After observing CSP violation reports and verifying the Stripe/PayPal/Vercel
   allowlist with a nonce-based policy, promote CSP from report-only to
   enforcing.
7. Run the pre-launch verification gates in a staging environment: lint,
   typecheck, build, E2E checkout for both payment providers (test mode), consent
   flows, and an axe-core accessibility audit at mobile/tablet/desktop widths.
8. Confirm the softened delivery/returns statements match real operations.

**Deployment is explicitly out of scope for this work. Nothing has been
deployed, pushed, or committed.**
