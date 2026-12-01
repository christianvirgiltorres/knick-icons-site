# 0004: Three generated glow variants, played one icon at a time

- Status: accepted, 2026-12-01
- Context: Christian asked for a "radiant glow" version of the icons: either a light gliding just outside the
  silhouette, or a pulsing radiance of black/white shades inside the glass. A prototype on `search` and `heart`
  (branch `exp/glow-variant`, `/lab/glow`) compared both and the combination. He chose to keep all three.
- Decision:
  - Every icon ships three variants next to the original:
    - **outer (A)**: a halo just outside the silhouette (dilate 0.5, blur 1.55, cut out of the icon) with a
      glint and a shade that orbit the icon every 6s.
    - **inner (B)**: inside the window shape, a soft core breathes (3.6s) against a counter-pulsing dark rim.
    - **both (C)**: A and B together.
  - They are generated, never drawn: `src/lib/glow/generate.ts` builds them from each library SVG
    (see 0007). The library repo is unchanged; the files live in this repo under `public/icons-glow/`.
  - The page never animates the grid. The grid shows originals; only the hovered (mouse, behind
    `(hover: hover)`) or keyboard-focused cell mounts its outer-glow file, fading in with opacity once decoded.
    The detail panel has a Variant switcher (Original / Outer / Inner / Both) and plays the one chosen variant
    in its 144px preview; the 16–32px size row uses still frames. While the panel is open the grid glows nothing.
  - Copy SVG, Download SVG and Copy React follow the chosen variant and surface
    (`heart-outer.svg`, `heart-outer-light.svg`, `<GlowIcon name="heart" variant="outer" />`).
- Rejected:
  - **Animating the whole grid.** Measured on the prototype (Chrome trace, CPU throttled 4x, median of 3):
    24 icons at 48px cost 732 (outer), 548 (inner) and 1020 (both) ms/s of paint + raster, and 175–200 ms/s on the
    main thread. Each SVG image re-rasterizes every frame; nothing is compositor-accelerated. 162 cells would be worse.
  - **CSS filters / box-shadow on the original `<img>`.** Cannot follow the silhouette from inside or reach the
    window shape, and `drop-shadow` animation repaints too.
  - **Picking a single winner.** Outer is the best on dark, but Christian wanted all three to exist.
  - **Shipping variants in the npm package now.** The library is the user's call (lupin's repo); proposed later.
- Measured (shipped build, 1440×900, CPU 4x, 3s trace, median of 3; `variants-perf.json`):
  - Grid, nothing hovered: **0 ms/s** paint + raster, 0 paint events/s.
  - Grid, one hovered 40px cell: 273 ms/s paint + raster, ~117 paint events/s.
  - Detail panel, outer at 144px (plus 4 still sizes): 801 ms/s paint + raster.
  - All 60fps in the prototype runs; no long frames.
  - Files: 1,944 (162 × 3 × dark/light × moving/still), 11.9 MB raw, 3.9 MB gzipped. Median moving dark file:
    outer 5.7 KB, inner 5.6 KB, both 7.0 KB raw (about 2.0, 2.0 and 2.3 KB gzipped). The originals total 0.7 MB.
- Consequences:
  - The repo grows by ~12 MB of generated SVG. Each file keeps the library's MIT `<metadata>` block (~1.1 KB).
  - Variant visibility depends on the drawing. Inner is faint on icons with small or thin glass windows
    (more, arrow-clockwise/counterclockwise, scooter, download, upload, anchor, arrow-sync, drag, food).
  - Light surfaces: see 0005. At 24px and below the glow is too faint to read.
