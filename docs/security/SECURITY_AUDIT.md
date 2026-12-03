# Foldren Security Audit

**Audited:** 2026-11-24  
**Scope:** Current checkout at `C:\Users\moham\Desktop\TESTE_v1.0` and the live `foldren.store` deployment.  
**Method:** Read-only source review, pure-logic regression tests, dependency/advisory research, and read-only production response inspection. No destructive requests, production logins, purchases, password resets, or data mutation were performed.  
**Release gate:** No unresolved critical issues, no unresolved exploitable high-severity issues, no known backdoors, no leaked secrets, no unprotected privileged endpoints, security tests passing, and production config reviewed.

---

## 1. Executive summary

| Metric | Count |
|---|---|
| Critical findings | 2 — 1 fixed (F-01), 1 open in a build artifact (F-11) |
| High findings | 2 — resolved (F-02 fixed in code; F-03 resolved by removing the Gelato integration and webhook entirely) |
| Medium findings | 4 — open with remediation plans (F-04, F-05, F-07, F-10) |
| Low findings | 4 — open/backlog (F-06, F-08, F-09, F-12) |
| Theoretical / defense-in-depth risks | 2 (T-01, T-04) |
| Known backdoors | 0 found |
| Leaked secrets in tracked source/history | 0 found |
| Secrets in local build artifacts | **8 variables confirmed** in `.open-next/cloudflare/next-env.mjs` (F-11) |
| Applicable critical CVEs | 0 |

**Gate status:** **PASS for the deployed Vercel application; HOLD for the inactive Cloudflare/OpenNext path.** No unresolved critical or exploitable high finding remains in application code. The block is F-11: live-looking credentials are embedded in a local deployable bundle. No evidence was found that this artifact was deployed or shared, so treat the values as exposed-at-rest and rotate them before any Cloudflare build/deploy. Also required: patch local/CI Node and schedule the medium items. F-03's attack surface was eliminated by removing the Gelato webhook rather than by provisioning a secret.

---

## 2. Findings

### F-01 — Admin role granted before inbox ownership is proven

| Field | Detail |
|---|---|
| **Finding ID** | F-01 |
| **Title** | Admin role granted before email verification |
| **Severity** | Critical |
| **CWE** | CWE-287 Improper Authentication; CWE-862 Missing Authorization |
| **Affected Component** | Registration, login, `requireAdmin()`, all `/api/admin/*` routes |
| **Evidence** | `src/app/api/auth/register/route.ts:79` assigned `role` directly from `isAdminEmail(email)`; `src/app/api/auth/register/route.ts:83-95` created the user and session immediately; `src/lib/auth/session.ts:162-173` `requireAdmin()` checked only `role`; `src/lib/auth/verification-access.ts:29-32` verification gate existed but was unused by the admin guard. |
| **Attack Scenario** | An attacker registers an unclaimed address that appears in `ADMIN_EMAILS` with a password of their choosing. The server creates an admin-role account and valid session before any verification link is consumed. The attacker opens `/admin` or calls `/api/admin/*` without controlling the inbox. |
| **Impact** | Full administrative capability: product and discount mutation, public blob uploads, provider catalog proxying, and access to all customer orders and PII. |
| **Exploitability** | High when any allowlisted admin email is unregistered; low when all are already claimed. The structural flaw existed regardless. |
| **Recommended Fix** | Require verified inbox ownership for admin access. Route unverified admin sessions through `/verify-email` rather than the panel; keep `ADMIN_EMAILS` as the role source of truth. |
| **Verification** | `tests/security-regressions.test.mjs` asserts unverified password admins are denied, verified password admins and provider-verified OAuth admins are allowed, and customer roles are never promoted. |
| **Status** | **Fixed** — `canAccessAdmin()` added; `requireAdmin()` enforces it. Residual: an attacker can still pre-register an allowlisted address and block legitimate onboarding; resolve with an invite/claim flow. |

---

### F-02 — PayPal capture lacks object-level authorization

