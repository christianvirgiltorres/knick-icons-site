# Architecture

How knick-icons-site turns the Knick library into a static site with glow variants. Decisions behind each part
are in [docs/decisions](decisions/); the running log of what we know is [MEMORY.md](MEMORY.md).

## System map

```
                 ┌──────────────────────────── knick-icons (library repo, read-only from here) ──┐
                 │ icons/*.svg · glow/** (scripts/glow.py) · keywords.json · package.json · dist/│
                 └───────────────┬───────────────────────────────────────────────────────────────┘
   GitHub API (releases, stars) ─┤  npm registry (published?)
                                 ▼
 scripts/lib/source.ts ── the only I/O ──►  SourceSnapshot  (raw facts, no decisions)
                                 ▼
 src/lib/manifest/build.ts  buildSiteData(snapshot)                       pure, unit-tested
   ├─ inspect-svg.ts     validate each icon (viewBox, title, license, safety)
   ├─ glow/paths.ts      the 12 glow files every icon must have (copied from the library's glow/)
   └─ schema.ts (zod)    the manifest contract; every problem collected with a fix
                                 ▼
 kn sync ──► src/generated/manifest.json · public/icons/*.svg · public/icons-glow/<variant>/*.svg   (committed)
 kn check ─► rebuild in memory, fail on any drift (manifest or file)
                                 ▼
 src/lib/data.ts (server-only, zod parse at build) ─► app/page.tsx ─► src/features/*  ─► static HTML on Vercel
                                                                        │
                                       browser fetches /icons/* and /icons-glow/* lazily, on demand
```

## The variants pipeline

The glow files are generated in the library (ADR 0008): `scripts/glow.py`, run by `scripts/build.py`, writes
`glow/{outer,inner,both}/<name>{,.light}{,.still}.svg`. This site reads that folder through `source.ts`, and
`buildSiteData` requires the 12 files from `glowEntries(name)` for every icon and copies them to `public/icons-glow/`.

1. What the library's generator does for one icon SVG:
2. Each file:
   - copies the original art, renaming ids to `kg-<name>-` so many icons can share a page;
   - widens the viewBox to `-4 -4 32 32` so the halo has room;
   - adds the variant's layers: outer = halo mask with an orbiting glint and shade, inner = breathing core and
     rim clipped to `knick-<name>-window`;
   - adds tone colours (dark or light, ADR 0005) and, unless it is a still, CSS keyframes using only transform and
     opacity, ease-out `cubic-bezier(0.23, 1, 0.32, 1)`.
3. `buildManifest` records per icon `variants: [{variant, dark, light, darkStill, lightStill}]` (byte sizes) and
   in `stats` the variant count, file count, total bytes and median sizes. zod requires all three variants.
4. The site reads only the manifest and the URL convention in `src/components/GlowIcon.tsx`
   (`variantSrc`, `variantFileName`). Nothing in the UI lists files by hand.

## Module boundaries

| Module | Owns | May import | Must not |
|---|---|---|---|
| `scripts/lib/source.ts` | git, network, filesystem reads of the library | node | make decisions about data |
| `src/lib/manifest/*`, `src/lib/glow/*` | validation, derivation, glow file naming | zod, each other | do I/O, import React, generate artwork |
| `scripts/kn.ts` | commands, writing generated files, drift reports | everything above | contain generation logic |
| `src/lib/data.ts` | parsing the committed manifest for the site | schema, generated JSON | be imported by client components |
| `src/components/GlowIcon.tsx` | file URL convention, `<picture>` reduced-motion swap | `glow/paths` | fetch or list files |
| `src/features/*` | one section of the page each | components, `src/lib/*` | read files or the network at runtime beyond the static assets |

## Invariants

- The library repo is never written to from here. Everything under `src/generated/`, `public/icons/` and
  `public/icons-glow/` is copied or derived from the library; `kn check` fails if it differs from a fresh sync.
- Every icon has exactly 3 variants and 12 glow files, and the manifest's byte sizes match the files
  (unit test `committed.test.ts`).
- The grid never animates more than one icon, and with nothing hovered or focused it animates none
  (0 ms/s paint measured; e2e `variants: the grid glows at most one icon`).
- Under `prefers-reduced-motion: reduce` every glow shows its still file (e2e, lab and panel).
- Motion is transform/opacity only, ease-out, never `scale(0)`, hover behind `(hover: hover)`, no `transition: all`
  (`css-rules.test.ts` for the site CSS; `glow.test.ts` checks the keyframes in every copied glow file).
- Downloads and copies are byte-identical to the committed generated files (e2e).
- No number on the page is typed by hand; milestones derive from `manifest.stats`.
