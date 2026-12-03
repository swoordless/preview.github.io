# Account Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the standalone account password card with an admin/checkout-style Settings area that edits personal details, a saved default shipping address, and the password, then show it on a Vercel Preview deployment.

**Architecture:** Add shared address/profile contracts in `src/lib/account` and `src/lib/commerce`, persist one nested `shippingAddress` plus a root `phone` on the existing user document, expose a same-origin authenticated profile API, and build a server-rendered `/account/settings` page with focused client forms. Checkout reads the saved address on the server and prefills its existing local address state without changing payment validation.

**Tech Stack:** Next.js 16.4.6 App Router, React 19, TypeScript, Tailwind 4, Zod 4, React Hook Form, Mongoose 9, Node's built-in test runner.

**Spec:** `docs/design/account-settings.md`

## Global Constraints

- Product name is `Foldren`; studio label is `Foldren Studio`.
- Preserve the session cookie name `forma_session`.
- Preserve cart key `forma:cart:v1`, Stripe intent key `forma.stripe.intent`, and intent prefix `forma-intent-…`.
- Preserve Vercel alias `https://forma-storefront-inky.vercel.app`.
- Use Geist and Geist Mono only for typography; do not introduce another font family.
- Official mailboxes are `notifications@foldren.store`, `contact@foldren.store`, and `studio@foldren.store`; official addresses must never be recipients.
- Preserve manual email/password auth and Google OAuth. Do not introduce Auth.js / next-auth.
- No secrets, reset tokens, recipient data, or message bodies in logs, frontend code, responses, or committed files.
- Never log request bodies, names, emails, addresses, or phone numbers.
- Email changes remain support-assisted; do not add an email-edit field or claim email was changed.
- Google-only accounts have no password to change in this iteration; do not add a password-creation flow.
- Checkout payment must use exactly the address that was saved for that checkout visit.
- Preview deployment first. No production deploy, commit, push, merge, or PR without explicit user confirmation.
- Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code, per `AGENTS.md`.
- Every task ends with a verification checkpoint, not a commit, until commit authorization is given.

## Review Focus

- Cross-account update: a body-supplied user id must never become the database filter — pinned in Task 3 by `buildProfileUpdate` asserting `filter._id` is the session id and the update contains no `email`, `passwordHash`, or `role`.
- Invalid country input: `"USA"`, `"U1"`, and whitespace-only values must be rejected, while `" us "` normalizes to `"US"` — pinned in Task 2 by `accountProfileSchema` tests.
- Stale prefilled address: editing any prefilled checkout field must disable payment until the address is saved again — pinned in Task 1 by `checkoutAddressMatches` and in Task 6 by wiring it into `CheckoutPlaceholder`.
- Google-only password card: `hasPassword: false` must render an explanation, not password fields, and the API must still reject password changes — pinned in Task 3 by `passwordCardMode` tests and Task 5 by settings page tests.
- PII leakage: no address, phone, email, or token may enter logs, analytics, URLs, or fixed response strings — pinned in Task 3 by `PROFILE_MESSAGES` tests, Task 4 by route source guards, and Task 5 by form source guards.

---

### Task 1: Shared checkout address helpers

