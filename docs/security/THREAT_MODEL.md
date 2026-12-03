# Foldren Threat Model

**Audited:** 2026-11-24  
**Scope:** Current checkout and deployed production surface. Read-only review; no destructive testing.

---

## 1. Assets

| Asset | Why it matters | Where it lives |
|---|---|---|
| Customer PII (name, email, shipping address, phone) | Privacy obligation; fraud/fulfillment target | `Order` documents, provider payloads, admin order pages |
| Session cookies (`forma_session`) | Account and admin access bearer | Browser cookie, SHA-256 hashes in `Session` collection |
| Password and email-token hashes | Account takeover material if reversed/leaked | `User` collection (`select:false`) |
| Admin capability | Can change prices/discounts/products, view all customer data, upload public assets | `ADMIN_EMAILS` allowlist + `User.role` |
| Payment state and provider references | Revenue integrity, fulfillment trigger, audit trail | `Order` documents, Stripe/PayPal APIs |
| Discount codes and usage counts | Direct revenue impact | `Discount` collection |
| Provider API keys | Stripe, PayPal, MongoDB, Resend, Printify, Coarena | Environment variables / hosting secrets |
| Email verification and reset tokens | Account takeover if leaked or replayed | URLs, email delivery, hashed DB fields |
| Public product images and brand assets | Trust, phishing, stored XSS surface if SVG is abused | Vercel Blob |
| Catalog and pricing rules | Business logic integrity | `Product` collection, checkout server logic |

---

## 2. Trust boundaries

| Boundary | Crossing | Current controls | Gaps |
|---|---|---|---|
| Browser → storefront APIs | JSON bodies, cookies, query strings | Same-origin checks, zod validation, server-side pricing, generic auth errors | Headerless requests bypass origin check (defense-in-depth); assistant routes lack origin check; per-isolate rate limits |
| Browser → admin APIs | Admin cookie | `requireAdmin()`, live role refresh, verified-inbox gate | No explicit origin check or rate limit (**F-08**); F-01 remediated |
| Provider webhooks → server | Stripe HTTP POSTs | Stripe raw-body signature verification | No fulfillment webhook remains; Stripe error detail is still disclosed (F-09) |
| Server → MongoDB | Mongoose models | Parameterized ODM, hashed secrets, `select:false` on sensitive fields | Raw DB error exposed by `/api/db/health` and other routes (**F-09**) |
| Server → payment providers | Amounts, order refs, capture calls | Server rebuilds totals; amount verified; atomic settlement; owner binding on both providers | Discount cap race (**F-04**); F-02 remediated |
| Server → email provider | Tokenized links | Server-built links from `APP_URL`, hashed tokens, no token logging | Domain verification still unconfirmed; sender reputation not audited |
| Server → AI provider (Coarena) | Free-text user messages | Role/length validation | Unauthenticated proxy, spoofable IP key, no origin check (**F-10**); PII may be sent |
| Admin → file storage | Multipart upload | 5 MB limit, MIME allowlist, admin-only | Client MIME trusted; SVG allowed; public blobs; raw error returned (**F-07**) |
| Build/deploy pipeline | Env vars into runtime bundles | Vercel secrets; `.env*` ignored; source maps disabled | **Critical:** Cloudflare/OpenNext build inlines live-looking secrets into `.open-next/cloudflare/next-env.mjs` (**F-11**); previously leaked `.wrangler` bundles removed/ignored |
| Browser rendering | HTML/CSP/React | React escaping, static JSON-LD with `<` escaped | CSP is report-only and allows `unsafe-inline`/`unsafe-eval` (**F-12**) |

---

## 3. Attacker profiles

