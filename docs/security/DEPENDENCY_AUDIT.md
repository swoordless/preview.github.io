# Foldren Dependency & CVE Audit

**Audited:** 2026-11-24  
**Scope:** Exact installed versions in `package.json` / `package-lock.json`, local runtime, and build tooling.  
**Method:** Read-only. `npm audit --json`, `npm outdated`, `npm ls`, and advisory research against GitHub Security Advisories, NVD, OSV, vendor advisories, and the CISA KEV catalog. Nothing was installed, upgraded, or mutated.

---

## 1. Summary

| Category | Result |
|---|---|
| `npm audit` | 958 dependencies; 16 vulnerabilities: **0 critical, 4 high, 12 moderate** |
| Version-applicable runtime issue | Local Node `v26.13.0` is below the November 2026 security patch `v26.13.1` |
| Version match but no demonstrated exploit path | Nested `zod@4.1.11` under `@vercel/cli-config` |
| Build/dev tooling only | `glob@13.0.7`, nested `minimatch@10.2.6` |
| Not applicable after version/config verification | React/Next RSC advisories, Mongoose, MongoDB driver, Resend/uuid, PayPal, Stripe |
| CISA KEV | No applicable known-exploited vulnerability in the installed dependency set |
| Supply-chain metadata | All 958 lockfile URLs point to `registry.npmjs.org`; no `git+`, `github:`, or `file:` dependencies; no suspicious `package.json` lifecycle hook; install scripts limited to expected dev packages (`esbuild`, `fsevents`, `workerd`) |

**Important:** `npm audit` proposed `shadcn@1.0.0`, `@vercel/blob@2.4.0`, and `@opennextjs/cloudflare@0.3.0` as "fixes". These are semver-major **downgrades** and were rejected as unsafe remediation.

---

## 2. Findings requiring action

### DEP-01 — Local Node runtime is pre-patch

| Field | Detail |
|---|---|
| Severity | Medium in this deployment model (higher for a public Node server) |
| Component | Local Node runtime / CI / `next build` / `next start` |
| Installed | `v26.13.0` |
| Fixed | `v26.13.1` (November 2026 security release) |
| Advisories | `CVE-2026-123863`, `CVE-2026-123864`, `CVE-2026-123865`, `CVE-2026-123866`, `CVE-2026-126051`, `CVE-2026-123872`, `CVE-2026-123874` (7 high); 6 medium; 3 low |
| Exploit prerequisites | Most require an attacker-reachable Node HTTP/HTTPS/HTTP2/TLS server using the affected feature; some need specific callbacks, `respondWithFile()`, mTLS policy, proxy env config, or permission-model flags |
| Applicability | Version-applicable on local dev, build, scripts, and CI. Production traffic for this project is Vercel / inactive Cloudflare `workerd`, not this Node binary. |
| Remediation | Upgrade local and CI Node to `v26.13.1` or later patched 26.x. |
| Verification | `node -v` reports `v26.13.1+`; CI/container images use the same pin. |
| Status | Open — environment action, no source change |

None of these Node CVEs appeared in the fetched CISA KEV catalog.

---

### DEP-02 — Nested vulnerable `zod` under `@vercel/cli-config`

| Field | Detail |
|---|---|
| Severity | High advisory, **not demonstrated exploitable here** |
| Advisory | `GHSA-mrhx-c7xc-m3w5` / `CVE-2023-54404` |
| Component | `node_modules/@vercel/cli-config/node_modules/zod@4.1.11` |
| Fixed | `zod 4.6.6` (root `zod@4.6.7` is already fixed) |
| CVSS | v3 `7.5`, v4 `8.2` |
| Exploit prerequisites | An application must validate an oversized attacker-controlled array with an array schema that has no length cap, causing issue-object accumulation and OOM |
| Applicability | Version match only. Reachability chain exists: `@vercel/blob@2.9.0` → `@vercel/oidc@3.8.10` → `@vercel/cli-config@0.3.1` → `zod@4.1.11`. The upload route calls `put()` without an explicit token. However, the installed `cli-config/dist/schema.zod.js` contains no `.array()` schemas and parses local Vercel config/auth JSON, not HTTP arrays. |
| Remediation | Update `@vercel/blob` / `@vercel/oidc` / `@vercel/cli-config` to a release using `zod >=4.6.6`, or use a compatible override. Do **not** downgrade `@vercel/blob`. |
| Verification | `npm ls zod @vercel/blob @vercel/oidc @vercel/cli-config`; `npm audit --json`; inspect installed cli-config schemas for `.array(`. |
| Status | Open — upgrade when a non-downgrading release is available |

---

### DEP-03 — Build-tool advisories (`glob`, `minimatch`)

| Field | Detail |
|---|---|
| Severity | Medium |
| Advisories | `GHSA-3g3m-2fjr-6pw4` / `CVE-2026-118773` (`glob@13.0.7`, fixed `14.0.2`, CVSS v4 `6.3`); `GHSA-g3hv-75wg-m249` / `CVE-2026-118764` (`minimatch@10.2.6`, fixed `11.0.1`, CVSS v4 `6.9`) |
| Exploit prerequisites | Caller uses `AbortSignal`/timeout to bound a glob walk; or attacker controls a glob pattern with `optimizationLevel >= 2`, especially `**/../` |
| Applicability | Not applicable to runtime behavior. `glob` arrives via `@opennextjs/cloudflare@1.20.18`; `minimatch` via `@ts-morph/common`, `@typescript-eslint/typescript-estree`, and `glob`. No direct import in `src/`, and no request-driven globbing was found. |
| Remediation | Upgrade dependent tooling or override `glob >=14.0.2` and `minimatch >=11.0.1`. Reject the proposed `@opennextjs/cloudflare@0.3.0` and `shadcn@1.0.0` downgrades. |
| Verification | `npm ls glob minimatch @typescript-eslint/typescript-estree shadcn ts-morph`; `npm audit --json`. |
| Status | Open — tooling upgrade |

