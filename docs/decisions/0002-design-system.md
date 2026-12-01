# 0002: Atlas-derived design system with a dark stage for the icons

- Status: accepted, 2026-12-01
- Context: The user asked for the look of atlasformac.com: black and white, editorial type, quiet motion.
  Knick icons are graphite and frosted glass, which wash out on white.
- Decision:
  - Take Atlas's real tokens (read from its CSS): weight 500 throughout, −0.025em heading tracking, 4px spacing
    scale, 12% hairlines, pill buttons, 180/320ms motion. Details in `DESIGN.md`.
  - Use Inter via `next/font` as the free stand-in for SF Pro Display, and JetBrains Mono for code.
  - Raise Atlas's grey text opacities (50% → 62% for body, 25% → 50% for display tails) to pass WCAG AA.
  - Put the icon grid, hero strip and milestones on a black "stage"; keep prose on white. The detail sheet has a
    Dark/Light toggle because 11 frost-heavy icons lose their silhouette on white.
  - Encode the motion rules as a unit test over all CSS, not just a guideline.
- Consequences: The page alternates light and dark bands, which Atlas doesn't do. Worth it for icon legibility.
