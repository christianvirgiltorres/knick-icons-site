---
name: verify-knick-site
description: Prove the Knick icons site works, locally or in production. Use before claiming any change to this repo is done, after a library sync, or after a deploy.
---

# Verify the Knick site

The site is correct when its data matches the icon library and every feature in the
[Feature Map](references/features/README.md) works at 390, 820 and 1440px. Don't eyeball it; run the lever.

## 1. Environment

```sh
npm ci
npm run kn -- doctor        # every line should say ok; follow each "fix:" line otherwise
```

If the library checkout is missing: `npm run kn -- fetch`. If Chromium is missing: `npx playwright install chromium`.

## 2. Data is in sync with the library

```sh
npm run kn -- check --json  # {"ok": true, ...} or a "drift" list
```

`check` also covers the 1,944 glow files in `public/icons-glow/`, copied from the library's `glow/` (missing, changed or extra files).
If it reports "the library checkout has no glow variants", the checkout predates knick-icons 0.3.0: `npm run kn -- fetch`.
On drift: `npm run kn -- sync`, review `git diff --stat src/generated public/icons public/icons-glow`, commit.
To change how the glow looks, edit `scripts/glow.py` in the library and rebuild there, then sync here; never edit the files (ADRs 0007, 0008). If sync fails, it prints
every library problem with a fix; the fix belongs in the library repo, not here.

## 3. Full verification (the definition of done)

```sh
npm run verify              # lint → typecheck → unit → check --offline → next build → Playwright
npm run kn -- verify --json # same, machine-readable, with per-step timings and failure output
```

The Playwright suite (`tests/e2e/site.spec.ts`) asserts:
- manifest icon count == `public/icons/*.svg` count == the count rendered in the grid and the hero
- every grid image actually decodes (no broken icons)
- search ranks by name and keywords, and the empty state clears
- the detail sheet copies the exact SVG file, the React import and the name, and downloads `<name>.svg`
  byte-identical to the source; `?icon=<name>` deep links open it; arrows step
- no horizontal scroll and the nav stays sticky and aligned with content in every section
- every image has alt, every control has a name, one h1, contrast ≥ 4.5:1 (≥ 3:1 for display tails)
- no console errors
- variants (`variants:` tests): the switcher swaps the preview; Download and Copy SVG for Outer/Dark, Outer/Light and
  Both/Dark are byte-identical to `public/icons-glow/…` with names like `heart-outer-light.svg`; Copy React gives
  `<GlowIcon name="heart" variant="both" />`; Inner + Light shows the warning; the grid shows no glow until a cell
  is hovered (only where `(hover: hover)`) or focused, and never more than one; reduced motion serves `.still.svg`
- lab (`tests/e2e/lab.spec.ts`): `/lab/glow` renders all variants, is noindex, is linked from the footer,
  and swaps to stills under reduced motion

Unit tests also enforce the motion rules on every stylesheet (`tests/unit/css-rules.test.ts`), check the copied glow
files against ADRs 0004–0006 (`glow.test.ts`), and check that the committed manifest lists every glow file at its real byte size
with no strays (`committed.test.ts`).

### Performance check for the glow (manual, when touching the grid or GlowIcon)

The idle grid must cost nothing. With a production server running, trace it with CPU throttled 4x: the grid with
nothing hovered should show 0 ms/s paint + raster, and one hovered cell is about 270 ms/s (ADR 0004 has the numbers).
A script that does this lives outside the repo (`/workspace/pwtest/gridperf.cjs` on the agent box); the method is
in ADR 0004.

### Visual review of all variants

Render a contact sheet of every icon in every variant on dark and light (dark files on black, light files on white)
and look for clipped, muddy or broken icons. Known weak spots are listed in `docs/MEMORY.md`.

## 4. Production

```sh
npm run kn -- verify --base-url https://knick-icons.vercel.app
```

Then confirm the shown version equals `package.json` in the library: `npm run kn -- releases`.

## When something fails

Read the failing step's output; `kn` prints `next:` with the command to run. Playwright keeps a trace for failures
in `test-results/` (`npx playwright show-trace <zip>`).