1. **Unauthenticated opportunist** — probes APIs, coupon codes, health endpoints, and rate limits.
2. **Registered customer** — controls one account and cart; attempts IDOR on orders/payments/reviews.
3. **Allowlisted-email claimant** — knows or guesses an address in `ADMIN_EMAILS` but does not control the inbox.
4. **Payment webhook impersonator** — sends forged Stripe events; blocked by raw-body signature verification.
5. **Malicious or compromised admin** — can already mutate catalog/discounts and read customer PII; must be constrained by auditability and least privilege.
6. **Build-artifact reader** — obtains a local backup, CI artifact, cache, or deployed Worker bundle and extracts embedded credentials (**F-11**).
7. **AI-abuse actor** — uses unauthenticated assistant proxy for cost abuse or prompt injection.

---

## 4. Abuse cases and scenarios

| ID | Abuse case | Severity | Current status |
|---|---|---|---|
| AC-01 | Register with an unclaimed allowlisted admin email and receive admin session before proving inbox control | Critical | Fixed (F-01) — verification gate in `requireAdmin()`; residual pre-registration squatting tracked |
| AC-02 | Submit another user’s PayPal order ID to capture/settle/fulfill their order | High | Fixed (F-02) — owner binding via `isOrderOwner()` |
| AC-03 | Forge a provider webhook to alter order state/tracking | Medium | Eliminated for fulfillment (F-03) — Gelato webhook and integration removed; Stripe path remains signature-verified |
| AC-04 | Exceed a limited-use discount by concurrent checkouts | Medium | Open (F-04) |
| AC-05 | Multiply credential-stuffing or email-flooding rate across serverless instances | Medium | Open (F-05) |
| AC-06 | Send unbounded cart lines/address strings to exhaust CPU, DB, and provider payload limits | Low | Open (F-06) |
| AC-07 | Abuse unauthenticated assistant proxy with spoofed `x-forwarded-for` to exhaust AI budget | Medium | Open (F-10) |
| AC-08 | Upload SVG to public blob storage and have it executed if later embedded unsafely | Low/defense-in-depth | Open (F-07) |
| AC-09 | Inject script if an unsafe HTML sink is added while CSP is report-only | Defense-in-depth | Open (F-12) |
| AC-10 | Probe unauthenticated `/api/db/health` and other error paths for infrastructure detail | Low | Open (F-09) |
| AC-11 | Read live-looking provider credentials from the Cloudflare/OpenNext build artifact | Critical | Open (F-11) — no confirmed external exposure; rotation required |

---

## 5. Security objectives

1. **Prove inbox ownership before privilege.** No admin session until email verification succeeds.
2. **Bind every object to its owner.** All order/payment operations compare `userId` server-side.
3. **Authenticate every remaining webhook.** Signature verification for Stripe; no unauthenticated fulfillment webhook exists.
4. **Make financial counters atomic.** Discount uses, settlement claims, and payment state transitions must be race-safe.
5. **Rate limit at a shared layer.** Per-isolate maps are insufficient for production scale.
6. **Enforce CSP before relying on it.** Report-only mode is monitoring, not prevention.
7. **Keep secrets out of artifacts and history.** Vercel secrets, no build-time inlining, no source maps with values.
8. **Fail closed and log safely.** Generic customer errors; detailed logs only server-side with PII/token redaction.

---

## 6. Explicitly not covered

- Legal/regulatory certification (GDPR, CCPA, Moroccan law) — see `COMPLIANCE.md`.
- Live production exploitation, credentialed user journeys, purchases, refunds, or password resets.
- Provider internal security (Stripe, PayPal, Google, Vercel, Coarena).
- Physical security and host-level hardening of managed platforms.

---

## 7. Review triggers

Revisit this model when any of the following changes:

- A new API route, admin capability, webhook, or external integration is added.
- `ADMIN_EMAILS`, payment providers, or session/cookie settings change.
- The app moves from Vercel to Cloudflare/OpenNext or another runtime.
- User-controlled HTML, rich text, SVG rendering, or file download endpoints are introduced.
- A shared rate-limit or webhook-authentication layer is implemented.
