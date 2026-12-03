# Foldren Security Tests

**Audited:** 2026-11-24  
**Scope:** Local source, dependency versions, and read-only production response headers.  
**Rule:** No destructive requests, no real logins, no purchases, no password resets, and no production data mutation were performed.

---

## 1. Automated test suite

Command: `npm test` (`node --import ./tests/ts-register.mjs --test tests/*.test.mjs`)

| Test file | Coverage | Result |
|---|---|---|
| `tests/email-security.test.mjs` | Opaque token generation, token hashing, expiry, auth request validation, Resend config, official mailboxes, safe link origin, error redaction, HTML escaping, OTP/newsletter templates | Pass |
| `tests/verification-experience.test.mjs` | Exact verification copy, Outlook-safe layout, canonical links, verification eligibility, token outcome mapping, safe redirects, trusted rate-limit client identity, retry response | Pass |
| `tests/security-regressions.test.mjs` | Admin verification gate, order object-level authorization, removed-provider guards, Printify preservation | Pass |

**Current result:** 34 tests / 13 suites, all passing (25 pre-existing + 7 removal/authorization regressions + 2 password-reset delivery guards).

### New regression tests

| Finding | Test | Asserts |
|---|---|---|
| F-01 | Admin access requires verified inbox ownership | Unverified password admin denied; verified password admin and provider-verified OAuth admin allowed; customer role never gains admin |
| F-02 | Order object-level authorization | Only the owning session user matches; missing/null/empty sides fail closed |
| Removal | Deleted provider paths, code, and env vars stay absent | `src/` contains no Gelato/Spreadconnect integration references and `.env.example` has no provider keys; legacy `gelatoOrderId`/`gelatoStatus` fields remain allowed |
| Removal | Printify fulfillment survives | `fulfillOrder` still resolves Printify product/variant IDs and calls `createPrintifyOrder`; `PRINTIFY_API_TOKEN` remains documented |
| Password reset | Domain verification failures stay sanitized | A raw Resend message is reduced to `domain_not_verified` in logs; recipient, key, and provider text are absent |
| Password reset | Delivery response stays non-enumerating | The route checks email configuration before account lookup and never claims a message was definitely sent |

These tests exercise pure policy modules and static source checks, so they run without MongoDB, network access, or credentials.

The audit-era Gelato webhook regression tests were removed with the deleted integration and replaced by static removal guards. F-03 is resolved by eliminating the attack surface, not by an operator-configured secret.

### Local password-reset flow verification

A temporary, isolated Resend test recipient (`delivered+foldren-e2e-*@resend.dev`) and a disposable local account were used; no production account or inbox was changed. The flow passed 14/14 checks: invalid-email rejection (422), generic unknown-account response (200), rate limiting (429), account registration, safe reset response, reset email present in Resend, token hash-only storage, ~30-minute expiry, reset completion (200), replay rejection (400), new-password sign-in (200), second request acceptance, second email retrieval, and expired-token rejection (410). Resend later reported `last_event: delivered` for the reset, password-changed, and new-sign-in messages. The disposable account and all temporary scripts were removed afterward.

---

## 2. Static verification

| Command | Result |
|---|---|
| `npx tsc --noEmit` | Clean |
| `npx eslint` on all changed security files | Clean |
| `npm run build` | Clean — Next.js 16.4.6 production build, 69 static pages generated after provider pages were removed |
| `git diff --check` | Clean apart from known LF→CRLF working-copy warnings |
| `npm audit --json` | 16 findings: 0 critical, 4 high, 12 moderate — see `DEPENDENCY_AUDIT.md` for applicability |
| Tracked secret grep (`rk_live_`, `sk_live_`, `mongodb+srv://`, `whsec_`) | No live-secret patterns in tracked source; matches are placeholders in `.env.example` and key-format docs in `src/lib/stripe/config.ts` |
| `git log --all --oneline -- .wrangler .env.local .open-next` | No git history for secret-bearing paths |
| `node scripts/check-bundle-secrets.mjs` | **Fails (exit 1)** — eight secret variables embedded in `.open-next/cloudflare/next-env.mjs`; prints paths and names only, never values. See F-11. |
| Outbound-host review | No user-controlled base URL found; no confirmed SSRF |
| Dynamic execution review | No `eval`, `new Function`, `child_process`, dynamic script loading, cron jobs, or obfuscated backdoor endpoints in `src` |
| Dependency supply-chain review | All 958 lockfile URLs are `registry.npmjs.org`; no `git+`/`github:`/`file:` deps or suspicious lifecycle hooks |
| CI workflow inventory | No `.github/workflows/*` files present |

