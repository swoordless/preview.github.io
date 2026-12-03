# Foldren — Components

Specs for what the storefront actually ships. Each entry is: anatomy → sizes →
states → rules. Implement with the existing classes; don't restyle per page.

Shared primitives live in `src/components/ui/` (shadcn/Base UI). Storefront
compositions live in `src/components/storefront/`, `cart/`, `checkout/`, `account/`,
`admin/`. Brand overrides win: if a primitive's default look conflicts with a spec
below, the spec wins.

---

## 0. Shared rules

| Rule | Value |
| --- | --- |
| Focus | `.focus-ring` — 2px solid `--brand`, 2px offset to background |
| Pointer target | ≥44×44px outside running text (padded, not inflated glyphs) |
| Transition | 150ms colour/border, 300ms transform; `--ease-out-quint` |
| Disabled | `opacity-60`, `cursor-not-allowed`, **and no action**. Never a dead button that looks live. |
| Loading | keep layout height; swap label for skeleton or spinner; never shift the page |
| Border | `--line` for containers, `--control-border` for interactive outlines |
| Text | never below 11px; helper/error text 13px |

Two button families, and the choice is semantic:

- **Pill** (`rounded-full`) — every actionable CTA, chip, filter, and all account/auth fields.
- **Field** (`rounded-xl`, 16px) — checkout/admin inputs, selects, grouped panels.

A pill inside a 16px field, or the reverse, is a bug.

---

## 1. Header

**Anatomy** — sticky header · wordmark left · centred nav at `lg` · actions right
(assist, search, account, cart with count).

- Height: 64px mobile, 72px desktop. Sticky.
- At rest: transparent, no border. After 8px scroll: `backdrop-blur` + `--line`
  bottom border, 300ms.
- Scroll progress: 1px `--brand` line pinned to the bottom edge, `scaleX`,
  progressive enhancement via `animation-timeline: scroll()`.
- Nav item: 13px, 500, ink; active item carries a 5px brand dot or an ink underline —
  one of the two, never both.
- Cart count: 11px tabular in a 16px ink circle; `0` hides the badge, it does not show
  "0".
- Keyboard: skip link first, then wordmark, nav, actions. Focus ring must not be
  clipped by the sticky container (`overflow: visible` on the header).
- Open overlays (search, cart, menu) trap focus, `Esc` closes, return focus to trigger.

## 2. Announcement bar

One sentence, 11px uppercase `0.16em` tracking, centred, on `--paper`, 36–40px tall.
Shipping threshold, production time, or a launch note — not a carousel, not a
countdown. If it needs two sentences, it belongs in the footer.

## 3. Ticker

32s linear marquee, `--line` rules above and below, items separated by a 5px brand dot.
Pauses on hover. Under `prefers-reduced-motion` it becomes a static, horizontally
scrollable row and the duplicated track is `display: none`. Content is real facts
("Printed to order", "Ships worldwide"), never slogans.

## 4. Buttons

### 4.1 Primary

```
inline-flex h-12 items-center justify-center gap-2 rounded-full
bg-primary px-6 text-sm font-medium text-primary-foreground
hover:bg-primary/90 · focus-ring · disabled:opacity-60
```

- Label: 2–4 words, sentence case, verb first ("Pay $38.95", "Add to cart").
- Full width inside forms on mobile; `w-auto` from `sm`.
- Arrow `→` may follow the label and nudges 2px on hover.
- One primary per view. If two compete, one is secondary.
- Account forms use a shorter `h-11` action pill with `text-xs font-semibold`; the
  `font-semibold` is a tracked deviation from the 400/500 type rule, not a new variant
  to copy elsewhere.

### 4.2 Secondary

`h-11 rounded-full border border-line bg-transparent px-5 text-sm font-medium text-ink`,
hover `bg-secondary` + `border-ink/25`. Same 44px minimum. Used for "Continue
shopping", "Update address", filters.

### 4.3 Quiet / text

13px, 500, ink, optional arrow. Hover: `--brand` underline or arrow nudge. No
background change.

