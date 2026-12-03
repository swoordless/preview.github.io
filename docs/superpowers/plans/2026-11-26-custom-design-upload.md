# Custom Design Upload Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a private, validated artwork upload flow that carries the chosen case variant through cart and checkout into an order marked for manual fulfillment.

**Architecture:** Upload directly from the browser to a private Vercel Blob object using a short-lived presigned PUT URL, then verify the bytes server-side and issue an HMAC-signed design reference. That reference travels in the localStorage cart and payment payloads, is re-verified by `prepareCheckout`, and is stored on the order. Custom orders skip Printify so artwork is not silently ignored.

**Tech Stack:** Next.js 16.4.6 App Router, React 19, TypeScript, Tailwind 4, `@vercel/blob` 2.9, Node crypto, Node's built-in test runner.

**Spec:** `docs/superpowers/specs/2026-11-26-custom-design-upload-design.md`

## Global Constraints

- Use only existing dependencies; add no npm package.
- Private Blob only: no `access: "public"` in any new code.
- Maximum file size is exactly `10 * 1024 * 1024` bytes.
- Accepted files: `.png`, `.jpg`, `.jpeg`, `.svg`, `.pdf`; declared MIME, extension and bytes must agree.
- Do not trust client `file.type`, extension, filename or price.
- Design tokens carry no filename, email, address, phone, payment data or Blob credentials.
- Keep ordinary cart ids as `productId:colorSlug:phoneModelId:finishSlug`; custom ids add a design discriminator.
- Keep cart key `forma:cart:v1`, finish options, payments, auth, email flows and Printify mapping untouched except for skipping custom orders.
- No commits, pushes, PRs, merges, production logins, purchases or customer-data changes.
- No preview deployment or production deployment without explicit user confirmation.
- No secrets or customer data in logs, frontend code, response text, URLs, analytics or committed files.
- Read relevant `node_modules/next/dist/docs/` guides before writing Next.js code; route handlers and redirecting guides are already known.
- Every task ends with a verification checkpoint, never a commit.

## Review Focus

- Oversized or mismatched file: a 10 MB-plus upload, or a PNG-named PDF, must be rejected before a design token is issued — pinned in Task 1 by `normalizeCustomDesignFile` and `validateCustomDesignBytes`, and in Task 2 by finalize route source guards.
- SVG abuse: scripts, event handlers, `foreignObject` and external references must not become an accepted preview — pinned in Task 1 by `sanitizeSvg` tests.
- Blob path tampering: a token for one private path must not authorize a different path, and the preview token must never appear in a URL — pinned in Task 1 by token tamper/path tests and Task 5 by thumbnail source guards.
- Two artworks on one variant: custom cart lines must not collapse into one line — pinned in Task 3 by `createLineId` and `normalizeCartLines` tests.
- Silent stock printing: a paid custom order must not be sent to Printify without artwork — pinned in Task 4 by fulfillment source guards and order schema tests.

---

### Task 1: Custom design contracts, validation and token