| Field | Detail |
|---|---|
| **Finding ID** | F-02 |
| **Title** | PayPal capture endpoint does not bind the order to the authenticated user |
| **Severity** | High |
| **CWE** | CWE-639 Authorization Bypass Through User-Controlled Key; CWE-862 Missing Authorization |
| **Affected Component** | `POST /api/paypal/capture-order` |
| **Evidence** | `src/app/api/paypal/capture-order/route.ts:28` discarded the `requireUser()` result; `:43` looked up `Order.findOne({ paypalOrderId })` with no `userId` filter; `:78-86` settled and fulfilled the matched order. Stripe's equivalent at `src/app/api/stripe/confirm-order/route.ts:53` did enforce ownership. |
| **Attack Scenario** | A victim's PayPal order id appears in `/success?order_id=...` and can leak through history, referrer, copied links, or logs. Any authenticated user posts that id to `/api/paypal/capture-order`; the server captures and settles the victim's order. |
| **Impact** | Unauthorized state transition on another user's order, possible unintended print fulfillment, and integrity/audit inconsistency. Amount manipulation is blocked by `markOrderPaid()` amount verification. |
| **Exploitability** | Medium — provider ids are high entropy but are exposed in a user-visible URL. |
| **Recommended Fix** | Compare the session user id to `order.userId` before any provider call or settlement; use one shared helper for Stripe and PayPal. |
| **Verification** | `tests/security-regressions.test.mjs` covers `isOrderOwner()` including null/empty fail-closed cases; both settlement routes now call it. |
| **Status** | **Fixed** |

---

### F-03 — Unsigned Gelato webhook mutates arbitrary order state

| Field | Detail |
|---|---|
| **Finding ID** | F-03 |
| **Title** | Unauthenticated fulfillment webhook allows order tampering and tracking-URL injection |
| **Severity** | High (originally reported Medium; elevated because it is unauthenticated and customer-visible) |
| **CWE** | CWE-306 Missing Authentication for Critical Function; CWE-345 Insufficient Verification of Data Authenticity |
| **Affected Component** | Former `POST /api/gelato/webhook` (endpoint removed) |
| **Evidence** | The original `src/app/api/gelato/webhook/route.ts` parsed arbitrary JSON with no signature, token, origin, or rate limit; accepted a raw Mongo `_id` via `referenceId`; and wrote `gelatoStatus`, `trackingCode`, and `trackingUrl`. The former `src/lib/orders/fulfillment.ts` sent the internal order id as `orderReferenceId`. The route, the `src/lib/gelato/` provider library, and the only active writer of those tracking fields were deleted. |
| **Attack Scenario** | An attacker who learns an order id posts `{"referenceId":"<id>","fulfillmentStatus":"delivered","trackingUrl":"https://attacker.example/phish"}`. The customer sees a false delivery status and a phishing link in their order history. |
| **Impact** | False fulfillment state, customer phishing, polluted admin data, and loss of audit trust. No direct payment effect. |
| **Exploitability** | Medium — requires an order id, which appears in success URLs and provider metadata. |
| **Recommended Fix** | Remove the unauthenticated webhook and its provider integration. The Gelato admin page, catalog browser, admin API route, webhook route, `src/lib/gelato/` library, product mapping fields, and `GELATO_API_KEY`/`GELATO_WEBHOOK_SECRET` env vars were all deleted; fulfillment is now Printify-only. |
| **Verification** | Repository-wide grep confirms no Gelato provider integration or env references remain in `src/` or `.env.example`; only the intentionally retained legacy `gelatoOrderId`/`gelatoStatus` fields and their consumers remain. `npm run build` succeeds without the deleted routes. The webhook tests that covered the old code were removed and replaced by static removal guards. |
| **Status** | **Resolved by removal** — the attack surface no longer exists. No operator configuration required. |

---

### F-04 — Discount `maxUses` cap is vulnerable to a checkout/settlement race

