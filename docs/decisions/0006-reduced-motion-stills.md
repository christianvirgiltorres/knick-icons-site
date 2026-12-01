# 0006: Still frames for reduced motion, swapped with `<picture>`

- Status: accepted, 2026-12-01
- Context: The motion lives inside each SVG (CSS keyframes in its `<style>`). Chrome does not apply the
  document's `prefers-reduced-motion` inside an SVG loaded through `<img>`, so a media query in the file is not
  enough. Found in the prototype with Playwright's `reducedMotion: "reduce"`.
- Decision:
  - Every variant and surface also has a still file (`<name>.still.svg`, `<name>.light.still.svg`): the same art at
    a resting frame, with no keyframes.
  - `GlowIcon` (`src/components/GlowIcon.tsx`, and the copyable version in Install) renders
    `<picture><source media="(prefers-reduced-motion: reduce)" srcset="….still.svg"><img src="….svg"></picture>`,
    so the browser picks the file before any motion starts.
  - Small previews (the 16–32px row in the panel) always use stills: motion at that size is invisible but still costs a repaint.
- Consequences: Twice the files again (the still half is ~5% smaller). e2e tests assert `currentSrc` ends in
  `.still.svg` under reduced motion in both the lab and the detail panel. Safari has not been tested.
