# Knick site design system

Reference: [atlasformac.com](https://atlasformac.com), studied on 2026-12-01 by fetching its HTML/CSS
(`/_site/foundations.css`, `design.css`, `sections.css`) and reading computed styles with Playwright at
1440 × 900 and 390 × 844. The tokens below are what Atlas actually ships, then adapted where Knick needs
something different. Every adaptation says why.

## What Atlas does

- One light page, near-black ink `#111111` on white. Secondary ink is the same black at 50%, tertiary at 25%.
- Hero headline in two tones: a statement in full ink, then the explanation continuing in tertiary grey.
- One typeface family (SF Pro Display, self-hosted as "Atlas SF Pro Display"), weight **500** for both body and
  headings, headings tracked **−0.025em**, body tracked **+0.2px**.
- Narrow reading column (**768px** content width, **24px** gutter) and a generous 4px-based spacing scale up to 120px.
- Black pill primary button, 4% grey pill secondary, 50px tall, 600 weight label.
- Media in rounded cards (12px media radius, 28px card radius), hairlines at 12% ink.
- Quiet motion: 180ms fast, 320ms move, ease-out curves.

## Fonts

| Role | Atlas | Knick (free, via `next/font`) | Why |
|---|---|---|---|
| Display + UI | SF Pro Display (licensed, Apple only) | **Inter** (`next/font/google`, variable) | Closest free match to SF Pro's proportions; Atlas itself also ships InterVariable as a fallback face. |
| Code | — | **JetBrains Mono** 400/500 | Atlas has no code. Knick shows snippets, so it needs a mono with clear `{}` and `0/O`. |

## Type scale

| Token | Size | Weight | Tracking | Line height | Used for |
|---|---|---|---|---|---|
| `--type-display` | clamp(40px, 5vw + 12px, 54px) | 500 | −0.025em | 1.1 | Hero headline (Atlas: 43→54px) |
| `--type-section` | clamp(28px, 2vw + 20px, 32px) | 500 | −0.025em | 1.1 | Section titles (Atlas: 32px) |
| `--type-question` | 24px | 500 | −0.025em | 1.1 | Card and sheet titles (Atlas: 27px) |
| `--type-body` | 20px | 500 | 0.2px | 1.3 | Lead copy (Atlas: 20px) |
| `--type-reading` | 17px | 500 | 0.2px | 1.6 | Paragraphs (Atlas: 18px) |
| `--type-ui` | 16px | 500/600 | 0 | 1.3 | Buttons, inputs; 16px stops iOS zoom on focus |
| `--type-meta` | 14px | 500 | 0 | 1.3 | Eyebrows, metadata (Atlas: 14px) |
| `--type-caption` | 12px | 500 | 0 | 1.4 | Sources under numbers (Atlas: 12px) |

## Color tokens

Light sections (text, install, releases):

| Token | Value | Contrast on white |
|---|---|---|
| `--paper` | `#ffffff` | — |
| `--ink` | `#111111` | 18.9:1 |
| `--ink-2` | `rgba(17,17,17,.62)` | 5.3:1 (AA body). Atlas uses 50%, which is 3.5:1, too low for small text |
| `--ink-3` | `rgba(17,17,17,.5)` | 3.5:1, only for large display text (AA large). Atlas uses 25% (1.9:1) |
| `--card` | `rgba(17,17,17,.04)` | Atlas `--ds-t-card` |
| `--line` | `rgba(17,17,17,.12)` | Atlas `--atlas-line-opacity: 12%` |

The stage (dark sections, where the icons live): `--stage #000`, `--stage-ink #f5f5f5`,
`--stage-ink-2 rgba(245,245,245,.64)`, `--stage-card rgba(255,255,255,.05)`, `--stage-line rgba(255,255,255,.12)`.

### Why a dark stage (Atlas has none)

Knick icons are graphite bodies with frosted-glass windows and white edge highlights. Rendered all 162 on
black and on white ([dark](docs/assets/sheet-dark.png), [light](docs/assets/sheet-light.png)):

- On **black** every icon reads clearly.
- On **white** the frost-dominant icons wash out: balloon, bookmark, heart, drop, flash, play, send,
  subtract, radio-button-empty, airplane and umbrella lose most of their silhouette.

So the grid, hero stage and milestones sit on black; prose sits on white for contrast and rhythm. The detail
sheet has a Dark/Light backdrop toggle so people can judge an icon on their own surface.

## Spacing scale (4px base, Atlas values)

`--s-1 4` · `--s-2 8` · `--s-3 12` · `--s-4 16` · `--s-5 20` · `--s-6 24` · `--s-8 32` · `--s-10 40` ·
`--s-12 48` · `--s-16 64` · `--s-20 80` · `--s-24 96` · `--s-30 120`

Layout: `--gutter` 20px mobile / 24px from 720px; `--content` 768px (reading); `--wide` 1120px (grid needs more
room than Atlas's single column); `--nav-h` 56px / 64px. The nav and every section use the same `.container`
so their left edges line up at every breakpoint (asserted by the e2e suite).

## Radii

`--r-media 12px` (grid cells, code, stat cards; Atlas media radius) · `--r-card 20px` (stages, sheets; Atlas uses
28px, reduced because Knick's cards are smaller) · `--r-pill 999px` (buttons, chips, search).

## Motion rules (enforced by `tests/unit/css-rules.test.ts`)

1. Animate only `transform` and `opacity`. Never `transition: all`.
2. Easing `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`; durations `--t-fast 180ms`, `--t-move 320ms` (Atlas values).
3. Never animate from or to `scale(0)`; entrances start at `scale(0.96–0.98)` plus a small `translateY`.
4. Every `:hover` lives inside `@media (hover: hover)` so touch devices never get stuck hover states.
5. `prefers-reduced-motion: reduce` collapses all animation and transition durations, and smooth scrolling is
   only enabled under `no-preference`.
6. Press feedback is `scale(0.94–0.97)` on `:active`.

## Collections

- Home at `/` pairs Bloom with live palette swatches and interface examples. The smaller Glass preview keeps its dark stage. Search and export controls live in each gallery.
- Bloom at `/bloom` uses the warm paper and ink from the original Ember editor. Glass at `/glass` keeps the dark stage, with subdued charcoal panels and a light primary action.
- Both galleries use the same sticky collection bar, mono family headings, square cells, five or ten columns and a 336px inspector. Under 800px the inspector becomes a native bottom sheet.
- The Glass guide at `/about` retains the white navigation, two-tone hero, actual-size examples, installation instructions, milestones and releases.

## Glow motion (ADRs 0004–0006)

- The motion is inside each generated SVG: outer = a glint and a shade orbiting every 6s (linear); inner = a core breathing over 3.6s (ease-in-out) (opacity .08 → peak, scale .92 → 1.03,
  never 0) against a rim pulsing .75 → .2. Transform and opacity only. These are loops, so they use linear and
  ease-in-out; anything that enters or responds to the user on the page uses the ease-out curve.
- On the page: the grid fades a cell's glow in with opacity (320ms ease-out) once the file decodes; only the hovered
  (behind `(hover: hover)`) or focused cell glows. The detail panel plays the chosen variant at 144px; the size row
  uses still frames.
- Surfaces: dark files on dark backgrounds, `.light` files on light ones. Recommend outer on light; inner and both
  look smoky there.
- Reduced motion: still files via `<picture media>`, because SVG `<img>` ignores the page's preference.