### 4.4 Destructive

Only inside account/admin (cancel order, delete address). Never in checkout. Outline
in `--destructive`, fills on hover; confirmation dialog required.

### 4.5 Icon button

44×44 hit area, 20px glyph, `aria-label` required, `rounded-full`, transparent until
hover (`bg-secondary`).

### 4.6 States

| State | Primary | Secondary |
| --- | --- | --- |
| Rest | ink fill | hairline |
| Hover | `bg-primary/90` | `bg-secondary` |
| Active | `translate-y-px` | `translate-y-px` |
| Focus | 2px brand ring + 2px offset | same |
| Disabled | 60% opacity, no pointer events | same |
| Busy | label → spinner/skeleton, width locked | same |

---

## 5. Fields

**Anatomy** — label (13px, 500, ink, above) · control · helper or error (13px).

```
h-11 w-full rounded-xl border border-control bg-white px-3
text-sm text-ink placeholder:text-muted-foreground focus-ring
```

**Account Settings and auth variant (approved exception).** Every input and select in
Personal details, Shipping address, Password, sign-in, reset and forgot-password uses
the shared 48px sign-in pill (`fieldInput`):
`focus-ring h-12 w-full rounded-full border border-control bg-white px-5 text-sm text-ink outline-none transition-colors placeholder:text-muted-foreground hover:border-ink/60`.
The read-only email keeps its `readOnly` attribute and helper copy but uses the same
white fill and ink text. Labels stay plain 12px muted text; this differs from the
generic 13px/500 label above by intent. The compact `settingsFieldInput` variant has
been removed; checkout fields still use the generic 16px field above. The Settings
save-error alert is plain 14px destructive text (`settingsErrorText`) with `role="alert"`;
it has no panel or pill. Auth forms keep the destructive `errorPanel`.

- Label is always visible. A placeholder is an example (`12 Rue des Orangers`), never
  the label. If space forces placeholder-only, an `aria-label` is mandatory.
- Two-column grid at `sm` for short pairs (first/last, city/postal); one column for
  address and email.
- `type="email"`, `inputMode`, and `autocomplete` are required on every field that has
  a standard token (`given-name`, `address-line1`, `postal-code`, `cc-number`, …).
- Error: `border-destructive`, message below in 13px `--destructive`, with the cause
  and the fix ("Postal code needs 5 digits", not "Invalid input"). Focus moves to the
  first invalid field.
- Success: hairline only. No green ticks scattered through a form.
- Never validate on every keystroke; validate on blur and on submit.
- Disabled fields: `bg-secondary`, 60% text. Prefer read-only + an edit affordance.

### 5.1 Select

Same box as a field, 16px radius, native `<select>` styled, chevron 16px `--stone`,
`pr-10`. On mobile it is a native picker. Never a custom listbox for country codes.

### 5.2 Textarea

Same border/radius, `min-h-28`, `py-3`, resize vertical only.

### 5.3 Checkbox / radio

20px control with `--control-border`, accent `--brand` when checked. The whole row is
the target (≥44px), label 14–15px. Used in checkout for payment method choice and
address "same as shipping".

#### Product finish picker

On the product detail page, finish uses the same radio rules in a two-up grid.
Both options ("Glossy", "Matte") are always available, "Glossy" is the default,
and each label is visible — never indicate the state by sheen alone. The selected
finish is echoed in the cart line, order summary and order history, and its name is
derived from the shared catalog constant rather than stored client copy.

### 5.4 Quantity stepper

Pill container `h-11`, 44px buttons at each end, value tabular centred, min 1. On
change, optimistic totals, no layout shift.

### 5.5 Stripe / PayPal surfaces

Provider iframes keep their own styling. The wrapper must match the system:
`rounded-xl` field shell, 13px helper above, 12px `borderRadius` passed to Stripe's
appearance API, `colorPrimary: #1E1E1C`, Geist as `fontFamily`. Never rebuild a card
form by hand.

---

## 6. Price

