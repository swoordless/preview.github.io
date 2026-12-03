# Account settings redesign — design note

Status: **implemented, preview pending**  
Preview artifact: `docs/previews/account-settings-mockup.html`  
Target: Vercel Preview first. No production deploy without explicit approval.

## Request

Replace the standalone “Change password” container on `/account` with a Settings area styled like the admin panel and checkout. The area must let a customer edit their personal information, shipping address, and password.

## Decision already made

- Layout: approved from the mockup — an admin/checkout-style Settings page with three cards.
- Shipping address: approved as the **default address that checkout prefills**. It remains editable per order; payment still uses the address saved for that checkout visit.

## Approach

Create `/account/settings` as the real Settings page. Keep `/account` as the account overview, but replace its password card with a Settings navigation card. The Settings page uses a left account nav and rounded white cards on the warm paper background, matching `/admin` and `/checkout`.

Alternatives considered:

1. **Expand the password card in place on `/account`** — smallest diff, but cramped and unlike the requested admin/checkout presentation.
2. **Separate `/account/settings` page** — chosen. Gives the three sections room, a clear nav target, and a natural place to add more account features later.
3. **Modal/drawer Settings** — visually compact, but poor for multi-section forms and harder to validate/restore state.

## Page structure

### `/account`

- Remove the current `ChangePasswordForm` section.
- Add a “Settings” card linking to `/account/settings`.
- Keep verification, Orders, Checkout, Support, and Admin cards unchanged.

### `/account/settings`

Server-rendered page, authenticated with `requireUser("/account/settings")`.

- Header: eyebrow `Account`, title `Settings`, short description.
- Left nav: Settings (active), Orders, Checkout, Support. Admin link only for allowlisted admins.
- Sidebar: signed-in email and member-since date.
- Three cards:
  1. **Personal details** — full name, optional phone, read-only email with support link for changes.
  2. **Shipping address** — first/last name, lines 1–2, city, state/region, postal code, two-letter country code, optional phone, and a checked-by-default “Use this as my default shipping address” option.
  3. **Password** — reuse `ChangePasswordForm` inside the new card. Google-only accounts see an explanation instead of the fields; no new “set password” flow in this iteration.

Visual note: all Settings inputs use the same 48px white pill. The save-error alert is plain red text with `role="alert"` and its written error message; it has no panel or pill.

## Data model

Add a single nested field to `src/lib/db/models/user.ts`:

```ts
shippingAddress: {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postCode: string;
  country: string; // ISO-3166 alpha-2, uppercase
  phone?: string;
}
```

Also add `phone?: string` at the user root. The account email remains the source of truth for the email shown in checkout and in the shipping address payload, so we do not store a second editable email inside the address.

No index is needed: the address is only read by `_id` through the session.

## Server interfaces

### `GET /account/settings`

- Server Component reads the session user and address directly from MongoDB.
- Passes a plain, serializable `settings` object into the client form components.
- Never passes `passwordHash`, token hashes, or reset state to the client.

### `POST /api/account/profile`

Updates `name`, `phone`, and `shippingAddress`.

- Same-origin check, session required, 401/503/422/200 responses with `Cache-Control: no-store`.
- Rate limited per client, separate from password-change attempts.
- Server-side Zod validation; browser validation is only for fast feedback.
- Country must be a two-letter code accepted by `normalizeCountry`; free-text country names are rejected.
- Uses `User.updateOne({ _id: viewer.id }, { $set: ... })` — the session id is the only ownership boundary. No body-supplied user id.
- Does not allow email changes. Response does not claim an email was changed.
- Does not log request bodies, names, addresses, phone numbers, or email addresses.

### Reused: `POST /api/auth/change-password`

No endpoint changes. It still verifies the current password, hashes the new one, clears reset tokens, revokes all sessions, sends the security notice, and redirects to `/account?notice=password-changed`.

## Checkout prefill

- `CheckoutPage` reads the saved shipping address for the signed-in user and passes it to `CheckoutPlaceholder` as `initialAddress`.
- `CheckoutPlaceholder` initializes both its visible form and the saved `address` state from that value when present and complete. Payment controls unlock immediately, as if the customer had just saved the same address.
- If the customer edits any field, the existing `savedAddressMatchesForm` guard makes the address unsaved until they click “Save address” again. This preserves the current guarantee that payment uses exactly what was shown and priced.
- The address stays editable per order; saving during checkout does not write back to the account in this iteration.

## Validation rules

- Name: 2–80 characters, trimmed.
- Phone: optional, max 32 characters, digits/space/`+`/`-`/`()` only.
- Address lines: required line 1, optional line 2, max 120 characters each.
- City/state/postal code: max 80/80/20 characters; city and postal code required.
- Country: exactly two ASCII letters, uppercase; normalized through `normalizeCountry`.
- Password: unchanged — 10 characters minimum, existing max, confirmation match on the client.

## Security and privacy

- Existing `forma_session` cookie and hashed-session model remain untouched.
- Manual email/password auth and Google OAuth remain untouched.
- No new secrets, no new email provider calls, no new analytics events.
- No PII in logs, console output, analytics, URLs, or error messages.
- All mutations require a live session and a same-origin request.
- Preview deployment only until you explicitly approve production.

## Tests

Add focused Node tests for:

- profile schema accepts a complete valid address and rejects invalid country, oversized fields, and bad phone characters;
- profile update response never echoes secrets and uses `no-store`;
- checkout prefill helper treats a complete saved address as saved, and an edited address as unsaved;
- Settings page/nav copy exists and the old standalone password card copy is removed from `/account`.

Then run:

- `npm test`
- `npx tsc --noEmit`
- targeted `npx eslint` on changed files
- `npm run build`
- `git diff --check`

## Out of scope

- Changing an account email address.
- Adding a password to a Google-only account.
- Writing checkout edits back to the saved account address.
- Shipping to multiple saved addresses.
- Production deploy, commit, push, PR, or merge.

## Acceptance criteria

1. `/account` no longer renders the standalone change-password container.
2. `/account/settings` renders the three approved cards and requires sign-in.
3. Personal details and address save successfully for the signed-in user only.
4. Password change works from Settings and still signs out all sessions.
5. A saved address prefills checkout and payment uses that exact saved value.
6. Editing the prefilled address disables payment until it is saved again.
7. No secrets or customer PII appear in logs, URLs, analytics, or source.
8. Preview deployment is reviewed by you before any production deploy.