**Files:**
- Create: `src/lib/custom-design/types.ts`
- Create: `src/lib/custom-design/validation.ts`
- Create: `src/lib/custom-design/token.ts`
- Test: `tests/custom-design.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `export interface CustomDesignRef { pathname: string; token: string; contentType: string; size: number; filename: string; extension: string }`
  - `export function isCustomDesignRef(value: unknown): value is CustomDesignRef`
  - `export const CUSTOM_DESIGN_MAX_BYTES: number`
  - `export const CUSTOM_DESIGN_ACCEPT: string`
  - `export function normalizeCustomDesignFile(input: { name: string; type: string; size: number }): { extension: string; contentType: string } | null`
  - `export function safeCustomDesignFilename(name: string): string`
  - `export function detectCustomDesignExtension(bytes: Uint8Array): string | null`
  - `export function sanitizeSvg(source: string): string | null`
  - `export function validateCustomDesignBytes(bytes: Uint8Array, declared: { extension: string; contentType: string }): { extension: string; contentType: string } | null`
  - `export interface CustomDesignTokenPayload { pathname: string; contentType: string; size: number; iat: number }`
  - `export function signDesignToken(payload: CustomDesignTokenPayload): string`
  - `export function verifyDesignToken(token: string): CustomDesignTokenPayload | null`

- [ ] **Step 1: Write the failing tests**

Add `describe("custom design contracts")` to `tests/custom-design.test.mjs`. Use `process.env.AUTH_SECRET = "test-only-secret-with-at-least-thirty-two-characters";` before dynamic import of the token module. Assert:
- `normalizeCustomDesignFile({ name: "art.PNG", type: "image/png", size: 10 })` returns `{ extension: "png", contentType: "image/png" }`; `"art.png"` with `application/pdf` returns `null`; size `CUSTOM_DESIGN_MAX_BYTES + 1` returns `null`.
- `safeCustomDesignFilename("../../a/b?c.png")` returns `"b_c.png"` and never contains `/` or `\`.
- `detectCustomDesignExtension(Uint8Array.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))` returns `"png"`; `Uint8Array.from([0x25,0x50,0x44,0x46,0x2d])` returns `"pdf"`; plain HTML returns `null`.
- `validateCustomDesignBytes` rejects an extension/MIME pair whose bytes disagree, including JPEG bytes declared as PNG.
- `sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')` returns `null`; an `<svg>` with `onload=` returns `null`; a plain `<svg>` with a `<rect>` returns the source.
- `verifyDesignToken(signDesignToken(payload))` deep-equals the payload; changing one character in the signature returns `null`; a payload with `pathname: "other/secret.png"` verifies to `null`.
- `isCustomDesignRef` accepts a well-formed ref and rejects one with `pathname: "admin/secret.png"`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --test-name-pattern="custom design contracts"`
Expected: FAIL because the new modules do not exist.

- [ ] **Step 3: Implement the three modules**

Implement exactly the exports listed above. Use a strict extension/MIME map, magic-byte checks, conservative rejection for SVG, `createHmac("sha256", AUTH_SECRET)` with `timingSafeEqual`, base64url segments, a 30-day token TTL, and a `^custom-design/[0-9a-f-]{36}\.(png|jpe?g|svg|pdf)$` pathname guard. Never log or echo raw errors.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --test-name-pattern="custom design contracts"`
Expected: PASS.

- [ ] **Step 5: Verification checkpoint — do not commit**

Run: `npm test` and `npx tsc --noEmit`. Expected: full suite PASS, typecheck clean. Do not commit.

---

### Task 2: Private upload, finalize and preview routes

**Files:**
- Create: `src/app/api/custom-design/upload-url/route.ts`
- Create: `src/app/api/custom-design/finalize/route.ts`
- Create: `src/app/api/custom-design/preview/route.ts`
- Test: `tests/custom-design.test.mjs`

**Interfaces:**
- Consumes: Task 1 validation/token exports.
- Produces: three `POST` route handlers that exchange JSON only; no client-visible Blob credentials or public URLs.

- [ ] **Step 1: Write the failing route tests**

Add `describe("custom design routes")`. Read the three route files and assert:
- `upload-url` imports `issueSignedToken` and `presignUrl`, calls `guard(` before parsing the body, uses `access: "private"`, `maximumSizeInBytes`, and never contains `access: "public"` or `getDownloadUrl`.
- `finalize` calls `guard(`, `validateCustomDesignBytes`, `signDesignToken` and `del(`, and rejects a mismatched byte/type pair before returning a token.
- `preview` calls `guard(`, `verifyDesignToken`, reads with `access: "private"`, returns `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`, and contains neither `token=` in a URL nor `redirect(`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --test-name-pattern="custom design routes"`
Expected: FAIL because the route files do not exist.

- [ ] **Step 3: Implement the routes**

`upload-url`: validate metadata via `normalizeCustomDesignFile`, generate `custom-design/${randomUUID()}.${extension}`, issue a 15-minute `put` token constrained to that pathname/content type/size, presign it for private access, return `{ uploadUrl, pathname, expiresAt }`.

`finalize`: validate the JSON body and pathname, read the private blob with `get(pathname, { access: "private" })`, buffer it, call `validateCustomDesignBytes`, re-upload sanitized SVG with `put(..., { access: "private", allowOverwrite: true })`, sign the token, return `{ design: CustomDesignRef }`, and best-effort `del` on any failure.

`preview`: verify the token from the JSON body, read the private blob, stream it with `Content-Type`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox` and `Referrer-Policy: no-referrer`.