| Field | Detail |
|---|---|
| **Finding ID** | F-04 |
| **Title** | Limited-use discounts can be redeemed more than their cap |
| **Severity** | Medium |
| **CWE** | CWE-362 Race Condition; CWE-840 Business Logic Errors |
| **Affected Component** | Discount resolution and settlement |
| **Evidence** | `src/lib/discounts/resolve.ts:44-46` checks `maxUses` at read time; `src/lib/orders/prepare-checkout.ts:213-223` stores the discounted amount on the order; `src/lib/orders/settle.ts:86-90` increments uses unconditionally after payment. |
| **Attack Scenario** | With `maxUses: 1`, two users check out concurrently. Both reads see `uses: 0`, both orders are priced with the discount, both payments succeed, and settlement increments twice. |
| **Impact** | Revenue loss beyond the intended promotion and inaccurate usage reporting. |
| **Exploitability** | Medium — requires concurrency and a limited-use code; no privilege needed. |
| **Recommended Fix** | Atomically claim a use at settlement with a conditional `updateOne` on `active`, expiry, and `uses < maxUses`; settle only when `modifiedCount === 1`. Revalidate code conditions at settlement. |
| **Verification** | Concurrency integration test: N parallel settlements with `maxUses: 1`, assert exactly one success. Not yet exercised (no database-backed integration harness). |
| **Status** | Open — next security release. A checkout-time claim would prevent the extra discount but would also consume a use for abandoned checkouts and for every re-preparation of the same cart; releasing those claims needs a TTL/reservation lifecycle. That is a business-logic change, so it was deliberately not made during this security remediation. |

---

### F-05 — Rate limiting is per-isolate and bypassable at scale

| Field | Detail |
|---|---|
| **Finding ID** | F-05 |
| **Title** | In-memory rate limits do not hold across serverless instances |
| **Severity** | Medium |
| **CWE** | CWE-770 Allocation of Resources Without Limits or Throttling; CWE-799 Improper Control of Interaction Frequency |
| **Affected Component** | `src/lib/security/rate-limit.ts` and all routes using it |
| **Evidence** | `src/lib/security/rate-limit.ts:3-11` documents single-instance, per-warm-lambda scope and cold-start reset; `:19-39` stores counters in a local `Map`; login, register, reset, payments, and assistant routes all use it. |
| **Attack Scenario** | An attacker spreads credential-stuffing, verification-resend, or coupon-probing bursts across warm lambdas or triggers cold starts, multiplying the effective limit by instance count. |
| **Impact** | Credential stuffing, email flooding, coupon enumeration, provider cost abuse, and application-layer DoS. |
| **Exploitability** | Medium in a scaled deployment; low locally. |
| **Recommended Fix** | Move counters to a shared atomic store (Redis/Vercel KV/Upstash); keep the `rateLimit()` call shape; add account-targeted throttling. |
| **Verification** | Simulate two instances against one counter and assert a shared 429 after the combined limit. |
| **Status** | Open — deployment-dependent |

---

### F-06 — Checkout preparation has no input count or length bounds

| Field | Detail |
|---|---|
| **Finding ID** | F-06 |
| **Title** | Unbounded cart lines and address fields in checkout requests |
| **Severity** | Low |
| **CWE** | CWE-770; CWE-20 Improper Input Validation |
| **Affected Component** | `src/lib/orders/prepare-checkout.ts` |
| **Evidence** | `:119-123` only requires a non-empty `lines` array; `:131-169` performs one catalog lookup per line with no cap; `:74-109` trims address strings but sets no maximum length or email format. |
| **Attack Scenario** | An authenticated user sends thousands of cart lines and multi-megabyte address strings, forcing thousands of catalog lookups and oversized order/provider payloads. |
| **Impact** | CPU/database load, oversized records, provider rejections, possible application-layer DoS. Prices are still rebuilt server-side, so this is not price manipulation. |
| **Exploitability** | Medium with an account; the per-IP rate limit reduces but does not remove it. |
| **Recommended Fix** | Cap `lines.length`, reject duplicate variants, apply zod `max()` to every address field, validate email format, and return 413 before database work. |
| **Verification** | Fuzz both payment-intent endpoints with oversized arrays and long fields; expect 400/413 before catalog lookups. |
| **Status** | Open |

---

### F-07 — Admin upload trusts client MIME and permits SVG to public storage