---

## 3. Read-only production verification

Production host: `https://foldren.store`

| Check | Result |
|---|---|
| Home `GET /` | `200` |
| `/contact` | `200`; contains `contact@foldren.store` and `studio@foldren.store`; no `hello@foldren.studio` |
| `/privacy` | `200` |
| `/api/db/health` | `200 {"ok":true,"readyState":1}` |
| `/account/forgot-password` | `200` on deployment `dpl_wVV9fCyZPdzysJECUyEseMCpeEcb` |
| `/verify-email?token=invalid` | `200` (renders error state, no crash) |
| `/robots.txt` | `200` |
| Forgot-password production request | `200` with the new non-enumerating message; Resend reported the resulting reset email as `delivered` |
| Removed provider routes | `/api/gelato/webhook`, `/admin/gelato`, `/api/admin/spreadconnect` all `404` |
| Security headers | HSTS `max-age=63072000; includeSubDomains; preload`; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` restricts camera/microphone/geolocation/browsing-topics; `X-Frame-Options: SAMEORIGIN` |
| CSP | `Content-Security-Policy-Report-Only` only; allows `'unsafe-inline'` and `'unsafe-eval'` — monitoring, not enforcement |

---

## 4. Controls verified present in source

- Sessions: 256-bit random token, SHA-256 hash at rest, httpOnly, SameSite=Lax, Secure in production, 30-day expiry checked on every read.
- Passwords: `scrypt` with per-user salt and timing-safe verification.
- Email/reset tokens: 256-bit random, hashed at rest, 24h/30m TTL, atomic single-use consumption.
- Google OAuth: signed state, PKCE S256, nonce comparison, state consumed before provider calls, no email-only account linking.
- Checkout: client cart prices ignored; catalog and shipping rules rebuilt server-side; discounts re-resolved at charge time.
- Payments: provider amount must equal stored order total; atomic `findOneAndUpdate` claim prevents double settlement; failed events never overwrite captured/refunded orders.
- Stripe webhook: raw-body signature verification with `STRIPE_WEBHOOK_SECRET`.
- Customer order reads: filtered by `userId` on both `/account/orders` and `/success`.
- Reviews: verified email, captured paid order containing the product, and one-review-per-product enforced on write.
- Analytics: consent-gated, no PII fields emitted.
- Email delivery: server-built links from `APP_URL`; no token, recipient, or body data logged on provider errors.

---

## 5. Explicitly not tested

- Live exploitation of any finding against production.
- Real account registration, login, Google sign-in, email verification, or password-reset completion with production credentials. A single production forgot-password request was made to confirm delivery; no reset token was used and no password was changed.
- Card or PayPal charges, refunds, disputes, or fulfillment provider calls.
- Review submission, newsletter signup, assistant prompts with real API keys, or admin mutations.
- Database-backed token replay/concurrency and browser state transitions.
- Provider-internal security and managed-platform hardening.
- Automated DAST/fuzzing: `gitleaks`, `trivy`, `osv-scanner`, and `semgrep` are not installed in this environment; no external scanner was fetched or executed.

---

## 6. Coverage gaps and next tests

| Gap | Suggested test |
|---|---|
| Discount `maxUses` concurrency (F-04) | Integration test with `maxUses: 1`, N parallel settlements, assert exactly one success |
| Shared rate limiting (F-05) | Simulate two instances and assert a shared counter returns 429 after the combined limit |
| Checkout input bounds (F-06) | Fuzz oversized cart arrays and address fields; expect 400/413 before database work |
| Admin upload SVG/MIME (F-07) | Reject client-declared SVG and mismatched MIME; verify content sniffing |
| PayPal IDOR with two users | User B posts user A's PayPal order id; expect 404 and no settlement |
| Admin gate with two users | Register an allowlisted email, assert `/admin` and `/api/admin/*` denied before verification |
| Bundle secret exposure (F-11) | After remediation, `node scripts/check-bundle-secrets.mjs` must exit 0; verify deployed Worker source has no secret values |
| CSP enforcement (F-12) | After promotion to enforcing mode, assert checkout/PayPal/Stripe/analytics still work and no unjustified unsafe directives remain |
| Raw error disclosure (F-09) | Force controlled DB/provider failures and assert generic client responses plus server-side correlation logs |

Update this file whenever a security test is added or a finding is closed.
