# Custom Design Upload Design

**Date:** 2026-11-26

## Intent

Foldren currently sells only fixed catalogue designs. The store needs a customer-facing route where a shopper can upload their own artwork, see it, replace or remove it, keep the selected case/device/finish, and continue to checkout with that artwork attached to the order.

## Goals

- Add `/custom-design` with a white, hairline-bordered, pill-button layout that matches the storefront and works on desktop and mobile.
- Accept PNG, JPG, JPEG, SVG and PDF up to 10 MB through drag-and-drop or a file picker.
- Validate on both client and server without trusting extension or `file.type` alone.
- Show a contained, non-distorted preview where the format is previewable; show file name and size; allow remove and replace.
- Carry the selected product, colour, phone model, finish and uploaded design through cart, checkout and order history.
- Keep paid custom orders out of automatic Printify fulfillment until artwork handoff is built; mark them for manual artwork fulfillment.

## Non-goals

- No Printify artwork upload or automatic production of custom designs in this change.
- No new storage provider or npm dependency.
- No customer account requirement for the upload itself; checkout remains signed-in only.
- No change to existing prices, finish options, cart key, payment providers or auth flows.
- No production deployment, commit, push, PR or merge.

## Constraints

- Next.js 16.4.6 App Router, React 19, TypeScript, Tailwind 4, `@vercel/blob` 2.9.
- Vercel server route bodies are limited to about 4.5 MB, so 10 MB uploads must go directly from the browser to Blob using a short-lived presigned PUT URL.
- `@vercel/blob` is configured with `BLOB_STORE_ID` and OIDC on Vercel, not `BLOB_READ_WRITE_TOKEN`; use SDK calls that support those options.
- Blob objects are private. No blob becomes public or browser-reachable without a verified app token.
- `AUTH_SECRET` is already present and strong; use it only for HMAC signing, never expose it.
- Keep cart key `forma:cart:v1`.
- Keep the four-part identity for ordinary lines; custom lines get an additional design discriminator so two different artworks do not merge.
- Payment routes must continue to rebuild prices from the catalog; an uploaded file must never influence price.
- No secrets, PII or raw provider errors in logs, frontend code, responses, URLs, analytics or committed files.

## Approaches considered

1. **Server multipart upload to Blob.** Simplest code but Vercel's ~4.5 MB request limit prevents the required 10 MB maximum. Rejected.
2. **Public Blob object with a predictable URL.** Easy preview but exposes customer artwork to anyone with the link. Rejected by the privacy requirement.
3. **Private Blob with presigned client PUT, server verification, and app-signed preview token.** Supports 10 MB, keeps objects private, and gives one validated reference that can travel through cart and order. **Chosen.**

## Decisions

- Storage path shape: `custom-design/<uuid>.<ext>` with a server-generated UUID.
- Allowed extensions and MIME types: `.png`/`image/png`, `.jpg` and `.jpeg`/`image/jpeg`, `.svg`/`image/svg+xml`, `.pdf`/`application/pdf`.
- Server reads the uploaded bytes before accepting the design. PNG/JPEG/PDF magic bytes must match the declared type. SVG must be XML-looking and must not contain script/event-handler/external-reference patterns.
- The app token is an HMAC-signed, base64url payload containing only `pathname`, `contentType`, `size` and `iat`. It contains no filename, email or customer data. It is sent in POST bodies, never URLs.
- Preview is streamed by `/api/custom-design/preview` after token verification, with `no-store`, `nosniff` and a restrictive CSP.
- Cart/order design references store a sanitized filename for display. The Blob path stays private.
- Custom orders are skipped by `fulfillOrder` and labelled for manual artwork fulfillment in admin.
- Entry points: a PDP button labelled `Create your own design` and a homepage link labelled `Customize your own`.

## Builder latitude

- Exact spacing and border radii may follow adjacent storefront components.
- The preview container may use a simple case-shaped frame; it must not crop or stretch artwork.
- Error copy may be refined as long as it names the problem and the next action.