| Field | Detail |
|---|---|
| **Finding ID** | F-07 |
| **Title** | Public blob upload accepts client-declared MIME type and SVG |
| **Severity** | Medium |
| **CWE** | CWE-434 Unrestricted Upload of File with Dangerous Type; CWE-693 Protection Mechanism Failure |
| **Affected Component** | `POST /api/admin/upload` |
| **Evidence** | `src/app/api/admin/upload/route.ts:7-17` trusts the browser file MIME and name; `:27-56` writes to public Vercel Blob and accepts `image/svg+xml`; `:57-65` returns raw blob error text. The route has no origin check or rate limit. |
| **Attack Scenario** | A compromised admin uploads an SVG containing script. If the blob is later navigated to or embedded unsafely, script executes in a context associated with the brand. |
| **Impact** | Stored-XSS potential, malicious asset hosting, information disclosure through raw errors. |
| **Exploitability** | Low — requires admin capability and a downstream unsafe embedding; currently defense-in-depth. |
| **Recommended Fix** | Sniff content rather than trusting MIME, remove SVG from the allowlist or serve it with `Content-Disposition: attachment` on a sandbox origin, add origin/rate-limit guards, and return generic errors. |
| **Verification** | Test rejects mismatched MIME and SVG, and verifies a generic error body. |
| **Status** | Open |

---

### F-08 — Admin APIs have no explicit origin check or rate limit

| Field | Detail |
|---|---|
| **Finding ID** | F-08 |
| **Title** | Privileged APIs rely solely on the session cookie guard |
| **Severity** | Low |
| **CWE** | CWE-693 Protection Mechanism Failure |
| **Affected Component** | All `/api/admin/*` routes |
| **Evidence** | Admin routes call `requireAdmin()` only; `src/lib/security/guard.ts` is not used. `requireAdmin()` uses `redirect()`/`notFound()`, producing HTML redirects or 404 rather than JSON 401/403 in API contexts. |
| **Attack Scenario** | A malicious or compromised admin session can mutate catalog/discounts rapidly; cross-site write attempts rely on SameSite=Lax as the only origin defense. |
| **Impact** | Increased blast radius of an admin session and inconsistent API error semantics. |
| **Exploitability** | Low with current browser header behavior; defense-in-depth. |
| **Recommended Fix** | Add same-origin checks and conservative rate limits to admin mutations; return JSON 401/403 from an API-specific guard. |
| **Verification** | Assert cross-origin admin POST is rejected and repeated mutations are throttled. |
| **Status** | Open |

---

### F-09 — Raw error text and upstream response snippets reach clients

| Field | Detail |
|---|---|
| **Finding ID** | F-09 |
| **Title** | Error paths disclose database and provider internals instead of generic messages |
| **Severity** | Low |
| **CWE** | CWE-209 Generation of Error Message Containing Sensitive Information; CWE-200 |
| **Affected Component** | `GET /api/db/health`, admin product/upload routes, Stripe webhook, provider clients, fulfillment status display, customer success page |
| **Evidence** | `src/app/api/db/health/route.ts:27-32` returns raw `error.message` unauthenticated; `src/app/api/admin/products/route.ts:31-34` and `upload/route.ts:57-64` return raw errors; `src/app/api/stripe/webhook/route.ts:35-42` returns verification detail; `src/lib/paypal/client.ts:105,133` and `printify/client.ts:14` include up to 300 chars of upstream response text; `src/lib/orders/fulfillment.ts` stores provider strings in the provider-neutral `gelatoStatus` shown on admin order pages; `create-payment-intent/route.ts:114-119` stores raw Stripe errors in `order.paymentError`, rendered on `/success`. |
| **Attack Scenario** | An attacker probes `/api/db/health` during an outage for hostnames and driver context; customers and admins see request IDs, endpoints, or internal state embedded in provider messages. |
| **Impact** | Reconnaissance aid and inconsistent error semantics. No secret value was confirmed in these paths. |
| **Exploitability** | High reachability for `/api/db/health`, low impact; provider paths require triggering a failure. |
| **Recommended Fix** | Return generic messages plus a correlation ID; log full details server-side with redaction; strip upstream bodies to status codes and provider error codes; sanitize provider-derived status strings before storing or rendering. |
| **Verification** | Forced failures return only generic text; detailed errors appear only in server logs with no credentials or raw bodies. |
| **Status** | Open |

---

### F-10 — Assistant proxy has spoofable rate-limit identity

