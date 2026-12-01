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

On drift: `npm run kn -- sync`, review `git diff src/generated public/icons`, commit. If sync fails, it prints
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

Unit tests also enforce the motion rules on every stylesheet (`tests/unit/css-rules.test.ts`).

## 4. Production

```sh
npm run kn -- verify --base-url https://knick-icons.vercel.app
```

Then confirm the shown version equals `package.json` in the library: `npm run kn -- releases`.

## When something fails

Read the failing step's output; `kn` prints `next:` with the command to run. Playwright keeps a trace for failures
in `test-results/` (`npx playwright show-trace <zip>`).
