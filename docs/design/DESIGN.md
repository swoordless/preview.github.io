# Foldren design system — current-state companion

Status: **generated from the current source; no app code changed**  
Canonical system: `design-system/foldren/MASTER.md` → `foundations.md` → `components.md` → `preview.html`  
This folder: machine-readable tokens + interactive current-state audit.

## What this is

Foldren already has an authored design system in `design-system/foldren/`. That is the source of the system's intent: Paper & Ink, 400/500 weights, 11px floor, ink links, pill controls, sharp product media, and quiet motion.

This companion does not replace it. It extracts what the code actually renders today so drift is visible. If a value disagrees, the order of authority is:

1. `src/app/globals.css` — runtime source of truth
2. `design-system/foldren/MASTER.md` and its sibling specs — authored intent
3. `docs/design/design-tokens.json` and `docs/design/design-preview.html` — generated mirror and visual audit

External competitor research was deliberately not used. The brief was to make the existing system explicit, not to change the brand.

## Artifacts

| File | Purpose |
| --- | --- |
| `design-tokens.json` | All light/dark CSS custom properties, type and spacing scale, radii, motion, breakpoints, and shared component class strings |
| `design-preview.html` | Self-contained, interactive light/dark view of the extracted tokens and component shapes |
| `DESIGN.md` | This map: source of truth, current-state audit, and update workflow |
| `../design/account-settings.md` | Design note for the Settings redesign that drove the latest field decisions |
| `../../design-system/foldren/` | Canonical authored system — read this before introducing new patterns |

## Current state at a glance

### Colors

Warm neutrals carry the UI; brand blue is a signal. Full measured contrast table: `design-system/foldren/foundations.md` §1.4.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--background` | `#ffffff` | `#121211` | Page |
| `--ink` / `--foreground` | `#141311` | `#f4f2ed` | Headings and body |
| `--paper` | `#f2efe8` | `#1a1a19` | Warm inset, read-only fields, icon well |
| `--sand` / `--secondary` | `#f5f5f5` | `#242422` | Quiet neutral fill |
| `--line` | `#e2ded4` | `rgb(255 255 255 / 12%)` | Decoration only |
| `--control-border` | `#8a857c` | `rgb(255 255 255 / 40%)` | Interactive control boundary |
| `--stone` | `#8a857c` | `#a3a099` | Decorative icons only |
| `--stone-ink` | `#6e6a62` | `#b8b5ac` | Small tertiary text |
| `--muted-foreground` | `#6b6b6b` | `#a3a099` | Labels, helpers, placeholders |
| `--primary` / `--primary-foreground` | `#1e1e1c` / `#f2efe8` | `#f4f2ed` / `#1a1a19` | Action pill pair |
| `--brand` | `#2f6bff` | `#6d97ff` | Focus ring, dot, progress, hover underline |
| `--destructive` | `#b42318` | `#f27b6e` | Errors only |

Dark tokens are reserved, not enabled: the storefront viewport is locked to light and no `.dark` provider ships. Chart tokens are inherited from `:root` in dark mode rather than overridden.

### Type, space, shape

- Fonts: **Geist** for UI/headings, **Geist Mono** for codes. `--font-serif` and `--font-heading` alias Geist; no extra family is loaded.
- Canonical weights are **400 and 500**, 11px floor. The current account page title and action pill use `font-semibold`; that is a tracked deviation, not a new rule.
- Eyebrow: `.text-eyebrow` — 11px / 500 / uppercase / `0.16em`.
- Prose: `.prose-forma` — 15px / 1.75; headings 18px / 500 / `-0.02em`.
- Scale unit: 4px. Page wrapper `.container-page`: max `84rem`, gutters 20 / 32 / 40px.
- Radius base `--radius`: 12px. Derived: 6 / 9 / 12 / 16.2 / 21 / 26.4 / 31.2px. Cards use `rounded-2xl`; actions and every form input use `rounded-full`.
- Motion: `--ease-out-quint` for entrances and responses, `--ease-in-out-quint` rarely. Reduced motion and print overrides are already in `globals.css`.

## Component contracts observed in source

Reuse these shared strings instead of composing near-duplicates.