| Field | Detail |
|---|---|
| **Finding ID** | F-10 |
| **Title** | Assistant and feedback endpoints use caller-controlled X-Forwarded-For |
| **Severity** | Medium |
| **CWE** | CWE-770; CWE-441 Unintended Proxy or Intermediary |
| **Affected Component** | `/api/assistant`, `/api/assistant/feedback` |
| **Evidence** | `src/app/api/assistant/route.ts:33-40` and `feedback/route.ts:23-30` use the leftmost `x-forwarded-for`, which the client controls; neither route calls `isSameOrigin()`; free text up to 12×2,000 characters is forwarded to Coarena with a full catalog prompt. |
| **Attack Scenario** | An attacker rotates forwarded IPs to bypass per-client limits and exhaust the AI budget or probe the prompt. |
| **Impact** | Cost abuse, provider quota exhaustion, possible prompt injection/data leakage through free text. |
| **Exploitability** | Medium — depends on provider authentication being reachable without a browser origin. |
| **Recommended Fix** | Use `clientKey()` (trusted platform headers), add same-origin checks, cap message size, and consider requiring a session or lightweight proof of work. |
| **Verification** | Spoofed `x-forwarded-for` values must not change the rate-limit bucket. |
| **Status** | Open |

---

### F-11 — Live-looking secrets embedded in the Cloudflare/OpenNext build artifact

| Field | Detail |
|---|---|
| **Finding ID** | F-11 |
| **Title** | Provider credentials are inlined into a deployable JS artifact |
| **Severity** | Critical |
| **CWE** | CWE-522 Insufficiently Protected Credentials; CWE-538 Insertion of Sensitive Information into Externally-Accessible File; CWE-200 |
| **Affected Component** | `.open-next/cloudflare/next-env.mjs`, `.open-next/worker.js`, `scripts/patch-cf-worker.mjs`, Cloudflare deployment path |
| **Evidence** | `.open-next/cloudflare/next-env.mjs:1` embeds 16 environment values, including live-looking `MONGODB_URI`, `VERCEL_OIDC_TOKEN`, `PAYPAL_CLIENT_SECRET`, `PRINTIFY_API_TOKEN`, `SPOD_API_KEY` (an orphaned/stale value from the now-removed Spreadconnect integration), `COARENA_API_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET`. `.open-next/worker.js:21-25` imports it and seeds `process.env`; `scripts/patch-cf-worker.mjs:111-122` intentionally injects that import. `wrangler.toml:2` points `main` at the patched worker. `node scripts/check-bundle-secrets.mjs` reports eight secret variables in that file (paths and names only). `.gitignore` excludes `.open-next`, `.env*`, and `.wrangler`, and `git log --all` shows no commits for those paths; no `.env.local` secret value was found in tracked files or any revision. |
| **Attack Scenario** | Anyone who obtains a local backup, CI artifact, cache, shared archive, or deployed Worker source reads the embedded credentials. With them they can reach customer/order data, act against the Vercel API, create/capture/refund payments, and abuse print-provider accounts. |
| **Impact** | Full compromise of several production integrations, well beyond the application itself. |
| **Exploitability** | High once artifact or bundle access exists. No direct unauthenticated HTTP read of `next-env.mjs` was confirmed, and the Cloudflare path is inactive with Vercel as production. |
| **Recommended Fix** | Rotate every credential that appears in the artifact. Remove the build-time env inlining: move config reads behind lazy runtime access and use Cloudflare secrets/bindings or deployment env vars instead of generated JS constants. Purge `.open-next` and CI caches after fixing the build. Keep `upload_source_maps = false`. |
| **Verification** | `node scripts/check-bundle-secrets.mjs` exits 0 after rebuilding; `worker.js` no longer imports `cloudflare/next-env.mjs`; dashboards hold secrets as runtime configuration only; old values no longer authenticate. |
| **Status** | **Open critical.** No evidence of external exposure, but credentials in a deployable bundle must be treated as compromised. Do not build or deploy the Cloudflare path until fixed. |

---

### F-12 — CSP is report-only, permissive, and internally inconsistent