```
inline-flex items-baseline gap-2
amount: text-[0.95rem] font-medium tabular-nums tracking-tight
compare-at: text-xs text-muted-foreground line-through tabular-nums
```

- Sale price stays **ink**. `--destructive` is for errors; a discount is not an error.
  (Current `Price` colours the sale amount destructive — that is the one exception to
  fix on the next pass.)
- Currency always USD, `$34.00`. Compact `$34` only inside prose.
- Totals in cart/checkout: 15px, `tabular-nums`, right-aligned, one hairline above the
  grand total, grand total 500 weight at 17px.

---

## 7. Product card

**Anatomy** — media · badge (optional) · title/tagline + price row · colour dots +
rating row.

- Media `aspect-[4/5]`, **square corners**, `object-cover`, `bg-secondary` while
  loading. Hover: scale `1.04` over 900ms; a white "View case" strip (11px, `0.16em`)
  rises from the bottom over 500ms.
- Title 15px 500 ink, `truncate`; tagline 13px muted, `truncate`. One line each — the
  grid must stay a grid.
- Colour dots: 10px circles with `ring-1 ring-black/10`, max 4, then `+N` in 11px.
  Dots are `aria-hidden`; the link's accessible name carries the product.
- Badge ("New", "Best seller"): white 90% pill-less rectangle, 11px uppercase
  `0.14em`, ink, backdrop blur. Top-left, one only.
- Rating: stars 12px ink, count 11px muted. Never invent reviews; if
  `reviewCount` is 0, render nothing.
- The whole card is one link; no nested interactive elements.

## 8. Product media