**Files:**
- Create: `src/lib/commerce/address.ts`
- Test: `tests/account-settings.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `export interface CheckoutAddress { firstName: string; lastName: string; addressLine1: string; addressLine2: string; city: string; state: string; postCode: string; country: string; email: string; phone: string }`
  - `export function emptyCheckoutAddress(email: string): CheckoutAddress`
  - `export function normalizeCheckoutAddress(address: CheckoutAddress): CheckoutAddress`
  - `export function isCompleteCheckoutAddress(address: CheckoutAddress): boolean`
  - `export function checkoutAddressMatches(saved: CheckoutAddress, draft: CheckoutAddress): boolean`

- [ ] **Step 1: Write the failing checkout address tests**

Add to `tests/account-settings.test.mjs`:

```js
describe("checkout address helpers", () => {
  it("builds a complete empty draft from the signed-in email", async () => {
    const { emptyCheckoutAddress, isCompleteCheckoutAddress } = await import(
      "../src/lib/commerce/address.ts"
    );
    const address = emptyCheckoutAddress("Ada@example.com");

    assert.equal(address.email, "Ada@example.com");
    assert.equal(address.country, "US");
    assert.equal(isCompleteCheckoutAddress(address), false);
  });

  it("normalizes whitespace and country case before comparing", async () => {
    const { emptyCheckoutAddress, normalizeCheckoutAddress, checkoutAddressMatches } =
      await import("../src/lib/commerce/address.ts");
    const saved = normalizeCheckoutAddress({
      ...emptyCheckoutAddress("ada@example.com"),
      firstName: "Ada",
      lastName: "Lovelace",
      addressLine1: "12 Mercer Street",
      city: "Brooklyn",
      postCode: "11201",
      country: "us",
    });

    assert.equal(saved.country, "US");
    assert.equal(
      checkoutAddressMatches(saved, { ...saved, city: " Brooklyn " }),
      true,
    );
    assert.equal(checkoutAddressMatches(saved, { ...saved, city: "Queens" }), false);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --test-name-pattern="checkout address helpers"`  
Expected: FAIL because `../src/lib/commerce/address.ts` does not exist.

- [ ] **Step 3: Implement `src/lib/commerce/address.ts`**

Implement exactly the five exports listed in Interfaces. `normalizeCheckoutAddress` trims every string field and uppercases `country`. `isCompleteCheckoutAddress` requires trimmed `firstName`, `lastName`, `addressLine1`, `city`, `postCode`, `email`, and a two-letter `country`. `checkoutAddressMatches` compares normalized drafts field by field. Treat absent optional fields as `""`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --test-name-pattern="checkout address helpers"`  
Expected: PASS.

- [ ] **Step 5: Verification checkpoint — do not commit**

Run: `git status --short` and confirm only the new source/test files are changed. Do not commit.

---

### Task 2: Profile validation schema and user fields

**Files:**
- Create: `src/lib/account/validation.ts`
- Modify: `src/lib/db/models/user.ts`
- Test: `tests/account-settings.test.mjs`

**Interfaces:**
- Consumes: `normalizeCountry` from `src/lib/commerce/shipping.ts`.
- Produces:
  - `export interface SavedShippingAddress { firstName: string; lastName: string; addressLine1: string; addressLine2: string; city: string; state: string; postCode: string; country: string; phone: string }`
  - `export const accountProfileSchema` — Zod object with root `name`, `phone`, and nested `shippingAddress`; transforms `country` with `normalizeCountry` and rejects anything that is not a two-letter code.
  - `export type AccountProfileInput = z.infer<typeof accountProfileSchema>`

- [ ] **Step 1: Write the failing schema tests**

Add to `tests/account-settings.test.mjs`:

```js
describe("account profile schema", () => {
  const valid = {
    name: "Ada Lovelace",
    phone: "+1 (555) 018-2828",
    shippingAddress: {
      firstName: "Ada",
      lastName: "Lovelace",
      addressLine1: "12 Mercer Street",
      addressLine2: "Apt 4B",
      city: "Brooklyn",
      state: "NY",
      postCode: "11201",
      country: " us ",
      phone: "+1 (555) 018-2828",
    },
  };

  it("normalizes a valid two-letter country", async () => {
    const { accountProfileSchema } = await import("../src/lib/account/validation.ts");
    const parsed = accountProfileSchema.parse(valid);

    assert.equal(parsed.shippingAddress.country, "US");
    assert.equal(parsed.name, "Ada Lovelace");
  });

  it("rejects invalid countries, bad phones, and short names", async () => {
    const { accountProfileSchema } = await import("../src/lib/account/validation.ts");

    for (const country of ["USA", "U1", "", "  "]) {
      assert.equal(
        accountProfileSchema.safeParse({
          ...valid,
          shippingAddress: { ...valid.shippingAddress, country },
        }).success,
        false,
        `accepted country ${JSON.stringify(country)}`,
      );
    }
    assert.equal(accountProfileSchema.safeParse({ ...valid, name: "A" }).success, false);
    assert.equal(
      accountProfileSchema.safeParse({ ...valid, phone: "555; DROP TABLE" }).success,
      false,
    );
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --test-name-pattern="account profile schema"`  
Expected: FAIL because `../src/lib/account/validation.ts` does not exist.

- [ ] **Step 3: Implement `src/lib/account/validation.ts`**

Define field rules exactly as in the design note: name 2–80; phone optional, max 32, characters limited to digits, spaces, `+`, `-`, `(`, `)`; address line 1 and city and postal code required; address lines max 120; state max 80; postal code max 20; country normalized through `normalizeCountry`. Optional empty strings normalize to `""` so the object always matches `SavedShippingAddress`.

- [ ] **Step 4: Add the fields to the Mongoose user schema**

In `src/lib/db/models/user.ts`, add root `phone: { type: String, trim: true, maxlength: 32 }` and nested `shippingAddress` with the eight fields from `SavedShippingAddress`, all `type: String`, trimmed, with matching maxlength values and defaults of `""` for optional fields. Do not add an index. Do not select or return password/token fields from these new paths.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm test -- --test-name-pattern="account profile schema"`  
Expected: PASS.

- [ ] **Step 6: Verification checkpoint — do not commit**

Run: `npx tsc --noEmit` and confirm no new type errors. Do not commit.

---

### Task 3: Settings read model and update builder

**Files:**
- Create: `src/lib/account/settings.ts`
- Test: `tests/account-settings.test.mjs`

**Interfaces:**
- Consumes: `AccountProfileInput`, `SavedShippingAddress` from Task 2; `CheckoutAddress`, `emptyCheckoutAddress` from Task 1.
- Produces:
  - `export const ACCOUNT_SETTINGS_SELECT = { name: 1, email: 1, phone: 1, shippingAddress: 1 } as const`
  - `export interface AccountSettings { name: string; email: string; phone: string; shippingAddress: SavedShippingAddress | null }`
  - `export async function getAccountSettings(userId: string): Promise<AccountSettings | null>`
  - `export function buildProfileUpdate(input: AccountProfileInput, userId: string): { filter: { _id: string }; update: { $set: { name: string; phone: string; shippingAddress: SavedShippingAddress } } }`
  - `export function savedAddressToCheckoutAddress(saved: SavedShippingAddress | null, email: string): CheckoutAddress`
  - `export function passwordCardMode(hasPassword: boolean): "form" | "oauth-note"`
  - `export const PROFILE_MESSAGES = { saved: "Settings saved.", unauthorized: "Sign in to update your settings.", invalid: "Check the details and try again." } as const`

- [ ] **Step 1: Write the failing settings contract tests**

Add to `tests/account-settings.test.mjs`:

```js
describe("account settings contracts", () => {
  it("uses the session id as the only update filter and saves no auth fields", async () => {
    const { buildProfileUpdate, PROFILE_MESSAGES, ACCOUNT_SETTINGS_SELECT } = await import(
      "../src/lib/account/settings.ts"
    );
    const input = {
      name: "Ada Lovelace",
      phone: "+1 555 018 2828",
      shippingAddress: {
        firstName: "Ada",
        lastName: "Lovelace",
        addressLine1: "12 Mercer Street",
        addressLine2: "",
        city: "Brooklyn",
        state: "NY",
        postCode: "11201",
        country: "US",
        phone: "",
      },
    };

    const result = buildProfileUpdate(input, "session-user-id");

    assert.deepEqual(result.filter, { _id: "session-user-id" });
    assert.equal(result.update.$set.name, input.name);
    assert.equal(result.update.$set.shippingAddress.country, "US");
    for (const forbidden of ["email", "passwordHash", "role", "passwordResetHash"]) {
      assert.equal(Object.hasOwn(result.update.$set, forbidden), false, `saved ${forbidden}`);
      assert.equal(Object.hasOwn(ACCOUNT_SETTINGS_SELECT, forbidden), false, `selected ${forbidden}`);
    }
    assert.doesNotMatch(PROFILE_MESSAGES.saved, /@/);
  });

  it("maps a missing saved address to an empty checkout draft and picks the password mode", async () => {
    const {
      savedAddressToCheckoutAddress,
      passwordCardMode,
    } = await import("../src/lib/account/settings.ts");
    const { emptyCheckoutAddress, isCompleteCheckoutAddress } = await import(
      "../src/lib/commerce/address.ts"
    );

    const draft = savedAddressToCheckoutAddress(null, "ada@example.com");
    assert.deepEqual(draft, emptyCheckoutAddress("ada@example.com"));
    assert.equal(isCompleteCheckoutAddress(draft), false);
    assert.equal(passwordCardMode(true), "form");
    assert.equal(passwordCardMode(false), "oauth-note");
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --test-name-pattern="account settings contracts"`  
Expected: FAIL because `../src/lib/account/settings.ts` does not exist.

- [ ] **Step 3: Implement `src/lib/account/settings.ts`**

Implement exactly the exports listed in Interfaces. `getAccountSettings` connects to MongoDB only when configured, uses `User.findById(userId).select(ACCOUNT_SETTINGS_SELECT).lean()`, and returns `null` when no user exists. Normalize a missing or partial stored address to `null` unless it has all required address fields. `savedAddressToCheckoutAddress` fills `email` from the signed-in user and uses `emptyCheckoutAddress(email)` when no saved address exists.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --test-name-pattern="account settings contracts"`  
Expected: PASS.

- [ ] **Step 5: Verification checkpoint — do not commit**

Run: `npx tsc --noEmit` and confirm no new type errors. Do not commit.

---

### Task 4: Authenticated profile API route

**Files:**
- Create: `src/app/api/account/profile/route.ts`
- Test: `tests/account-settings.test.mjs`

**Interfaces:**
- Consumes: `accountProfileSchema`, `firstIssueMessage` from `src/lib/auth/validation.ts`; `buildProfileUpdate`, `PROFILE_MESSAGES` from Task 3; `getSessionUser`, `revokeUserSessions` is not used here; `clientKey`, `rateLimit`, `tooManyRequests` from `src/lib/security/rate-limit.ts`; `isSameOrigin` from `src/lib/security/request.ts`; `connectToDatabase`, `isDatabaseConfigured` from `src/lib/db/mongoose.ts`; `User` from `src/lib/db/models/user.ts`.
- Produces: `POST(request: Request)` returning `NextResponse.json` with `Cache-Control: no-store`.

- [ ] **Step 1: Write the failing route contract test**

Add to `tests/account-settings.test.mjs`:

```js
describe("profile API contract", () => {
  it("is same-origin, session-scoped, rate-limited, and free of PII logging", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync(
      new URL("../src/app/api/account/profile/route.ts", import.meta.url),
      "utf8",
    );

    assert.match(source, /isSameOrigin\(request\)/);
    assert.match(source, /getSessionUser\(\)/);
    assert.match(source, /rateLimit\(/);
    assert.match(source, /buildProfileUpdate\(parsed\.data, viewer\.id\)/);
    assert.match(source, /Cache-Control": "no-store"/);
    assert.doesNotMatch(source, /console\./);
    assert.doesNotMatch(source, /track\(/);
    assert.doesNotMatch(source, /email:\s*viewer\.email/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- --test-name-pattern="profile API contract"`  
Expected: FAIL because the route file does not exist.

- [ ] **Step 3: Implement `src/app/api/account/profile/route.ts`**

Follow the ordering in `src/app/api/auth/change-password/route.ts`: same-origin 403, in-memory rate limit keyed `account_profile:${clientKey(request)}` with `limit: 10` and `windowMs: 60 * 60 * 1000`, database 503, session 401, JSON parse 400, `accountProfileSchema.safeParse` 422 with `firstIssueMessage`, then `User.updateOne(buildProfileUpdate(parsed.data, viewer.id).filter, ...update)`. Return `{ ok: true, message: PROFILE_MESSAGES.saved }` with status 200 and `no-store`. Never include `viewer.email`, `name`, address, or phone in the response or logs.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- --test-name-pattern="profile API contract"`  
Expected: PASS.

- [ ] **Step 5: Verification checkpoint — do not commit**

Run: `npx tsc --noEmit` and confirm no new type errors. Do not commit.

---

### Task 5: Settings page, cards, and account page swap

**Files:**
- Create: `src/components/account/settings-card.tsx`
- Create: `src/components/account/account-settings-nav.tsx`
- Create: `src/components/account/profile-form.tsx`
- Create: `src/app/(storefront)/account/settings/page.tsx`
- Modify: `src/components/account/form-styles.ts`
- Modify: `src/components/account/change-password-form.tsx`
- Modify: `src/app/(storefront)/account/page.tsx`
- Test: `tests/account-settings.test.mjs`

**Interfaces:**
- Consumes: `getAccountSettings`, `passwordCardMode` from Task 3; `accountProfileSchema` from Task 2; `postJson` from `src/components/account/post-json.ts`; `requireUser` from `src/lib/auth/session.ts`.
- Produces:
  - `SettingsCard({ icon, title, description, children })` — presentational card.
  - `AccountSettingsNav({ active }: { active: "settings" })` — presentational nav; accepts no user data.
  - `ProfileForm({ initial }: { initial: AccountSettings })` — client form posting to `/api/account/profile`.
  - `GET /account/settings` server page.

- [ ] **Step 1: Write the failing UI contract tests**

Add to `tests/account-settings.test.mjs`:

```js
describe("settings page contract", () => {
  it("replaces the standalone password card and renders the three settings cards", async () => {
    const { readFileSync } = await import("node:fs");
    const account = readFileSync(
      new URL("../src/app/(storefront)/account/page.tsx", import.meta.url),
      "utf8",
    );
    const settings = readFileSync(
      new URL("../src/app/(storefront)/account/settings/page.tsx", import.meta.url),
      "utf8",
    );

    assert.doesNotMatch(account, /ChangePasswordForm/);
    assert.match(account, /href="\/account\/settings"/);
    for (const label of ["Settings", "Personal details", "Shipping address", "Password"]) {
      assert.match(settings, new RegExp(label), `missing ${label}`);
    }
    assert.match(settings, /requireUser\("\/account\/settings"\)/);
  });

  it("posts profile changes without logging or navigating with PII", async () => {
    const { readFileSync } = await import("node:fs");
    const form = readFileSync(
      new URL("../src/components/account/profile-form.tsx", import.meta.url),
      "utf8",
    );

    assert.match(form, /\/api\/account\/profile/);
    assert.doesNotMatch(form, /console\./);
    assert.doesNotMatch(form, /router\.push/);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --test-name-pattern="settings page contract"`  
Expected: FAIL because the settings page and components do not exist.

- [ ] **Step 3: Implement the presentational shell and profile form**

Create `settings-card.tsx` with a rounded white `border border-line bg-white` card, icon box, title, and description. Create `account-settings-nav.tsx` with links for Settings (active), Orders, Checkout, and Support; accept `active: "settings"` only. Create `profile-form.tsx` as a client component using `useForm` with `zodResolver(accountProfileSchema)` and `defaultValues` from `initial`; submit via `postJson("/api/account/profile", values)`; display only fixed status/error strings; call `router.refresh()` after success without pushing a URL. Do not log any values.

- [ ] **Step 4: Add settings-specific field styles and update the password form**

In `form-styles.ts`, add `settingsFieldInput` using `rounded-xl`, `h-11`, `border-control`, and existing focus/placeholder classes, and `settingsPrimaryAction` using the existing primary pill style. In `change-password-form.tsx`, switch to these two new classes. Keep the endpoint URL, schema, and redirect behavior unchanged.

- [ ] **Step 5: Create the Settings page**

Create `src/app/(storefront)/account/settings/page.tsx` as an async server component. Call `requireUser("/account/settings")`, then `getAccountSettings(user.id)`, then render a two-column shell with `AccountSettingsNav`, a signed-in aside, and three `SettingsCard`s: `ProfileForm`, the address fields included inside `ProfileForm`, and the password card. In the password card, branch on `passwordCardMode(user.hasPassword)`; render `ChangePasswordForm` for `"form"` and a fixed explanation for Google-only accounts.

- [ ] **Step 6: Swap the account page card**

In `src/app/(storefront)/account/page.tsx`, remove the `ChangePasswordForm` import and the entire `{user.hasPassword ? ...}` password section. Add a Settings link card in its place with copy “Settings — Manage your details, delivery address, and password.” Keep verification, Admin, Checkout, Orders, and Support cards unchanged.

- [ ] **Step 7: Run the tests to verify they pass**

Run: `npm test -- --test-name-pattern="settings page contract"`  
Expected: PASS.

- [ ] **Step 8: Verification checkpoint — do not commit**

Run: `npx tsc --noEmit` and confirm no new type errors. Do not commit.

---

### Task 6: Checkout prefill from saved address

**Files:**
- Modify: `src/app/(storefront)/checkout/page.tsx`
- Modify: `src/components/checkout/checkout-placeholder.tsx`
- Test: `tests/account-settings.test.mjs`

**Interfaces:**
- Consumes: `getAccountSettings`, `savedAddressToCheckoutAddress` from Task 3; `CheckoutAddress`, `emptyCheckoutAddress`, `isCompleteCheckoutAddress`, `normalizeCheckoutAddress`, `checkoutAddressMatches` from Task 1.
- Produces: `CheckoutPlaceholder({ paypalClientId?, stripePublishableKey?, initialAddress? }: { paypalClientId?: string | null; stripePublishableKey?: string | null; initialAddress?: CheckoutAddress | null })`

- [ ] **Step 1: Write the failing checkout wiring test**

Add to `tests/account-settings.test.mjs`:

```js
describe("checkout prefill wiring", () => {
  it("loads the saved address and keeps payment tied to the saved form", async () => {
    const { readFileSync } = await import("node:fs");
    const page = readFileSync(
      new URL("../src/app/(storefront)/checkout/page.tsx", import.meta.url),
      "utf8",
    );
    const checkout = readFileSync(
      new URL("../src/components/checkout/checkout-placeholder.tsx", import.meta.url),
      "utf8",
    );

    assert.match(page, /savedAddressToCheckoutAddress/);
    assert.match(page, /initialAddress=/);
    assert.match(checkout, /initialAddress/);
    assert.match(checkout, /checkoutAddressMatches/);
    assert.match(checkout, /isCompleteCheckoutAddress/);
    assert.doesNotMatch(checkout, /function savedAddressMatchesForm/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- --test-name-pattern="checkout prefill wiring"`  
Expected: FAIL because the page and component are not wired yet.

- [ ] **Step 3: Pass the saved address from the checkout page**

In `src/app/(storefront)/checkout/page.tsx`, after `await requireUser("/checkout")`, call `getAccountSettings(user.id)` and compute `initialAddress = savedAddressToCheckoutAddress(settings?.shippingAddress ?? null, user.email)`. Pass `initialAddress={initialAddress}` to `CheckoutPlaceholder` alongside the existing provider props.

- [ ] **Step 4: Use the address helpers in `CheckoutPlaceholder`**

Add the optional `initialAddress` prop. Replace the local `AddressForm` interface and `emptyAddress` constant with the imported `CheckoutAddress` type and `emptyCheckoutAddress`. Initialize `form` from `initialAddress ?? emptyCheckoutAddress("")` and initialize `address` from `initialAddress && isCompleteCheckoutAddress(initialAddress) ? normalizeCheckoutAddress(initialAddress) : null`. Replace the local `savedAddressMatchesForm` function with imported `checkoutAddressMatches`, and replace the inline completeness condition with `isCompleteCheckoutAddress(form)`. All other payment and discount behavior stays unchanged.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm test -- --test-name-pattern="checkout prefill wiring"`  
Expected: PASS.

- [ ] **Step 6: Verification checkpoint — do not commit**

Run: `npx tsc --noEmit` and confirm no new type errors. Do not commit.

---

### Task 7: Full verification pass

**Files:**
- Modify: `docs/design/account-settings.md` — change status to `implemented, preview pending`.

**Interfaces:**
- Consumes: all previous tasks.
- Produces: verification evidence for the preview handoff.

- [ ] **Step 1: Run the full test suite**

Run: `npm test`  
Expected: all tests pass.

- [ ] **Step 2: Run type checking**

Run: `npx tsc --noEmit`  
Expected: no output and exit code 0.

- [ ] **Step 3: Lint changed files**

Run:

```bash
npx eslint src/lib/commerce/address.ts src/lib/account/validation.ts src/lib/account/settings.ts src/app/api/account/profile/route.ts src/components/account/settings-card.tsx src/components/account/account-settings-nav.tsx src/components/account/profile-form.tsx src/components/account/form-styles.ts src/components/account/change-password-form.tsx "src/app/(storefront)/account/page.tsx" "src/app/(storefront)/account/settings/page.tsx" "src/app/(storefront)/checkout/page.tsx" src/components/checkout/checkout-placeholder.tsx tests/account-settings.test.mjs
```

Expected: no errors.

- [ ] **Step 4: Build the application**

Run: `npm run build`  
Expected: successful build with no route generation errors.

- [ ] **Step 5: Check the diff**

Run: `git diff --check`  
Expected: no whitespace errors. Known LF→CRLF warnings from the existing repository are acceptable if unchanged in count.

- [ ] **Step 6: Update the design note status**

Set the status line in `docs/design/account-settings.md` to `implemented, preview pending`. Do not change any other requirement in that file.

- [ ] **Step 7: Verification checkpoint — do not commit**

Run: `git status --short` and record the changed file list in your handoff message. Do not commit.

---

### Task 8: Vercel Preview deployment

**Files:**
- No repository files. Use a clean temporary copy outside the working tree.

**Interfaces:**
- Consumes: all previous tasks after Task 7 passes.
- Produces: Preview deployment URL for user review.

- [ ] **Step 1: Confirm preview authorization is still valid**

The original request already authorizes a Preview deployment. Restate that production remains excluded; if the user has since asked to stop or changed scope, do not deploy.

- [ ] **Step 2: Create a clean deployment copy**

Copy the repository to a fresh temporary directory, excluding `.git`, `.env.local`, and any generated Cloudflare/OpenNext directories. Verify with `Get-ChildItem -Force` that `.git` and `.env.local` are absent.

- [ ] **Step 3: Deploy to Preview**

From the clean copy, run:

```bash
vercel deploy
```

Do not pass `--prod`. Record the returned Preview URL and deployment id.

- [ ] **Step 4: Smoke-check the Preview**

Open or fetch the Preview URL and verify `/account/settings` redirects anonymous visitors to sign in, `/account` still renders, and `/checkout` still renders. Do not sign in as a real customer and do not mutate production data.

- [ ] **Step 5: Hand off for review**

Report the Preview URL, deployment id, changed files, and every verification command result. State explicitly that production was not deployed and nothing was committed.

---

## Self-Review Notes

- Spec coverage: account page card removal, Settings page, personal details, address, password, checkout prefill, validation, auth ownership, PII controls, Preview-first gate, and all acceptance criteria have owning tasks.
- Type consistency: `SavedShippingAddress`, `CheckoutAddress`, `AccountProfileInput`, `AccountSettings`, and `CheckoutPlaceholder` props use the same field names in every task.
- Review focus: each listed failure mode has a concrete test in its owning task.
- No commit steps are included because the user explicitly forbade commits without confirmation.
