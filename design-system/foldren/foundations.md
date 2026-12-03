# Foldren — Foundations

> Colour, type, space, shape, depth, motion. Every value here exists in
> `src/app/globals.css`; that file is the runtime source of truth, this page is the
> intent behind it. If the two disagree, the CSS wins and this page has a bug.

Token names are written as they appear in CSS. Tailwind utilities follow the
`--color-*` mapping in `@theme inline`, so `--ink` is `text-ink` / `bg-ink`,
`--stone-ink` is `text-stone-ink`, and so on.

---

## 1. Colour

### 1.1 Surfaces

| Token | Value | Role |
| --- | --- | --- |
| `--background` | `#FFFFFF` | Default page. Product fields, cards, dialogs. |
| `--paper` | `#F2EFE8` | Editorial bands, footer, sidebar. Warm, not cream-yellow. |
| `--secondary` / `--sand` | `#F5F5F5` | Quiet fills: image placeholders, secondary buttons, chips. |
| `--ink` | `#141311` | Near-black. Text **and** the one dark band per page. |
| `--line` | `#E2DED4` | Hairlines, dividers, card borders. **Decoration only.** |
| `--control-border` | `#8A857C` | Outline of anything interactive (see §1.4). |

Paper is warm; white is neutral. Never place `#FFFFFF` next to `#F2EFE8` without a
hairline between them — the edge reads as a printing error, not a surface change.

### 1.2 Ink

| Token | Value | Role |
| --- | --- | --- |
| `--foreground` | `#141311` | Body and headings. |
| `--muted-foreground` | `#6B6B6B` | Secondary copy, descriptions, helper text. |
| `--stone` | `#8A857C` | Icons, rules, decorative marks. **Never text.** |
| `--stone-ink` | `#6E6A62` | Small tertiary text: index numbers, counts, timestamps. |

The two greys are not interchangeable. `--stone` at 11px is 3.67:1 — under the 4.5:1
body minimum. That is why `--stone-ink` exists: same temperature, dark enough to
carry 11px labels.

### 1.3 Signal

| Token | Value | Role |
| --- | --- | --- |
| `--brand` | `#2F6BFF` | 5px dot, focus ring, scroll progress, active nav mark, link underline on hover. |
| `--brand-soft` | `#EEF3FF` | Tint behind the one blue element that needs a field. |
| `--destructive` | `#B42318` | Errors, failed payment state. |

Blue is a **signal, not a theme**. If a screen has more than three blue marks, one of
them is wrong. Blue never fills a large surface, never becomes a gradient, and never
sets running text below 19px (see §1.4).

### 1.4 Contrast, measured

Ratios are computed against the shipped values. "AA text" = 4.5:1, "UI" = 3:1
(WCAG 1.4.11, non-text), "Large" = 3:1 at ≥18.66px bold / ≥24px regular.

| Foreground | Background | Ratio | Allowed for |
| --- | --- | --- | --- |
| `#141311` | `#FFFFFF` | **18.57** | everything |
| `#141311` | `#F2EFE8` | **16.17** | everything |
| `#6B6B6B` | `#FFFFFF` | **5.33** | body, ≥11px |
| `#6B6B6B` | `#F2EFE8` | **4.64** | body — the floor, do not go lighter on paper |
| `#6B6B6B` | `#F5F5F5` | **4.89** | body |
| `#6E6A62` | `#FFFFFF` | **5.38** | small text |
| `#6E6A62` | `#F2EFE8` | **4.69** | small text |
| `#8A857C` | `#FFFFFF` | **3.67** | icons ≥16px, rules — **not text** |
| `#8A857C` | `#F2EFE8` | **3.19** | icons, rules on paper — **not text** |
| `#2F6BFF` | `#FFFFFF` | **4.50** | large text only; UI (ring, dot) |
| `#2F6BFF` | `#F2EFE8` | **3.92** | UI only — **never text on paper** |
| `#FFFFFF` | `#2F6BFF` | **4.50** | ≥14px medium label, never 11px |
| `#F2EFE8` | `#1E1E1C` | **14.54** | buttons, dark bands |
| `#FFFFFF` | `#1E1E1C` | **16.70** | dark bands |
| `#B42318` | `#FFFFFF` | **6.57** | error text |
| `#E2DED4` | `#FFFFFF` | **1.34** | hairline only — **not a control boundary** |
| `#8A857C` | `#FFFFFF` | **3.67** | control boundary (passes 1.4.11) |

