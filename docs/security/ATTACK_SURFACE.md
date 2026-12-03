# Foldren Attack Surface Inventory

**Audited:** 2026-11-24  
**Scope:** Current checkout at `C:\Users\moham\Desktop\TESTE_v1.0` (Next.js 16 App Router storefront).  
**Method:** Read-only source review. No production mutations, credentialed testing, or destructive requests were performed.

---

## Legend

- **Anon** — no session required.
- **User** — valid `forma_session` cookie required.
- **Admin** — signed-in user whose email is in `ADMIN_EMAILS`; DB role is refreshed from that allowlist on session reads.
- **Owner** — server-side check that the resource belongs to the session user.
- **RL** — in-memory, per-isolate rate limit; it is not a shared production quota and resets on cold start.
- **Origin** — `isSameOrigin()` rejects browser cross-site writes but permits non-browser requests with neither `Origin` nor `Sec-Fetch-Site`.

Global controls observed:

- Session cookie `forma_session`: 256-bit token, SHA-256 hash stored, httpOnly, SameSite=Lax, Secure in production, 30-day TTL (`src/lib/auth/session.ts:17-70`).
- `requireUser()` / `requireAdmin()`; admin role derived live from `ADMIN_EMAILS` and gated on verified inbox ownership (`src/lib/auth/session.ts:147-186`, `src/lib/auth/admin.ts:12-25`, `src/lib/auth/verification-access.ts`).
- Same-origin and rate-limit helpers (`src/lib/security/request.ts:23-50`, `src/lib/security/rate-limit.ts:48-110`, `src/lib/security/guard.ts:13-43`).
- Global security headers; CSP is report-only, not enforced (`next.config.ts:11-15`, `59-88`).

---

## 1. API route inventory

| Method / path | Access | Key inputs | Data or action | RL / Origin | Boundary notes |
|---|---|---|---|---|---|
| `POST /api/auth/register` | Anon; admin if email allowlisted | `name`, `email`, `password`, `termsAccepted`, `marketingConsent`, `next` | Creates user, session, welcome/verification email | Origin; 5/hour IP | Server validates consent; privilege comes from env allowlist. `src/app/api/auth/register/route.ts:18-32,54-67,79-95,119-126` |
| `POST /api/auth/login` | Anon | `email`, `password`, `next`, user-agent | Session cookie; new-sign-in notice | Origin; 10/5min IP | Generic failure avoids enumeration. `src/app/api/auth/login/route.ts:23-39,78-108,124-132` |
| `POST /api/auth/logout` | Cookie holder | Cookie only | Deletes session, clears cookie | None | CSRF logout is low impact. `src/app/api/auth/logout/route.ts:7-9` |
| `POST /api/auth/forgot-password` | Anon | `email` | Generic response; reset email if password account exists | Origin; 5/hour IP + 3/hour hashed email | Does not reveal account existence. `src/app/api/auth/forgot-password/route.ts:24-80` |
| `POST /api/auth/reset-password` | Token from email | `token`, `password` | Changes password, revokes sessions, sends notice | Origin; 10/hour IP | Single-use hashed token, atomic consume. `src/app/api/auth/reset-password/route.ts:12-71` |
| `POST /api/auth/change-password` | User | `currentPassword`, `newPassword` | Changes password, revokes sessions | Origin; 5/hour IP | Current password required. `src/app/api/auth/change-password/route.ts:14-105` |
| `POST /api/auth/verify-email` | Token from email | `token` | Marks email verified | Origin; 10/hour IP | Atomic single-use token. `src/app/api/auth/verify-email/route.ts:12-110` |
| `POST /api/auth/resend-verification` | Optional session | `email` or session email | Sends verification email | Origin; 5/hour IP + 3/hour address + 1/min cooldown | Generic response; cooldown before lookup. `src/app/api/auth/resend-verification/route.ts:35-114` |
| `GET /api/auth/google/start` | Anon | `terms=1`, `next` | Redirect to Google; signed OAuth state cookie | 10/10min IP | PKCE S256, opaque nonce, verifier in signed cookie. `src/app/api/auth/google/start/route.ts:30-74` |
| `GET /api/auth/google/callback` | Anon with state cookie | `code`, `state`, `error` | Creates/links user, sets session | 20/10min IP | Signed state, nonce check, state consumed before provider calls, refuses email-only linking. `src/app/api/auth/google/callback/route.ts:41-204` |
| `POST /api/stripe/create-payment-intent` | User | Cart lines, shipping, discount | Creates order; returns client secret | Origin; 20/10min IP | Server rebuilds prices from catalog. `src/app/api/stripe/create-payment-intent/route.ts:23-126`; `src/lib/orders/prepare-checkout.ts:112-239` |
| `POST /api/stripe/confirm-order` | User + **Owner** | `orderId` | Settles paid order | Origin; 40/10min IP | Ownership checked before settlement. `src/app/api/stripe/confirm-order/route.ts:22-98` |
| `POST /api/stripe/webhook` | Provider; signature verified | Raw body, `stripe-signature` | Order paid/failed/canceled | Signature only | Raw-body signature verification. Error body includes verification detail. `src/app/api/stripe/webhook/route.ts:16-92` |
| `POST /api/paypal/create-order` | User | Cart lines, shipping, discount; `Origin` for return URLs | Creates PayPal/DB order | Origin; 20/10min IP | Prices rebuilt server-side. `src/app/api/paypal/create-order/route.ts:20-120` |
| `POST /api/paypal/capture-order` | User + **Owner** | `orderId` | Captures payment, settles order, fulfills | Origin; 30/10min IP | **Remediated:** ownership now enforced with the shared `isOrderOwner()` helper before capture. `src/app/api/paypal/capture-order/route.ts:13-99` |
| `POST /api/discounts/validate` | Anon | `code`, client `subtotal` | Discount preview | Origin; 30/10min IP | Preview only; checkout re-resolves against canonical catalog. Enables code probing. `src/app/api/discounts/validate/route.ts:16-50` |
| `POST /api/reviews` | User + verified email + purchase | `productId`, `rating`, `body` | Creates public review | Origin; 5/hour IP + user | Purchase and one-per-product checks repeated on write. `src/app/api/reviews/route.ts:28-110` |
| `POST /api/newsletter` | Anon | `email`, `consent` | Returns 503; no subscriber stored | Origin; 5/hour IP | Honest failure; email not logged/persisted. `src/app/api/newsletter/route.ts:8-18,34-85` |
| `POST /api/assistant` | Anon | 1-12 messages, ≤2,000 chars each | AI reply from Coarena | 20/10min using caller-controlled leftmost XFF; no Origin | Spoofable rate key; free text sent to external provider. `src/app/api/assistant/route.ts:18-40,61-130` |
| `POST /api/assistant/feedback` | Anon | `requestId`, `rating`, `note` | Forwards feedback to Coarena | 60/10min using caller-controlled leftmost XFF; no Origin | External proxy boundary. `src/app/api/assistant/feedback/route.ts:14-91` |
| `GET /api/db/health` | Anon | None | DB configured state, `readyState`, raw connection error | None | Infrastructure detail disclosure (**F-09**). `src/app/api/db/health/route.ts:5-34` |
| `GET/POST /api/admin/products`, `GET/PATCH/DELETE /api/admin/products/[id]` | Admin | Product fields / `id` | Full catalog CRUD including the remaining Printify provider mapping | No Origin, no RL | `requireAdmin()` only. `src/app/api/admin/products/route.ts:9-35`; `[id]/route.ts:13-61` |
| `GET/POST /api/admin/discounts`, `PATCH/DELETE /api/admin/discounts/[id]` | Admin | Discount fields / `id` | Discount CRUD | No Origin, no RL | `requireAdmin()` only. `src/app/api/admin/discounts/route.ts:12-53`; `[id]/route.ts:12-63` |
| `GET /api/admin/printify` | Admin | Pagination/catalog query | Provider catalog proxy | No Origin, no RL | Server-side API key stays server-side. `src/app/api/admin/printify/route.ts` |
| `POST /api/admin/upload` | Admin | Multipart `file` ≤5 MB | Writes public Vercel Blob; returns public URL | No Origin, no RL | **High risk:** client MIME trusted, SVG allowed, public artifact, raw blob error returned. `src/app/api/admin/upload/route.ts:7-65` |

