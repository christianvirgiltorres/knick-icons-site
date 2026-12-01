# 0005: Separate glow files for dark and light surfaces

- Status: accepted, 2026-12-01
- Context: A glow is light on a dark page but has to be shadow on a white one. One file cannot do both: an SVG
  `<img>` cannot see the page behind it, and `prefers-color-scheme` follows the OS, not the surface the icon sits on.
  In the prototype the dark palette on white looked like dirty smudges.
- Decision:
  - Each variant has a dark file (`<name>.svg`) and a light file (`<name>.light.svg`) built from tone palettes in
    `GLOW_TONES`:
    - dark: halo `#a4a4aa` at .42, white glint, `#1c1c1f` shade, white core peaking at .62, `#141416` rim.
    - light: halo `#55555b` at .34, `#111113` glint, white shade, `#2c2c30` core peaking at .5, white rim.
  - The surface is chosen by the caller (`surface="light"`), not guessed. The detail panel's Dark/Light toggle
    picks the file, and download names say so (`heart-outer-light.svg`).
- Findings (contact sheets of all 162 icons, Dec 1, 2026):
  - Outer on light reads as a soft moving drop shadow. It helps the frosted icons (airplane, balloon, bookmark,
    drop, heart) get an edge on white.
  - Inner and both on light look muddy, like grey smoke inside the glass. They are generated so the set is
    complete, but the panel warns when you pick them on Light, and the docs recommend outer for light surfaces.
  - No file clips: an automated check drew every still file and found no non-transparent pixels on the edge.
- Consequences: Twice the files. A third surface (e.g. mid-grey) would mean another palette and 486 more files.