Three consequences the design system enforces:

1. **Links are ink, not blue.** `.prose-forma a` is ink with a `--line` underline that
   turns `--brand` on hover. That is correct; keep it.
2. **`--line` is never the only thing that identifies an input.** At 1.34:1 it fails
   non-text contrast. Form controls use `--control-border` at rest.
3. **Focus is solid brand, 2px, with a 2px offset.** Anything lighter (e.g. 45%
   opacity ≈ 1.88:1) is not a focus indicator, it is a suggestion.

### 1.5 Dark tokens

`.dark` defines a complete parallel set (`--background: #121211`, `--brand: #6D97FF`,
`--line: rgb(255 255 255 / 12%)`). The storefront does **not** enable it today. Treat
it as reserved: if dark ships, the contrast table above must be recomputed for the
dark pairs, not assumed. Chart tokens are intentionally inherited from `:root` rather
than overridden in `.dark`; verify them separately if charts ship in dark mode.

---

## 2. Typography

Three families, three jobs. No fourth.

| Token | Family | Job |
| --- | --- | --- |
| `--font-geist-sans` | Geist | Everything readable: UI, body, headlines. |
| `--font-geist-mono` | Geist Mono | Codes, order numbers, technical identifiers. Never body copy. |
| `--font-serif` | Geist (alias of `--font-geist-sans`) | Accent phrase, upright. Never a sentence pair, never body. |

Geist and Geist Mono are loaded with `next/font/google` in `src/app/layout.tsx`.
There is no serif face. `--font-serif` aliases the sans token so the editorial
accent stays in the same family. `.font-editorial` is the accent class (`-0.01em`).

### 2.1 Scale

Sizes are the real values in use. Mobile → desktop for the fluid ones.

| Name | Size | Leading | Tracking | Weight | Used for |
| --- | --- | --- | --- | --- | --- |
| `display-hero` | `clamp(3.5rem, 10.5vw, 8rem)` · 56→128px | `0.88` | `-0.06em` | 500 | Homepage `<h1>` only |
| `display-statement` | `clamp(2rem, 5vw, 4.25rem)` · 32→68px | `1.02` | `-0.035em` | 400 | Accent band |
| `title-page` | `clamp(2.5rem, 7vw, 4.5rem)` · 40→72px | `0.95` | `-0.05em` | 500 | Interior `<h1>` |
| `title-page-sm` | `clamp(2.25rem, 5vw, 3.5rem)` · 36→56px | `0.98` | `-0.045em` | 500 | Account/admin `<h1>` |
| `title-section` | `clamp(2rem, 4.5vw, 3.25rem)` · 32→52px | `1.02` | `-0.04em` | 500 | Section `<h2>` |
| `title-section-lg` | `clamp(2.25rem, 5vw, 4rem)` · 36→64px | `0.98` | `-0.045em` | 500 | `<h2>` on ink |
| `title-card` | `1.75rem` → `2.25rem` at `sm` · 28→36px | `1.1` | `-0.035em` | 500 | Product title |
| `heading` | `1.5rem` · 24px | `1.15` | `-0.03em` | 500 | Panels, sheet titles |
| `subheading` | `1.375rem` · 22px | `1.25` | `-0.02em` | 500 | Sub-sections |
| `lead` | `1.0625rem` · 17px | `1.6` | `0` | 400 | Opening paragraph |
| `body` | `1rem` · 16px | `1.65` | `0` | 400 | Inherited default |
| `body-editorial` | `0.9375rem` · 15px | `1.65` | `0` | 400 | Section descriptions, prose blocks |
| `ui` | `0.875rem` · 14px | `1.55` | `0` | 400 | Buttons, field values, dense UI |
| `meta` | `0.8125rem` · 13px | `1.45` | `0` | 400 | Helpers, counts, captions |
| `eyebrow` | `0.6875rem` · 11px | `1` | `+0.16em` | 500 uppercase | Rail labels, kickers |
| `micro` | `0.6875rem` · 11px | `1.3` | `+0.14em` | 500 uppercase | Image badge, `+3` |
| `price` | `0.95rem` · 15px | `1.2` | `-0.01em` | 500 tabular | Money |