Real photography or the generated case artwork, never a stand-in mockup. Square
corners, no shadow, no border, no caption underneath, no "hover to zoom" label. Zoom
lives on the product page, not on the grid. Alt text describes the object ("Terrazzo
Sand case for iPhone 16 Pro"), never a keyword list.

## 9. Chips & badges

- **Filter chip:** pill `h-9` (36px visual) inside a 44px row; raise the hit area with an
  inset `::after` rather than growing the pill. 13px, hairline border; selected = ink
  fill, paper text; hover = `bg-secondary`.
- **Status badge:** 11px uppercase `0.14em`, 2px/8px padding, hairline border.
  Paid = ink, pending = paper, failed = destructive text on white, refunded = muted.
  Colour alone never carries the state — the word is always there.
- **Count badge:** 11px tabular in a 16px circle, ink on paper.

## 10. Tables (account, admin)

- Hairline rows, no zebra, no vertical rules.
- Header: 11px uppercase `0.16em`, `--muted-foreground`, sticky on long lists.
- Cells: 15px, row height 56px, numeric columns `tabular-nums` right-aligned.
- Row hover: `bg-paper`. The row is not a link — the identifier is.
- Mobile: collapse to stacked cards with a 13px label above each value, not a
  horizontally scrolling table.
- Empty state inside the table body, never a blank grey block.

## 11. Dialog & sheet

- Dialog: centred, `max-w-sm` → `max-w-lg`, `rounded-lg`, 24px padding, level-2
  shadow, overlay `bg-black/10` + backdrop blur.
- Sheet/drawer: right edge, full height, 16px radius on the inner edge, 400px wide,
  slides in 280ms, `Esc` and overlay click close.
- Header 24px/500, body 15px, actions bottom-right, primary last in DOM order.
- Body scroll locks; focus is trapped; first focusable control is focused; the
  trigger regains focus on close.
- Admin phone menu reuses the hero page's left sheet: an `lg:hidden` hamburger
  opens numbered rows (11px index, 22px label, trailing arrow). The active row
  shows a check and `aria-current="page"`. The desktop sidebar is unchanged; the
  old horizontally scrolling pill row is removed.

## 12. Toast

Sonner, bottom-right on desktop, above the safe area on mobile, max 3 stacked, 4s
default. One sentence, no exclamation, no emoji. Errors use `--destructive`; success is
ink. Toasts never carry the only copy of a critical message (payment failure must also
render in the page).

## 13. Empty, loading, error

| State | Spec |
| --- | --- |
| Empty | One sentence explaining what would be here + one action. 15px muted. No illustration. |
| Skeleton | `bg-secondary`, radius matching the real element, `animate-pulse`. No shimmer gradients. |
| Loading | Reserve the final height. Spinner 16px only inside a button label. |
| Error | Ink headline 24px, one 15px sentence with the cause, one recovery action, technical id in 13px muted. |
| 404 | Accent statement + search + "Shop all". Never a joke. |

## 14. Cart

- Drawer on desktop, full sheet on mobile. Line item: 72×90 media, name 15px, variant
  13px muted, stepper, price right, remove as a 44px icon button.
- Totals block: hairline above, rows 15px, grand total 17px/500.
- Delivery is not priced in the cart, because the price depends on the destination.
  It says so in 13px muted and gives a real "from" figure; the number appears at
  checkout, where the address is.
- Empty cart: one sentence + "Shop all cases".

## 15. Checkout panels

- Address panel: `rounded-2xl border border-line bg-white p-4 sm:p-5`, 14px title,
  13px helper, fields above.
- Delivery panel: destination decides both the services and the price. One radio row
  per method showing the price for this parcel, the transit window and the per-extra
  rate. Payment stays locked until the address is saved and matches the form.
- Payment chooser: 2-up grid of 44px radio rows; only configured providers render; the
  chooser is hidden entirely when a single provider exists.
- Card panel: helper line ("Card details go straight to Stripe…") 13px muted above the
  Payment Element; Pay button 12px hero of the panel ("Pay $38.95").
- Order summary: sticky at `lg`, paper background, 13px labels, 15px values.
- Failure: in-page destructive block, retry action, no silent redirect. Success:
  confirmation page with the real order number, never a toast alone.

## 16. Footer

Paper background, hairline top, four columns collapsing to two then one. Wordmark
small, 13px links, 11px legal. Payment copy names only the providers actually
configured ("Secure checkout by PayPal or Stripe"). No newsletter modal, no chat
bubble over the form.

## 17. Reviews

Paper band below the buy panel, `max-w-3xl`, centred. Eyebrow "From customers", `<h2>`
"Reviews". The product header carries no rating — `toProduct()` forces
`rating`/`reviewCount` to 0 so seeded stars never render.

- Summary: `StarRating` md plus one 13px line naming the product, or one 13px sentence
  when there are no reviews yet.
- Form appears only for a signed-in customer with a `captured` order containing that
  product. Five 44px star buttons, 13px label, textarea 10–1,500 characters, submit
  disabled under 10 characters. One review per product per order.
- Each review: `StarRating` sm, reduced author name ("First L."), date in 13px muted,
  body 15px `text-ink/80`. Newest first.
- Never seed, import or invent ratings. An empty section is correct until a verified
  buyer writes one.

## 18. Foldren Assist

Header icon-only 44px button opens a right-edge sheet (400px desktop, full-width
mobile). No chat bubble over content, no "not configured" dead end.

- Sheet title is the 11px eyebrow "FOLDREN ASSIST"; messages are 15px, actions 13px.
- Coarena is used only when a valid key exists. Otherwise replies come from real
  catalog, shipping and returns data in the storefront.
- Local replies carry an empty `requestId`, so thumbs-up/down stay hidden. Never fake
  feedback or a success state.
- Footer: "Answers come from our current catalog and policies. For anything else,
  email the studio."

---

## 19. Content rules (used by every component)

- Sentence case everywhere, including buttons and headings.
- No exclamation marks, no "Oops!", no fake urgency ("Only 2 left!" unless it is data).
- Specific beats superlative: "Printed in 48 hours", not "Premium quality".
- Never invent a claim: no ratings, no "as seen in", no certifications, no stock
  counts that are not in the database.
- Numbers, dates and money use one format (`en-US`, USD, 24-hour times).
- Errors say what happened and what to do next, in that order.
- Second person ("your case"), never "the user".
- Empty states describe the next action, not the absence.