| Name | Shape | Use |
| --- | --- | --- |
| `fieldInput` | 48px pill, `border-control`, `px-5` | All account and auth form fields, including every Settings input |
| `fieldLabel` | 12px muted label with `mb-1.5` | Account form labels |
| `fieldError` | 12px destructive text | Per-field errors |
| `actionPill` / `primaryAction` | 44px dark pill, focus ring | Primary and full-width actions |
| `settingsPrimaryAction` | Same pill, not full width | Settings card save actions |
| `inlineLink` | Underlined ink link with focus ring | `Contact support`, secondary links |
| `errorPanel` / `statusPanel` | Destructive or paper feedback panel | Auth form-level feedback |
| `settingsErrorText` | Plain 14px destructive text | Settings save-error alert, with `role="alert"` |
| `SettingsCard` | `rounded-2xl border-line bg-white`, divided header | Account Settings sections |

`.focus-ring` is a solid 2px brand ring with a 2px background offset. A tinted ring was rejected because it falls below the 3:1 focus-indicator threshold.

## Settings input decisions

These are approved product-specific decisions recorded in `../design/account-settings.md` and `docs/previews/account-settings-mockup.html`:

- Every Settings card keeps the standard `SettingsCard` shell: `rounded-2xl`, `border-line`, white fill, divided header.
- Every input and select in Personal details, Shipping address, and Password uses `fieldInput`: `h-12 w-full rounded-full border-control bg-white px-5`. The read-only email keeps `readOnly` but uses the same white fill and ink text as any other field.
- Email stays read-only because changes are support-assisted; the helper copy and `Contact support` link stay unchanged.
- Labels stay plain — no pill treatment — and the two-column / mobile-stacked grid is preserved.
- Sign-in, reset, and forgot-password inputs share the same 48px pill style. The compact `settingsFieldInput` variant has been removed.
- The Settings save-error alert uses `settingsErrorText`: plain 14px destructive text with no panel or pill. It keeps `role="alert"`; auth forms keep the destructive `errorPanel`.

## Accessibility rules

1. Use semantic labels for every input; placeholders are examples, never the only label.
2. Keep `--control-border` on inputs. `--line` is decoration only at 1.34:1.
3. Keep `--stone` on decorative icons only; use `--stone-ink` or `--muted-foreground` for small text.
4. Preserve 44px minimum targets; sign-in pills are 48px.
5. Keep `aria-hidden` on the Settings card icon well; label icon-only controls.
6. Do not remove focus. Use `.focus-ring` or an equivalent solid brand ring with offset.
7. Respect reduced motion and print overrides; content is visible without JavaScript.
8. Keep contractual copy unchanged, including `Full name`, `Phone number — optional`, `Email address`, `Personal details`, and the support-assisted email text.

## Visual audit snapshot

Scores are for the current source, not a proposed redesign.

| Dimension | Score | Evidence / next action |
| --- | --- | --- |
| Color consistency | 9/10 | Semantic tokens cover most UI; a few raw hex values remain in Stripe/OG/star surfaces. |
| Typography hierarchy | 8/10 | Clear scale and Geist-only families; `font-semibold` and 10px text are known deviations. |
| Spacing rhythm | 9/10 | Tailwind 4 scale plus `.container-page`; avoid arbitrary px in new form work. |
| Component consistency | 9/10 | Shared account classes and `SettingsCard`; extend these rather than cloning markup. |
| Accessibility | 8/10 | Contrast and focus rules are explicit; `--stone`/`--line` and `ring-brand/45` misuse are risks. |
| Responsiveness | 9/10 | `sm:`/`lg:` conventions and mobile-first grids are consistent. |
| Motion discipline | 9/10 | One easing family, short durations, reduced-motion and print handling. |
| Dark mode parity | 8/10 | Core tokens are paired; dark is reserved and chart tokens are inherited. |
| Documentation | 9/10 | Canonical specs plus this generated companion now make the implicit state explicit. |
| Governance | 8/10 | CSS remains source of truth; add a lint or review check for raw brand colors and off-scale type. |

Overall: **8.6/10**. The system is production-ready as documentation; remaining work is governance, not redesign.

## How to update

1. Change `src/app/globals.css` first, defining new tokens in both `:root` and `.dark` where relevant.
2. Update the canonical docs: `foundations.md` for tokens, `components.md` for component shapes, `MASTER.md` changelog for decisions.
3. Mirror exact values into `docs/design/design-tokens.json`.
4. Refresh `docs/design/design-preview.html` so swatches and samples reflect the new tokens.
5. Run repo checks (`npm test`, `npx tsc --noEmit`, targeted ESLint, `npm run build`, `git diff --check`) when app code is touched.

No application code, environment files, or deployment targets were changed by this design-system work.