**11px is the floor.** Nothing renders smaller. This also sets the minimum for legally
required copy: disclosures are 13px, not 9px. Current violations to fix: `text-[0.625rem]`
(10px) in `assistant-sheet.tsx:416` and `cookies/page.tsx:124`.

### 2.2 Rules

- Tracking follows size: tighter as type grows (`-0.06em` display → `0` at 15px →
  `+0.16em` at 11px uppercase). Never apply display tracking to body copy.
- Leading follows job: `0.88–1.1` for display, `1.45–1.65` for reading text.
- Only two weights ship: **400** and **500**. No 600/700 — the contrast between
  regular and medium is enough, bold reads as shouting at these sizes. The account
  `pageTitle` constant and action pill currently use `font-semibold`; those are tracked
  deviations in `MASTER.md` §7, not a change to this rule.
- Measure: 55–75 characters. `max-w-xl` (36rem) at 15px is the editorial default.
- Numbers that can change (prices, totals, quantities, order counts) are
  `tabular-nums`. Prices are `$34.00` — `en-US` / USD, always two decimals; the
  compact variant `$34` is only for prose ("From $4.39").
- The accent is a *voice*, not a second family: one phrase, at display size, on a
  page that already has a headline.
- Never centre body copy. Centring is reserved for a single short statement.

---

## 3. Space

Base unit **4px**. Every margin, padding and gap is a multiple of it.

| Step | rem | px | Typical use |
| --- | --- | --- | --- |
| 1 | 0.25 | 4 | Icon ↔ label, inline gaps |
| 2 | 0.5 | 8 | Label ↔ field, tight stacks |
| 3 | 0.75 | 12 | Field grid gaps, list rows |
| 4 | 1 | 16 | Card inner padding, paragraph gaps |
| 5 | 1.25 | 20 | Mobile gutter |
| 6 | 1.5 | 24 | Column gap `lg`, panel padding |
| 7 | 1.75 | 28 | — |
| 8 | 2 | 32 | Tablet gutter, `md` column gap |
| 10 | 2.5 | 40 | Desktop gutter, large stacks |
| 12 | 3 | 48 | Section padding, mobile |
| 14 | 3.5 | 56 | Editorial band, mobile |
| 16 | 4 | 64 | Section padding, tablet |
| 20 | 5 | 80 | Section padding, desktop |
| 24 | 6 | 96 | Hero breathing room |

Section rhythm: `py-12 sm:py-16 lg:py-20` (48 → 64 → 80). The hero is the only
exception: `pt-10 sm:pt-14 lg:pt-20` with `pb-20 lg:pb-24`.

Rhythm rule: space separates *groups*, hairlines separate *items inside a group*.
Never both — a border plus a 40px gap makes a list look accidental.

---

## 4. Layout

- Container: `.container-page` — `max-width: 84rem` (1344px), gutters 20 / 32 / 40px.
- Grid: 12 columns, `gap-6` → `gap-8`. Editorial sections use a **left rail**
  (`lg:col-span-3`) for index + label and `lg:col-span-9` for the content. That rail
  is the identity of the layout — keep it.
- Breakpoints: `sm 640` · `md 768` · `lg 1024` · `xl 1280` · `2xl 1536`.
- Nav appears only at `lg`, so it can never collide with the wordmark.
- One idea per screen band. If a band needs two competing focal points, it is two
  bands.
- No horizontal overflow at 375 / 768 / 1024 / 1440. Long unbroken strings (emails,
  order ids) get `min-w-0` + `truncate`, never push the page.
- Read order is source order. No visual reordering that changes tab order.

---

## 5. Shape

| Token | Value | Use |
| --- | --- | --- |
| `--radius` | `0.75rem` · 12px | Base; cards, panels |
| `rounded-sm` | 6px | Media wrappers, tiny surfaces |
| `rounded-lg` | 12px | Cards, dialogs (default) |
| `rounded-xl` | 16px | Checkout/admin form fields, sheets |
| `rounded-2xl` | 21px | Grouped panels |
| `rounded-full` | 9999px | Buttons, chips, colour dots, badges, account/auth fields |

