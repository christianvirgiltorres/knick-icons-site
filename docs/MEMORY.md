# Memory

What this project has decided and learned, so the next person (or agent) starts where we left off.
Dates are Asia/Manila. Add a line here whenever you add an ADR or learn something that changes a plan.

## Decisions

| ADR | Date | Status | In one line |
|---|---|---|---|
| [0001](decisions/0001-generated-data-pipeline.md) | 2026-12-01 | accepted | The library is the source of truth; a CLI generates the manifest and icons, never hand-copied. |
| [0002](decisions/0002-design-system.md) | 2026-12-01 | accepted | Atlas-derived tokens with a dark stage for the icons; Inter + JetBrains Mono; greys raised for WCAG AA. |
| [0003](decisions/0003-deploy.md) | 2026-12-01 | accepted | Static Next.js on the `knick-icons` Vercel project from a public repo; CI staged in `ci/workflows/`. |
| [0004](decisions/0004-glow-variants.md) | 2026-12-01 | accepted | Three glow variants (outer, inner, both) for every icon, played one icon at a time, never the grid. |
| [0005](decisions/0005-surface-specific-files.md) | 2026-12-01 | accepted | Separate dark and light files with their own palettes; the caller picks the surface. |
| [0006](decisions/0006-reduced-motion-stills.md) | 2026-12-01 | accepted | A still file per variant, swapped in with `<picture media>` because SVG `<img>` ignores reduced motion. |
| [0007](decisions/0007-generator-as-lever.md) | 2026-12-01 | accepted, location superseded by 0008 | Generated glow files are never edited by hand; `kn sync/check` own them in this repo. |
| [0008](decisions/0008-glow-lives-in-the-library.md) | 2026-12-01 | proposed (waits on knick-icons#2) | The glow generator and `GlowIcon` move to the npm library; the site copies `glow/` and checks it. |

## What we know

- Outer on dark is the strongest variant; both on dark is the most radiant; inner on dark is subtle and a little milky.
- Inner and both on light surfaces look muddy (grey smoke in the glass). Outer on light reads as a moving drop shadow
  and gives frosted icons an edge. The detail panel warns on inner/both + Light.
- At 24px and below the glow is too faint to see. The panel's size row uses still frames.
- Inner is weakest on icons with small or thin glass windows: more, arrow-clockwise, arrow-counterclockwise,
  scooter, download, upload, anchor, arrow-sync, drag, food (lowest measured luminance change vs. the original).
- No glow file clips: every still file was drawn to a canvas and none has opaque pixels on its edge (Dec 1, 2026).
- Cost (Chrome, CPU 4x): an animated SVG image re-rasterizes every frame. Idle grid 0 ms/s; one hovered 40px cell
  ~273 ms/s paint + raster; the 144px panel preview ~801 ms/s. 24 animated 48px icons cost 548–1020 ms/s in the prototype.
- Vercel serves static files with `Content-Disposition: inline; filename="<file>"`, which beats `<a download>`.
  Downloads are saved from a blob URL so the name carries the variant (`heart-outer-light.svg`). Only the
  production e2e run caught this; `next start` sends no such header.
- The library's Python port (`scripts/glow.py`) produces byte-identical files to the site's original TypeScript
  generator for all 162 icons (Dec 1, 2026).
- Chrome ignores the page's `prefers-reduced-motion` inside SVG `<img>`; the `<picture>` swap works (tested).
- Files: 1,944 glow files, 11.9 MB raw / 3.9 MB gzipped; median moving file 5.7 KB (outer), 5.6 KB (inner), 7.0 KB (both).
  Each carries the library's MIT `<metadata>` (~1.1 KB).

## What's open

- **Safari and Firefox are untested** for the SVG animations and the `<picture>` reduced-motion swap.
- **A cheaper route:** render the glow as separate layers (a static halo image plus a GPU-composited rotating
  element via CSS transform outside the SVG) so the browser composites instead of re-rasterizing. Could make a
  multi-icon glow affordable. Not built.
- **Glow in the npm package:** proposed in christianvirgiltorres/knick-icons#2 (0.3.0, not merged or published).
  Tarball 101.0 kB → 346.4 kB, unpacked 1.4 MB → 13.3 MB. If install size matters, the glow files could become a
  separate package. This site's switch (branch `chore/consume-library-glow`) waits on that merge.
- **Repo weight:** ~12 MB of generated SVG is committed. If it grows (more variants or surfaces), consider
  generating at build time instead of committing.
- **CI is staged, not running** (`ci/workflows/`, needs the `workflow` scope) and **Vercel Git auto-deploy is not
  connected**; deploys are CLI. Preview deployments are behind Vercel Authentication.
- **Weak inner icons** listed above could get a per-icon tweak (bigger core) if they matter.
