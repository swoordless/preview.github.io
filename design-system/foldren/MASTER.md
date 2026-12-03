# Foldren — Design System

> Direction: **Paper & Ink** — an editorial studio monograph, not a storefront template.
> This is the entry point. Foundations and components live beside it:

| File | Contains |
| --- | --- |
| `foundations.md` | Colour (+ measured contrast), type scale, space, layout, radius, depth, motion, icons, z-index |
| `components.md` | Header, buttons, fields, product card, price, tables, dialogs, cart, checkout, states, copy rules |
| `preview.html` | Self-contained visual reference. Open it in a browser; no build step. |
| `src/app/globals.css` | Runtime source of truth for every token |
| `docs/design/DESIGN.md` | Map between the CSS, these specs, and the generated artifacts |
| `docs/design/design-tokens.json` | Machine-readable current-state token mirror |
| `docs/design/design-preview.html` | Interactive current-state audit preview |

If a value here disagrees with `globals.css`, the CSS is correct and this page has a
bug — fix the page.

---

## 1. Positioning

Foldren sells one considered object: a printed phone case. The interface should feel
like the studio that makes it — precise, quiet, confident, a little editorial. It is
**not** luxury-gold, glassmorphic, or neon. The blue is a signal, not a theme.

## 2. Principles

1. **Type is the layout.** Oversized headlines, tight tracking, hairline rules and
   index numbers do the structural work that cards and shadows usually do.
2. **Paper, ink, and one signal.** Warm paper surfaces, near-black ink, pure white
   product fields. Blue is a UI signal — a 5px dot, a progress line, a focus ring —
   never part of the wordmark, which is ink only.
3. **Sharp images, soft controls.** Product media is square-cornered and full-bleed.
   Buttons and chips stay pill-shaped. That contrast is deliberate.
4. **Asymmetry over symmetry.** A 12-column grid used off-centre; a left rail of
   labels and numbers; content that breaks the grid on large screens.
5. **Motion is punctuation.** It confirms hierarchy, never decorates a scroll. No
   parallax, no scroll-jacking, no looping motion near reading text.
6. **Honest surfaces.** No invented photography, no fake ratings, no placeholder
   claims that read as production copy. If it is not in the database, it is not on the
   page.

## 3. The system in one screen

**Colour** — `#FFFFFF` page · `#F2EFE8` paper · `#141311` ink · `#1E1E1C` primary fill
· `#6B6B6B` muted · `#6E6A62` small meta · `#8A857C` icons/rules · `#E2DED4` hairline ·
`#8A857C` control border · `#2F6BFF` signal · `#B42318` error.
Full table with contrast ratios: `foundations.md` §1.

**Type** — Geist everywhere, including the one editorial accent phrase per page.
Geist Mono for codes only. No serif face is loaded. Weights 400 and 500 only.
Display tracking `-0.06em` → body `0` → eyebrow `+0.16em`. **11px floor.** Full scale:
`foundations.md` §2.

**Space** — 4px base. Section rhythm `48 → 64 → 80`. Container `84rem`, gutters
`20 → 32 → 40`. Full steps: `foundations.md` §3–4.

**Shape** — media 0 radius, cards 12–21px, checkout/admin fields 16px, account/auth fields and controls pill. Depth: three
levels, warm ink shadows, none on media. Motion: two curves, 120–900ms, every
non-essential animation disabled under reduced motion.

## 4. Accessibility contract

These are requirements, not aspirations. They are verifiable.

- Body text ≥4.5:1; large text and UI ≥3:1 — see the measured table in
  `foundations.md` §1.4. `--stone` is not a text colour; `--stone-ink` is.
- Interactive outlines use `--control-border` (3.67:1), not `--line` (1.34:1).
- Every interactive element has a visible `:focus-visible` ring: 2px solid `--brand`,
  2px offset. On ink bands the offset colour switches to ink.
- Pointer targets ≥44×44px outside running text.
- Labels are visible; placeholders are examples, never the only label.
- Icon-only controls carry `aria-label`; decorative artwork is `aria-hidden`.
- No horizontal overflow at 375 / 768 / 1024 / 1440.
- Motion never blocks reading or navigation; content is visible without JavaScript.
- State is never carried by colour alone — the word is always present.
- One `<h1>` per page, headings in order, landmarks (`header`/`main`/`footer`) present.

## 5. Anti-patterns

- Gold-on-black "luxury", glassmorphism, neon gradients, violet.
- Rounded cards on every surface; floating shadows on product media.
- Centred-everything layouts; nav crowded against a centred wordmark.
- Animation on scroll that hides content from users who prefer reduced motion.
- Blue as a body or link colour on paper (3.92:1).
- `--stone` at 11px, or any type below 11px.
- `--line` as the only boundary of an input.
- Bold (600/700) headings, letter-spacing on reading text.
- Red used for sale prices; green ticks scattered through a form.
- Dead buttons that look enabled, fake success states, invented data.