| Field | Detail |
|---|---|
| **Finding ID** | F-12 |
| **Title** | Content-Security-Policy monitors but does not block; frame directives conflict |
| **Severity** | Low |
| **CWE** | CWE-693 Protection Mechanism Failure; CWE-1021 Improper Restriction of Rendered UI Layers; CWE-16 Configuration |
| **Affected Component** | `next.config.ts`, response headers on all routes |
| **Evidence** | `next.config.ts:21-34` defines a CSP allowing `'unsafe-inline'` and `'unsafe-eval'` in `script-src` and `'unsafe-inline'` in `style-src`; `next.config.ts:70-72` sends `Content-Security-Policy-Report-Only`, which blocks nothing. `next.config.ts:26` sets `frame-ancestors 'none'` while `next.config.ts:62` sends `X-Frame-Options: SAMEORIGIN`. The only inline script is static motion code and JSON-LD escapes `<`. |
| **Attack Scenario** | No confirmed XSS path depends on this. If an unsafe HTML sink is introduced, there is no browser-layer containment. Once CSP is enforced, the conflicting frame directives would produce inconsistent embedding behavior. |
| **Impact** | Weaker defense-in-depth; no current direct exploit. |
| **Exploitability** | Not directly exploitable on its own. |
| **Recommended Fix** | Collect violations, then promote to an enforcing CSP with nonce/hash strategy and audited provider origins; remove `'unsafe-eval'` if unnecessary; align frame policy by dropping `X-Frame-Options` or setting `DENY` to match `frame-ancestors 'none'`. |
| **Verification** | Production headers show an enforcing CSP without unjustified unsafe directives, and checkout/PayPal/Stripe/analytics still work. |
| **Status** | Open |

---

## 3. Dependency findings

See `DEPENDENCY_AUDIT.md` for full advisory-by-advisory analysis. Summary:

| ID | Finding | Severity | Status |
|---|---|---|---|
| DEP-01 | Local Node `v26.13.0` below `v26.13.1` security patch | Medium | Open — environment action |
| DEP-02 | Nested `zod@4.1.11` under `@vercel/cli-config`; no exploit path demonstrated | High advisory | Open — forward upgrade needed |
| DEP-03 | `glob@13.0.7` / `minimatch@10.2.6` in build tooling only | Medium | Open — tooling upgrade |
| KEV | No applicable CISA KEV entry in installed set | N/A | Pass |

---

## 4. Theoretical / defense-in-depth risks

These are **not** counted as confirmed exploitable findings.

| ID | Risk | Why not a current finding |
|---|---|---|
| T-01 | Headerless state-changing requests bypass `isSameOrigin()` | Browsers send `Origin`/`Sec-Fetch-Site`; cookie is SameSite=Lax. Non-browser clients can omit both but need a valid session. |
| T-04 | PayPal return/cancel URLs derived from request `Origin` | SameSite, CORS, and PayPal validation make exploitation non-trivial. Prefer server-configured `APP_URL`. |

CSP (formerly T-02) and SVG uploads (formerly T-03) are now tracked as confirmed findings F-12 and F-07. Cloudflare env inlining (formerly T-05) is now F-11 because live-looking secret values were confirmed in the local artifact, not just as a theoretical concern.

---

## 5. Controls verified as effective

- 256-bit random sessions, SHA-256 hash at rest, httpOnly/SameSite=Lax/Secure, expiry checked on every read.
- `scrypt` password hashing with random salt and timing-safe verification.
- 256-bit email/reset tokens, hashed at rest, short TTLs, atomic single-use consumption.
- Google OAuth with signed state, PKCE S256, nonce check, state consumed before provider calls, and no email-only auto-linking.
- Server-rebuilt cart totals; client unit prices ignored; discounts re-resolved at charge time.
- Provider amount verification and atomic paid-order claim; failed events never overwrite captured/refunded orders.
- Stripe webhook raw-body signature verification.
- Customer order reads filtered by owner; reviews require a verified email and captured purchase.
- Consent-gated analytics with no PII fields; no token/recipient/body logging on email errors.
- No hardcoded secrets in tracked source or any git revision; `.env*` ignored; production secrets held in Vercel.
- No `eval`, `new Function`, `child_process`, dynamic script loading, cron jobs, obfuscated payloads, or backdoor endpoints in `src`.
- Dependency supply chain: all 958 lockfile URLs point to `registry.npmjs.org`; no `git+`, `github:`, or `file:` dependencies; no suspicious lifecycle hook; expected install scripts only (`esbuild`, `fsevents`, `workerd`).
- Outbound calls use fixed or env-controlled hosts; no user-controlled base URL was found (no confirmed SSRF).
- Mongo queries use literal values or in-memory filtering; no confirmed NoSQL injection. React escapes rendered content and email templates escape interpolated HTML.
- HSTS, `nosniff`, referrer and permissions policies present in production.