**Sharp media, soft controls.** Product images have **zero** radius and full bleed.
Every control a thumb lands on is a pill or a 16px field. That contrast is the brand;
rounding the photography destroys it. Account Settings cards keep `rounded-2xl` (21px)
as grouped panels; every input and select in Personal details, Shipping address and
Password uses the 48px `rounded-full` auth pill. Checkout and admin fields keep the
generic 16px field. See `docs/design/account-settings.md` and `docs/design/DESIGN.md`.

---

## 6. Depth

Three levels, no more. Shadows are warm-tinted ink, never grey.

| Level | Where | Value |
| --- | --- | --- |
| 0 | Everything in flow | no shadow, hairline border if needed |
| 1 | Dropdown, menu | `0 12px 32px -12px rgb(20 19 17 / 0.18)` |
| 2 | Dialog, sheet | `0 24px 64px -24px rgb(20 19 17 / 0.28)` |

Product media, cards and buttons get **no shadow, ever** — hover is a scale and a
rising strip, not a lift. Overlays also carry `ring-1 ring-foreground/10` so they hold
an edge on paper.

---

## 7. Motion

Two curves, one vocabulary.

| Token | Value |
| --- | --- |
| `--ease-out-quint` | `cubic-bezier(0.22, 1, 0.36, 1)` — anything entering or responding |
| `--ease-in-out-quint` | `cubic-bezier(0.83, 0, 0.17, 1)` — symmetry, rare |
| linear | marquee, scroll-progress only |

| Duration | Use |
| --- | --- |
| 120ms | Press (`active:translate-y-px`) |
| 150ms | Colour, border, underline |
| 300ms | Border/blur on header, arrow nudge |
| 420ms | Route enter |
| 500ms | Card hover strip |
| 700–900ms | Image scale, headline rise |
| 32s | Ticker loop |

Rules, enforced in code:

- Nothing animates on scroll that hides content from a `prefers-reduced-motion` user.
  `.reveal` starts hidden **only** under `.js-motion`, and the reduce block resets it
  to `opacity: 1; transform: none`.
- No scroll-jacking, no parallax near text, no looping motion beside reading copy.
- Motion never delays access to a control. A 900ms entrance is for the hero headline,
  not for a form.
- Reduced motion caps animation at `0.01ms` globally; the ticker becomes a static,
  scrollable row.

---

## 8. Icons

- `lucide-react`, `strokeWidth` **1.4–1.6**, never filled.
- Sizes: `14` inline meta, `16` field/row, `20` action, `24` feature.
- Decorative icons: `aria-hidden="true"`. Meaningful ones: `aria-label` on the button,
  icon alone is never the label.
- An icon-only control is ≥44×44px of hit area, even when the glyph is 16px.
- Domain icons are SVG (`src/components/storefront/social-icons.tsx`), never emoji,
  never a font glyph.

---

## 9. Stacking

| Layer | z |
| --- | --- |
| Page | 0 |
| Sticky header / announcement | 40 |
| Dropdown, popover, select | 50 |
| Dialog, sheet, cart drawer | 50 |
| Toast | 60 |

One rule: never raise page content above 40. If something needs to escape the header,
it is an overlay and belongs in the 50s.

---

## 10. Do / Don't

| Do | Don't |
| --- | --- |
| `#F2EFE8` paper, `#141311` ink, a monochrome rule mark | gold-on-black, glass panels, neon gradients |
| Hairline + whitespace as structure | a rounded card around every section |
| Pill controls, square media | rounded product images with a shadow |
| Asymmetric 3/9 rail | centred-everything |
| 400/500, tight tracking | 700 headings, letter-spacing on body |
| 11px floor, 13px disclosures | 9–10px "designer" captions |
| Ink links with a hairline underline | blue body text on paper (3.92:1) |
| `--stone-ink` for small meta | `--stone` at 11px (3.67:1) |
| One accent phrase per page | accent paragraphs |