---

## 2. Frontend and admin page inventory

| Page | Access | Key inputs | Sensitive data | Notes |
|---|---|---|---|---|
| `/`, `/shop`, `/products/[slug]`, `/about`, `/contact`, `/faq`, `/shipping`, `/returns`, `/privacy`, `/terms`, `/cookies`, `/refund-policy`, `/data-requests`, `/cancel` | Public | Search/filter query strings, slug | Public catalog, static content, mailto links | Query values are server-parsed for filtering; no mutation. |
| `/cart` | Public | localStorage `forma:cart:v1` | Client-controlled prices | Server rebuilds totals before charge. `src/lib/orders/prepare-checkout.ts:13-19` |
| `/checkout` | User | Cart, address, discount, provider | Provider config/client IDs | `requireUser("/checkout")`. `src/app/(storefront)/checkout/page.tsx:14-47` |
| `/success` | User | `order_id` | Own order only | Order matched within owner’s orders. `src/app/(storefront)/success/page.tsx:19-43` |
| `/account`, `/account/orders` | Public view; user sees own data | `next`, `error`, `notice`, `paid`, `pending` | Own profile and orders | Own-key lookup; safe redirect parsing. `src/app/(storefront)/account/page.tsx:57-105,127-183` |
| `/account/forgot-password`, `/account/reset-password`, `/account/verify-email`, `/verify-email` | Anon / token | `token`, `delivery`, `next` | Token passed to client form | Legacy `/account/verify-email` redirects to canonical route preserving sanitized params. |
| `/admin/*` | Admin | Varies | All orders/PII, customers, products, discounts, provider config | Single layout guard `requireAdmin()`; anon redirected, non-admin 404. `src/app/admin/layout.tsx:30-86` |

---

## 3. Privileged operations

All admin operations rely on `requireAdmin()`; admin APIs do not call `guard()` and therefore have no explicit origin check or rate limit.