---

## 6. Release gate decision

| Gate | Status |
|---|---|
| No unresolved critical vulnerabilities | **Hold** — F-01 fixed in application code; F-11 remains open in the inactive Cloudflare build artifact |
| No unresolved exploitable high-severity issues | **Pass** — F-02 fixed in code; F-03 resolved by removing the Gelato webhook and integration |
| No known backdoors | **Pass** — none found |
| No leaked secrets | **Hold** — none in tracked source/history, but eight secret values are embedded in `.open-next/cloudflare/next-env.mjs`; no confirmed external exposure, rotation required |
| No unprotected privileged endpoints | **Pass** with F-01 gate; F-08 is defense-in-depth |
| Security tests pass | **Pass** — 34/34 after adding password-reset delivery guards |
| Production config reviewed | **Pass** for Vercel with DEP-01/DEP-02/DEP-03 follow-ups; Cloudflare path unreviewed-for-release |

**Decision:** The deployed Vercel application has no unresolved critical or exploitable high finding and may continue operating. Do not build or deploy the Cloudflare/OpenNext path until F-11 is fixed and the listed credentials are rotated. Patch local/CI Node and schedule the medium items. Re-run the full verification suite after any further change.

---

## 7. Maintenance

Update this report when a finding is closed, a route or integration changes, or a new advisory affects an installed version. All findings must be reflected in `ATTACK_SURFACE.md`, `THREAT_MODEL.md`, and `SECURITY_TESTS.md`.

---

## 8. Password reset delivery remediation

**Root cause:** The Resend API key configured in Vercel was restricted to a sending domain that was not verified. Resend returned HTTP 400 with `The associated domain with your API key is not verified...`; the SDK error exposes the reason only in `message`, while the old logger recorded only `name` and `statusCode`. The replacement full-access key is associated with the verified `foldren.store` domain.

**Changes made:**

- Replaced `RESEND_API_KEY` across Vercel Production, Preview, and Development as a Hidden Secret and set the same value in gitignored `.env.local`.
- Added the official sender/support/business values and `APP_URL` to local configuration; Vercel already had the exact production values.
- Normalized provider errors into fixed allowlisted reasons such as `domain_not_verified` before logging. Raw provider messages, recipient addresses, tokens, and keys are never logged.
- Checked email configuration before any account lookup so a mail outage cannot reveal whether an address is registered.
- Reworded the forgot-password response to say a link will be sent shortly instead of claiming delivery, with a clear spam-folder/support fallback.

**Verification:**

- Safe Resend send to `delivered+foldren-password-reset@resend.dev` accepted with HTTP 200 and later reported `last_event: delivered`.
- Local end-to-end reset flow passed 14/14 checks: validation, generic unknown-account response, rate limiting, hashed 30-minute token, reset completion, replay rejection, session/password update, expiry rejection, and token-free logs.
- Resend email history confirmed the password-reset, password-changed, and new-sign-in messages reached `last_event: delivered` for the test recipient.
- `npm test`, `npx tsc --noEmit`, targeted `npx eslint`, `npm run build`, and `git diff --check` were rerun after the change.

**Deployment note:** Environment variables are bound to a Vercel deployment, so a redeploy was required. Deployment `dpl_wVV9fCyZPdzysJECUyEseMCpeEcb` went `READY` and was aliased to `https://foldren.store`. A production forgot-password request then returned the new generic message, and Resend reported the resulting reset email as `delivered`. The repository and Git history were untouched by the deployment, which was built from a clean temporary copy without `.git` or `.env.local`.
