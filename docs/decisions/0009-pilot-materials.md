# 0009 · Camera, Microphone and Headphones material study

9 December 2026 · Milestone 1 · Proposed mappings for visual review

The Camera treatment is ready to try in the detail sheet. At 24px its shell changes tone while the lens glint and shutter detail remain distinct. The blue outer glow reads on both surfaces. Added depth is easiest to see on white, where the cast shadow separates from the body. The change in smoothness is easier to judge at 72px.

Open either sheet at 100% zoom to judge the smaller drawing at 24px. Every cell pairs the original with the treatment. A glow sample has a 32px image box around the 24px drawing.

[Black surface](../assets/material-study/dark.png) · [White surface](../assets/material-study/light.png)

| Drawing | Shade | Depth | Smoothness |
| --- | --- | --- | --- |
| Camera | Tint the shell and lens glass gradient stops. Keep the silver ring, lens glint and shutter detail at their authored colors. | Translate the shell shadow and the rear edge beneath the body. At maximum depth their vertical offsets reach 1.85 and 0.81 drawing units. The lens stays seated. | Spread or compress the shell and ring gradients along their original axes and vary the radius of the lens glass gradient. The lens circles keep their diameters. |
| Microphone | Tint the face gradient. Cap darkening at 18% so the two grille slots remain distinguishable. | Reduce cast offset, density and rear separation below midpoint. Above midpoint, shift the rear and cast sideways. Keep vertical travel and density at their authored values to protect the foot. | Vary the face and bevel gradient spans. The slots, shoulder mask and stroke widths keep their authored shapes. |
| Headphones | Tint the graphite headband and frost gradients. On white the lightest earcups have the least contrast. | Vary the cast offset and density and the translated shadow beneath the earcups. The difference is subtle on black at 24px. | Vary the frost and bevel gradient spans inside the clipped earcups. The narrow cups show the difference best at 72px. |

## Reading the controls

Each material control runs from 0 to 100 with 50 at the authored midpoint. Shade interpolates selected sRGB stops toward white by up to 26%, or toward black by up to 28% on Camera and Headphones. Smoothness scales the selected gradient span from 52% to 148% of its original length. All edits start from the original SVG. The mask colors, path data, shared soft filters and glass contours keep their original values.

The glow study uses blue `#307cff`. The existing generator derives a brighter glint for black and a deeper glint for white. The halo mask stays neutral. The combined row uses shade 65, depth 85 and smoothness 80 with that glow. On black the halo outlines the microphone yoke clearly. On white it is easiest to see around the headphone arch.

## Evidence and limits

The sheets use the three original Knick SVGs at library revision `92e0c9a`. The study checks their bytes against the synced gallery files. Neutral output matches each original byte for byte. Chromium also compares the rendered pixels at both sizes. Each non-neutral sample differs from its aligned original, and the outermost row and column on all four sides stay at or below the original peak alpha.

Camera, Headphones and the padded glow samples have fully transparent borders at both sizes. The original 24px Microphone has a faint bottom-edge shadow with peak alpha 21/255. A first pass that increased its downward travel raised that to 57/255. The revised maximum-depth sample stays at 21/255, and its 72px border is fully transparent. These measurements cover the settings shown in the sheets.

To regenerate both sheets and repeat the 108 comparisons, run this from the site checkout with Node 24 after installing the project dependencies.

```sh
KNICK_SOURCE=../knick-icons node --import tsx scripts/material-study.mjs
```