## 6. Using the system

**Designing a new page**
1. Pick the band rhythm: full-bleed editorial, 3/9 rail section, or split hero.
2. Set one `<h1>` from the scale; everything else steps down by role, not by mood.
3. Choose surfaces before decoration: white, paper, or one ink band. One ink band per
   page is plenty.
4. Before adding a border, ask whether space or a hairline does the job. Never both.
5. Run the accessibility checklist in §4 and the overflow check at 375px.

**Writing a new component**
1. Compose from `src/components/ui/` primitives, then brand them — don't restyle per
   page.
2. Use tokens (`bg-paper`, `text-stone-ink`, `border-control`), never raw hex.
3. Define all six states: rest, hover, active, focus, disabled, busy.
4. Add its spec to `components.md` in the same commit.

**Changing a token**
1. Change `globals.css` first, then `foundations.md`, then `preview.html`.
2. Mirror the exact value into `docs/design/design-tokens.json` and refresh `docs/design/design-preview.html`.
3. Recompute contrast for every pair the token touches and update §1.4.
4. A token is a contract: a one-off value means the system is missing something —
   add the thing, don't fork the value.

## 7. Current gaps (known, tracked)

These are the deviations between the spec and the shipped code that remain. Each is
small and independently verifiable.

1. `Price` renders sale amounts in `--destructive`. Spec: ink amount, muted
   strikethrough compare-at. Red is reserved for errors.
2. shadcn primitives in `src/components/ui/` ship `h-8` controls and `ring-ring/50`.
   Storefront surfaces must override to 44px and `.focus-ring` before reuse on touch
   screens.
3. Checkout address fields carry `aria-label` but still use placeholders as visible
   labels. Spec: visible 13px labels above each control (the next pass on that panel).
4. `--stone` is only safe for icons. Audit new usage; small text goes to
   `--stone-ink`.
5. Account page titles and action pills use `font-semibold` (600) although the type
   rule is 400/500. Migrate them to `font-medium` on the next typography pass.
6. `text-[0.625rem]` (10px) appears in the assistant sheet and cookies page, below the
   11px floor.
7. Raw hex utilities remain in star ratings and accent colours; Stripe and OG values
   are provider/image constraints and are excluded from this gap.
8. Checkout payment rows use `focus-within:ring-brand/45`; the solid-brand focus rule
   requires replacing that tint with `.focus-ring` or an equivalent.

Resolved in this revision: `.focus-ring` is now solid brand (was `brand/45`, 1.88:1),
checkout fields use `--control-border` instead of the hairline (1.34:1 → 3.67:1), and
every checkout input has an accessible name plus an `autocomplete` token.

## 8. Changelog

| Version | Change |
| --- | --- |
| 1.0 | First complete system: `foundations.md`, `components.md`, `preview.html`. Added `--stone-ink` and `--control-border`; focus ring strengthened to solid brand; checkout fields moved to the control border with labels. |
| 1.1 | Serif accent is upright, not italic — `next/font` no longer loads the italic face. Added component specs for verified reviews and Foldren Assist. Dark tokens remain reserved and unused. |
| 1.2 | Dropped Instrument Serif entirely. `--font-serif` is now the OS serif stack (`ui-serif, Georgia, serif`); the accent phrase keeps its voice without a web font. |
| 1.3 | No serif face at all. `--font-serif` aliases `--font-geist-sans`, so the accent phrase renders in the same sans family as the rest of the UI. |
| 1.4 | Added a generated current-state companion under `docs/design/`: token mirror, interactive audit preview, and map. Recorded the Settings screenshot input variant and refreshed the tracked deviations. Canonical authority remains `globals.css` plus these specs. |
| 1.5 | Personal details inputs now use the 48px sign-in pill (`fieldInput`) for all three fields, including the read-only email. Shipping address and change-password fields keep the compact `settingsFieldInput` variant. Mockup, token mirror, and component specs updated. |
| 1.6 | Shipping address and password fields also move to `fieldInput`. The compact `settingsFieldInput` variant is removed; every account/auth field now shares one 48px pill. Mockup, token mirror, tests, and component specs updated. |
| 1.7 | Settings save-error feedback moves to `settingsFeedbackPill`: the same 48px white/ink pill as the fields, with `role="alert"` and written error copy. Auth forms keep the destructive `errorPanel`. |
| 1.8 | Settings save-error feedback becomes plain 14px destructive text (`settingsErrorText`) with no panel or pill. `role="alert"` and the written message are unchanged. |