- View all orders and customer PII: `GET /admin/orders` (`src/app/admin/orders/page.tsx:24-34`).
- View registered customers: `GET /admin/customers` (`src/app/admin/customers/page.tsx:10-17`).
- Product CRUD: `/api/admin/products*`.
- Discount CRUD: `/api/admin/discounts*`.
- Public image/blob upload: `POST /api/admin/upload`.
- Provider catalog proxy: `/api/admin/printify`.
- Admin grant/revoke: `ADMIN_EMAILS` env allowlist, applied at register, login, Google callback, and every session read (`src/lib/auth/admin.ts:12-25`, `src/lib/auth/session.ts:133-140`).

No admin refund, order-retry, user-deletion, or explicit role-management API was found.

---

## 4. Payment and fulfillment boundaries

| Concern | Observed behavior | Evidence |
|---|---|---|
| Cart price trust | Browser cart is a suggestion; catalog rebuilds products and totals server-side. | `src/lib/orders/prepare-checkout.ts:13-19,112-239` |
| Discount finality | `/api/discounts/validate` is preview only; checkout re-resolves discount. | `src/lib/orders/prepare-checkout.ts:209-223` |
| Amount verification | `markOrderPaid` rejects provider amount that differs from stored total. | `src/lib/orders/settle.ts:34-55` |
| Double settlement | Atomic `findOneAndUpdate` claim on non-captured order; discount use incremented once. | `src/lib/orders/settle.ts:57-91` |
| Fulfillment | Best-effort after payment; PII sent to Printify only. Failures recorded in the provider-neutral legacy `gelatoStatus` field. | `src/lib/orders/fulfillment.ts:16-79` |

---

## 5. External integrations

| Integration | Data / direction | Credentials / config |
|---|---|---|
| MongoDB | Users, sessions, orders, products, reviews, discounts; full customer PII in orders | `MONGODB_URI` |
| Resend | Outbound auth/transactional email with tokenized links | `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL` |
| Google OAuth | Code exchange, profile, account create/link | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET` |
| Stripe | PaymentIntents, confirm, webhook settlement | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |
| PayPal | v2 Orders create/capture | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV` |
| Vercel Blob | Public product image uploads | Platform env |
| Printify | Catalog browse and paid-order creation with customer PII | `PRINTIFY_API_TOKEN`, `PRINTIFY_SHOP_ID` |
| Coarena | User/assistant messages plus full catalog system prompt; feedback | `COARENA_API_KEY`, `COARENA_BASE_URL`, `COARENA_MODEL` |
| Vercel Analytics / Speed Insights | Consent-gated client events | Client packages |
| Cloudflare / OpenNext | Inactive alternate deployment target; worker patch inlines build-time env into `.open-next/cloudflare/next-env.mjs` | `wrangler.toml`, `open-next.config.ts`, `scripts/patch-cf-worker.mjs` — **F-11: live-looking secrets confirmed embedded locally** |
| Cloudinary | Allowed in report-only CSP `img-src`; no direct call observed | CSP only |

---

## 6. Ranked trust boundaries

1. **Secrets baked into the inactive Cloudflare/OpenNext build artifact** — `.open-next/cloudflare/next-env.mjs` contains live-looking provider credentials. **Open critical (F-11).**
2. **Stripe webhook** — signature-verified; raw verification error detail is still returned to clients (F-09).
3. **PayPal capture** — now bound to the session owner (remediated F-02).
4. **Admin upload writes public blobs from client-declared MIME** — SVG allowed, no content scanning, no origin/rate-limit guard. **Open (F-07).**
5. **Admin APIs lack explicit origin and rate limits** — rely solely on `requireAdmin()`. **Open (F-08).**
6. **Assistant proxy is unauthenticated with spoofable rate key** — leftmost `x-forwarded-for` is caller-controlled; no origin check. **Open (F-10).**
7. **Rate limits are per-isolate** — not a shared production quota; cold starts reset counters. **Open (F-05).**
8. **CSP is report-only** — injected scripts would not be blocked by the header. **Open (F-12).**
9. **Raw provider/DB error text reaches clients** — reconnaissance aid. **Open (F-09).**
10. **Discount preview enables coupon probing** — preview-only design limits impact, but anon code validity is observable.

---

## Strong controls observed

Hashed sessions and tokens; scrypt password hashing; PKCE OAuth with signed state and replay consumption; server-rebuilt payment totals; provider amount verification; atomic paid-order claim; single-use token consumption; ownership-filtered customer order pages; signature-verified Stripe webhooks; consent-gated analytics; no secrets found in tracked source or any git revision. No `eval`, `new Function`, `child_process`, dynamic script loading, cron jobs, obfuscated payloads, or backdoor endpoints in `src`. All 958 lockfile URLs point to `registry.npmjs.org`; no `git+`, `github:`, or `file:` dependencies and no suspicious lifecycle hook in `package.json`.

---

## Maintenance

Update this inventory whenever a route, admin capability, provider integration, or deployment target changes. Findings derived from it must be reflected in `SECURITY_AUDIT.md` and regression-tested in `SECURITY_TESTS.md`.