All routes export `runtime = "nodejs"` and return only fixed public error strings.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --test-name-pattern="custom design routes"`
Expected: PASS.

- [ ] **Step 5: Verification checkpoint — do not commit**

Run: `npm test`, `npx tsc --noEmit`, and targeted `npx eslint` on the new route files. Expected: PASS/clean. Do not commit.

---

### Task 3: Cart identity, design references and thumbnail

**Files:**
- Modify: `src/lib/cart/types.ts`
- Create: `src/components/storefront/custom-design-thumbnail.tsx`
- Modify: `src/components/cart/cart-line-row.tsx`
- Test: `tests/custom-design.test.mjs`

**Interfaces:**
- Consumes: Task 1 `CustomDesignRef` and `isCustomDesignRef`.
- Produces:
  - `createLineId(productId, colorSlug, phoneModelId, finishSlug?, designKey?)` — unchanged four-part id when no `designKey`, otherwise appends `:custom:<designKey>`.
  - `CartLine.design?: CustomDesignRef`; `NewCartLine` inherits it.
  - `CustomDesignThumbnail({ design, className? })` fetches the preview route with the token in a POST body and renders an `<img>` from an object URL.

- [ ] **Step 1: Write the failing cart tests**

Add `describe("custom design cart lines")`. Assert:
- `createLineId("p", "c", "m", "glossy")` is still `"p:c:m:glossy"`.
- `toCartLine({ ...line, design }, 1).id` differs from the same line with a different `design.pathname`.
- `normalizeCartLines([lineWithDesignA, lineWithDesignB])` keeps two lines; the same design twice merges and sums quantity.
- `normalizeCartLine({ ...line, design: { pathname: "admin/secret.png" } })` returns `null`.
- Source-guard `custom-design-thumbnail.tsx` for `fetch("/api/custom-design/preview"`, `body: JSON.stringify({ token`, and `URL.createObjectURL`; assert it does not interpolate the token into a URL.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --test-name-pattern="custom design cart lines"`
Expected: FAIL.

- [ ] **Step 3: Implement cart and thumbnail changes**

Extend `CartLine` with optional `design`. Extend `createLineId` with an optional fifth `designKey`; pass `input.design?.pathname` from `toCartLine`. In `normalizeCartLine`, reject a present-but-invalid design, normalize a valid one, and rebuild the id with `design.pathname`. Render `CustomDesignThumbnail` in `CartLineRow` when `line.design` exists, with the filename as a small caption.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --test-name-pattern="custom design cart lines"` and then `npm test`. Expected: PASS.

- [ ] **Step 5: Verification checkpoint — do not commit**

Run: `npx tsc --noEmit` and targeted `npx eslint` on changed files. Expected: clean. Do not commit.

---

### Task 4: Checkout, order schema and manual fulfillment

**Files:**
- Modify: `src/lib/orders/prepare-checkout.ts`
- Modify: `src/lib/db/models/order.ts`
- Modify: `src/components/checkout/paypal-checkout.tsx`
- Modify: `src/components/checkout/stripe-checkout.tsx`
- Modify: `src/lib/orders/fulfillment.ts`
- Modify: `src/app/admin/orders/page.tsx`
- Modify: `src/app/(storefront)/account/orders/page.tsx`
- Test: `tests/custom-design.test.mjs`

**Interfaces:**
- Consumes: Task 1 token exports and Task 3 `CustomDesignRef`.
- Produces:
  - `export function validateIncomingDesign(value: unknown): CustomDesignRef | undefined`
  - `OrderItemInput.design?: CustomDesignRef`
  - `PreparedCheckout.items` and `.cartLines` preserve a verified design.

- [ ] **Step 1: Write the failing tests**

Add `describe("custom design checkout")`. Assert:
- `validateIncomingDesign` returns a ref for a token signed with the test secret and throws `CheckoutValidationError` for a tampered token or a token for an invalid pathname.
- Source guards: `prepare-checkout.ts` calls `validateIncomingDesign(rawLine.design)` and `createLineId(..., item.design?.pathname)`; both payment components send `design: l.design` / `design: line.design`; `order.ts` has an optional nested `design` schema with `pathname`, `token`, `contentType`, `size`, `filename`, `extension`; `fulfillment.ts` returns `manual (custom artwork)` before calling `createPrintifyOrder`; admin orders renders a manual-artwork badge when `item.design` exists.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --test-name-pattern="custom design checkout"`
Expected: FAIL.

- [ ] **Step 3: Implement the wiring**

Add the helper and validation to `prepareCheckout`. Reject invalid design tokens with a fixed customer-facing message. Include the verified design on each `OrderItemInput`, in the presentation id, and in rebuilt cart lines. Add the optional nested schema to the order model. Send `design` from both checkout clients. In `fulfillOrder`, if any item has a design, set `gelatoStatus = "manual (custom artwork)"` and return before any provider call. Show a `Manual artwork` badge and the filename in admin and account order lists.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --test-name-pattern="custom design checkout"`, then `npm test`, `npx tsc --noEmit`. Expected: PASS/clean.

- [ ] **Step 5: Verification checkpoint — do not commit**

Run targeted `npx eslint` on changed files and `git diff --check`. Expected: clean apart from pre-existing CRLF warnings. Do not commit.

---

### Task 5: Custom design page, preview state and CTAs

**Files:**
- Create: `src/app/(storefront)/custom-design/page.tsx`
- Create: `src/components/storefront/custom-design-page.tsx`
- Modify: `src/components/storefront/product-detail.tsx`
- Modify: `src/app/(storefront)/page.tsx`
- Modify: `src/app/sitemap.ts`
- Test: `tests/custom-design.test.mjs`

**Interfaces:**
- Consumes: Task 2 routes, Task 3 cart line shape.
- Produces: `/custom-design` server page and a client upload/workflow component.

- [ ] **Step 1: Write the failing UI tests**

Add `describe("custom design page")`. Read the new files and assert:
- The page exports `metadata` with title `Create your own design`.
- The component contains exact copy `Upload your design`, `Upload your artwork to personalize your phone case.`, `Choose file`, `PNG, JPG, JPEG, SVG or PDF · up to 10MB`, `Remove`, `Replace`, and `Continue to checkout`.
- The component has `accept={CUSTOM_DESIGN_ACCEPT}`, `onDragOver`, `onDrop`, `type="file"`, `disabled={!design || !variantReady}`, and calls `addItem` with `design`.
- `product-detail.tsx` links to `/custom-design` with the exact label `Create your own design`; homepage links to `/custom-design` with `Customize your own`; sitemap includes `/custom-design`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --test-name-pattern="custom design page"`
Expected: FAIL.

- [ ] **Step 3: Implement the page and CTAs**

Server page reads `searchParams` for `product`, `phoneModel`, `finish` and `color`, loads active products, and passes a resolved product/variant plus product options to the client component. Client component: drag-and-drop and browse; client validation; upload-url → PUT → finalize; progress state; preview via `CustomDesignThumbnail`; file name and size; remove and replace; product/model/finish summary; Continue disabled until a valid design and variant exist, then `addItem(...)` and `router.push("/checkout")`. Use the existing `Select` component where a variant is missing and Tailwind utility classes already used in the storefront.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --test-name-pattern="custom design page"`, then `npm test`, `npx tsc --noEmit`. Expected: PASS/clean.

- [ ] **Step 5: Verification checkpoint — do not commit**

Run targeted `npx eslint` on changed files. Expected: clean. Do not commit.

---

### Task 6: Full verification

**Files:** none.

- [ ] **Step 1: Run the full suite**

Run: `npm test`
Expected: all tests PASS, including the pre-existing finish and security suites.

- [ ] **Step 2: Typecheck and lint**

Run: `npx tsc --noEmit` and `npm run lint`
Expected: no type errors; no new lint errors.

- [ ] **Step 3: Build**

Run: `npm run build`
Expected: successful production build.

- [ ] **Step 4: Diff hygiene**

Run: `git diff --check` and `git status --short`.
Expected: no whitespace errors beyond pre-existing CRLF notes; no commits made; no secrets or `.env` files added.

- [ ] **Step 5: Report**

Summarize files changed, verification results, and that no deployment or commit was made.