---

## 3. Advisories checked and found not applicable

| Advisory | Installed | Fixed | Why not applicable |
|---|---|---|---|
| `CVE-2025-55182` — React Server Components pre-auth RCE (CISA KEV, CVSS `10.0`) | `next@16.4.6`, `react@19.3.0`, `react-dom@19.3.0` | RSC `19.0.1 / 19.1.2 / 19.2.1`; Next `16.0.11`, `16.1.5` | Installed Next is above patched 16.x; no standalone vulnerable `react-server-dom-*` in lockfile; no `use server` found in `src/`. |
| `GHSA-xqc2-xf4c-x3h3` / `CVE-2026-126187` — RSC deserialization RCE | Same | RSC `19.3.1`; Next `16.4.1` | Next `16.4.6` contains upstream fix; direct `react`/`react-dom` are not the listed vulnerable packages. |
| `GHSA-h3gv-c5rc-p453` / `CVE-2026-130165` — Server Functions DoS | Same | RSC `19.3.1`; Next `16.4.1` | Requires crafted Server Function requests; no `use server` found; Next above fix. |
| `GHSA-673q-mjm6-r5xr` — Next `use cache` typed-array RCE | `next@16.4.6` | `16.4.1` | Requires Cache Components and a `use cache` function returning typed arrays. `next.config.ts` does not enable `cacheComponents`; no `use cache` found. |
| `GHSA-2464-fhr4-w9xw` / `CVE-2026-96889` — Image Optimization SVG RCE | `next@16.4.6` | `16.4.1` | Above fix; no `dangerouslyAllowSVG` or `remotePatterns`; deployment is not glibc Node. |
| `GHSA-p3m5-59mp-jv5r` / `CVE-2026-94482` — Server Actions DoS | `next@16.4.6` | `16.4.1` | Requires a Server Action; none found. |
| `GHSA-f3mh-rxg3-f5g2` / `CVE-2026-119346` — Edge cookie exposure | `next@16.4.6` | `16.4.5` | Requires `NextResponse` cookie writes on Edge routes; none found. |
| `GHSA-mfr8-8qww-v76h` / `CVE-2026-119790` — `use cache` cross-root-param disclosure | `next@16.4.6` | `16.4.5` | Requires `use cache` plus `unstable_cache()` reading a root param; neither found. |
| `GHSA-pcrw-h46h-c93h` / `CVE-2026-125120` | `mongoose@9.12.1` | `9.9.2` | Installed version above the 9.x fix. |
| `GHSA-gg4r-jv3p-qx3c` / `CVE-2026-125119` | `mongoose@9.12.1` | `9.11.4` | Installed version above the 9.x fix. |
| `CVE-2026-126837` — MongoDB Node driver SRV redirection | `mongodb@7.8.0` | `7.8.0` | Installed version is the fixed release. |
| `CVE-2026-126835` — MongoDB OIDC bearer-token leak | `mongodb@7.8.0` | `7.9.0` | Requires MongoDB OIDC auth with attacker-influenced connection settings. Connection code only calls `mongoose.connect(MONGODB_URI!, CONNECT_OPTIONS)` with no OIDC/PLAIN mechanism or related properties. |
| `GHSA-prmg-mvj2-c4f7` / `CVE-2026-129929` — SASL PLAIN NUL injection | `mongodb@7.8.0` | `7.9.1` | No `authMechanism=PLAIN`, `authMechanismProperties`, or PLAIN credential construction found. |
| `GHSA-w5hq-g745-h8pq` / `CVE-2026-41907` — `uuid` buffer bounds | Not installed | `uuid 11.1.1 / 12.0.1 / 13.0.1 / 14.0.0` | Resend `6.39.0` depends on `postal-mime@2.7.6` and `standardwebhooks@1.1.1`; no `uuid` or `svix` in lockfile. |
| PayPal prototype-pollution/RCE vendor fix | `@paypal/react-paypal-js@10.6.1`, `@paypal/paypal-js@11.3.0` | React SDK `10.5.2`, core `11.2.0` | Installed versions above vendor fix; GitHub Advisories and OSV returned no advisories. |
| Stripe | `stripe@23.1.0`, `@stripe/stripe-js@10.3.0` | N/A | No published Stripe Node advisories found; lock has `qs@6.17.1`, so the old Stripe/`qs` issue is not indicated. |

The CISA KEV MongoDB entry `CVE-2025-14847` is a MongoDB **server** issue, not this client driver/mongoose application.

---

## 4. Recommended order of work

1. Upgrade local and CI Node to `v26.13.1+` (DEP-01).
2. Move off the nested vulnerable `zod` via a forward-compatible `@vercel/blob` / `@vercel/oidc` upgrade or override (DEP-02).
3. Upgrade build tooling to clear `glob` and `minimatch` advisories (DEP-03).
4. Re-run the verification commands below and confirm zero high findings.

---

## 5. Verification commands

```bash
node -v
npm audit --json
npm outdated
npm ls next react react-dom mongoose mongodb @vercel/blob @vercel/oidc @vercel/cli-config zod glob minimatch typescript-eslint
npm test
npx tsc --noEmit
npm run build
```

Target end state: no `high` audit findings, no `glob <= 14.0.1`, no `minimatch < 11.0.1`, no nested `zod < 4.6.6`, and Node `>= 26.13.1`.
