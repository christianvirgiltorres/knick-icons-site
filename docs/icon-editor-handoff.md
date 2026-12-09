# Knick icon editor • implementation handoff

**Status, 9 December 2026.** Product and engineering plan. The six audio icons and captioned gallery exist locally. The editor described here is proposed. Start with milestone 1.

**First experience to build.** Open Camera from the gallery, choose **Customize**, and drag **Depth**. The body should sit farther above its shadow while the lens and shutter stay crisp. Drag **Smoothness** and the transition from light to dark should soften without shrinking the lens. Choose a blue **Outer glow**, compare with the original at 24px, then download the exact treatment you see. This is the acceptance walkthrough for the first working slice.

## The controls

| Control | What the person sees | Proposed rendering behavior |
| --- | --- | --- |
| Shade • lighter to darker | The graphite body and glass face shift in tone. The glint remains distinct from the face. | Move designated material stops relative to their authored luminance. Preserve stop order, masks, transparent regions and deliberate cutouts. Leave glow color independent. |
| Depth • shallow to deep | Raised parts separate from their base. At 24px the microphone slots still read. | Scale the existing shadow offset and opacity, then adjust the separation between rear edge and face where the drawing supports it. Clamp offsets to the available filter region and preserve silhouette alignment. |
| Smoothness • crisp to soft | Bevels go from a tight edge to a gradual light roll-off. | Widen or narrow the transition between selected gradient stops. Adjust local diffusion only on mapped shading layers. Keep the outside contour, interior glyphs and hit area sharp. |
| Glow color and strength | Pick a color with a swatch, native picker or hex field. Strength changes its visibility. | Support Off, Outer, Inner and Both using the existing modes. A six-digit sRGB color drives halo, glint and core through separate tones; keep the mask neutral. Scale intensity independently. Test pale colors on white and dark colors on black. |
| Surface, size and motion | Judge the drawing at 16, 20, 24 and 32px beside the enlarged view. Pause motion while comparing edges. | Keep the exported background transparent. Surface selects the existing light/dark glow treatment; label that dependency. Honor reduced motion on first open. Offer an explicit still or animated export when motion is supported. |

Proposed slider values are 0–100 in whole steps, with 50 as the authored midpoint for each material control. The endpoints should be calibrated per drawing family. Strength at zero produces a visibly unlit result. Opening Customize inherits the selected catalog variant and surface. The untouched treatment must reproduce the corresponding catalog asset exactly.

## How editing should feel

- Keep the current **Copy SVG** and **Download** actions one click away for someone browsing. **Customize** opens an editing view in the existing detail flow. On desktop, put the large preview beside the controls. On a phone, keep the artwork visible while a slider is being adjusted and keep the export actions within reach.
- Give each slider a visible value, a keyboard-operable range input and a precise numeric field. Treat a whole drag as one undo step. Support undo, redo, per-control reset and **Reset all**. Make **Compare original** work by click, touch and keyboard; returning to the edit restores the exact draft.
- Show one moving preview. Keep the actual-size row still. Render the selected icon while dragging, and keep the gallery static. Disable export during a pending render, then enable it for the latest completed settings.
- Keep a draft per icon for the open session. Closing and reopening a sheet restores that icon’s settings. Stepping through Playback does not silently recolor the whole family. A later **Apply this look to another icon** action can deliberately reuse the settings.
- Keep input labels, visible focus and thumb targets usable on touch. The sheet’s arrow-key navigation must yield to sliders, numeric fields, selects and the color picker. Announce completed actions such as copying or resetting without announcing every drag tick.

## What the source supports today

The library at `92e0c9a` has 345 original SVGs and 4,140 generated glow assets. The gallery implementation baseline is `08367e9`. A scan of every original SVG found the named `window` and `rear` layers in **345/345**, `cast` in **341**, `bevel` in **330** and `diffuse` in **105**. These counts identify potential hooks. They do not establish which attributes are safe to edit visually.

Microphone and the track controls use a compact face/bevel construction. Headphones uses a clipped frost layer. Camera uses a shell, seam, lens ring, socket and a shared soft filter. A global blur would smear its shutter detail, and blindly changing every matching gray would alter masks. Test the material controls on all three constructions before fixing the slider ranges.

| Existing source | What the next implementation should reuse |
| --- | --- |
| [Gallery browser](../src/features/icon-grid/IconBrowser.tsx) and [family plates](../src/features/icon-grid/FamilyPlates.tsx) | Both entry points already open one detail sheet and preserve browsing order. |
| [Detail sheet](../src/features/icon-detail/IconDetail.tsx) | Selection, surface and variant controls, actual-size row, clipboard and Blob download. It currently reads a static URL for export. |
| [Site glow generator](../src/lib/glow/generate.ts) | Pure SVG generation, padded viewBox, two palettes, outer mask, inner clip, animations and stills. Extend the existing palette inputs with optional color and strength; preserve default output. |
| [Glow display](../src/components/GlowIcon.tsx) and [loading shapes](../src/lib/loading-shapes.ts) | Optical size compensation, still sources and reduced-motion behavior. A 24px drawing needs a 32px padded image with the current glow geometry. |
| [State previews](../src/features/icon-detail/StatePreview.tsx) | The catalog can morph between paired states. In Customize, show the selected state’s rendered SVG; selecting its partner switches to the partner’s draft. |
| [Manifest validation](../src/lib/manifest/inspect-svg.ts) and [unit tests](../tests/unit/glow.test.ts) | Existing SVG checks and deterministic generation tests. In the sibling library, inspect `icons/`, `scripts/build.py` and `scripts/glow.py`. Package and site generators both produce stock variants. |

## Rendering and export contract

1. **Persist settings as data.** Proposed v1 fields are `version`, `icon`, `shade`, `depth`, `smoothness`, `glowMode`, `glowColor` (null means the authored palette), `glowStrength`, `surface` and `motion`. Keep zoom, compare and undo history outside the exported settings. Validate icon membership, enums, finite numeric limits and hex input before rendering.
2. **Map the artwork.** Inventory the original library SVGs and classify editable roles by actual element, attribute and use. Start with explicit profiles for the pilot drawings. Then group common constructions and add overrides for exceptions. Where a control has no verified mapping, disable it with a short reason. Record each icon’s support for shade, depth, smoothness and glow. If source annotations are needed, add them in the library and run its build and the site sync.
3. **Render one result.** Load the trusted, manifest-listed source once. For a customized treatment, parse the SVG as XML, edit only approved attributes on mapped nodes, serialize, then call the glow generator if needed. Keep title, license metadata, ID references, clipping and original geometry valid. Produce a still result and a moving one only when applicable. Keep custom assets in memory. Pre-generating each color and slider combination would multiply the checked-in assets with every value.
4. **Use the same result everywhere.** The large preview, size row, clipboard and download consume the same render result for the chosen motion mode. Preserve glow padding while previewing the drawing at the stated size. Revoke superseded Blob URLs after replacement. Discard late fetches or renders after rapid changes or icon switches. On failure, keep the settings, explain the error, and allow a retry. Never substitute a stock download for a failed custom export.
5. **Make the file usable elsewhere.** Include an informative filename such as `camera-custom-outer-still.svg`. For an edited icon, the React example should load the downloaded asset and account for its glow padding. A stock Knick component import cannot reproduce custom settings. Preserve the current direct import and original bytes for stock usage.

## Build sequence and acceptance gates

| Milestone | Work and dependency | Evidence to hand back |
| --- | --- | --- |
| 1. Prove the artwork | Before building the editor form, render neutral, low and high shade, depth and smoothness on Camera, Microphone and Headphones. Render a custom outer glow on light and dark surfaces. Try one combined treatment. | A labeled sheet at 24px and enlarged size, with originals beside each treatment. Verify baseline parity, transparent edges and legible small features. Record which mapping produced each change. |
| 2. Complete one editing loop | Use the approved pilot mappings in the detail sheet. Implement sliders, precise inputs, color and strength, compare, reset, undo/redo and SVG copy/download. | Perform the Camera walkthrough on desktop and mobile. A downloaded still opened separately must match the corresponding preview. Test changing a slider and exporting immediately. |
| 3. Expand catalog coverage | Audit every original, implement shared material profiles and test exceptions. Extend glow to Inner and Both. Include a thin arrow, Folder, the Play/Pause pair, a mostly frosted icon and every loading shape. Use the library’s authored still source where one exists. | A 345-row capability report with reasons for exceptions. Test each profile at extremes on both surfaces, check every exported reference resolves and inspect a representative contact sheet. Claim support per control from the report. |
| 4. Verify and release | Exercise family navigation, deep links, keyboard adjustments, error recovery, still/animated export, reduced motion, source licensing and an empty/reset draft. Check Safari/WebKit as well as Chromium, particularly the animated loading preview. | Site verification at 390, 820 and 1440px. Compare idle grid paint and drag responsiveness with the current gallery under the same CPU throttle. Prove the neutral path still produces the shipped assets. |
| 5. Reuse a look | Once individual exports are reliable, add named local presets and a versioned share link or settings file. Then consider applying a look to a family and downloading that family as a ZIP. | Reloading a preset reproduces the same settings and artwork for the same source revision. Unknown versions or incompatible icons give a recoverable message. |

**First-release boundary.** Prioritize the four requested edits, a responsive preview and trustworthy SVG export. Presets and sharing can follow the editing loop. PNG export, a public React customization API and cloud-synced accounts are separate product decisions. The browser can deliver the initial editor with the existing static site.

## Resume from another account

On the same computer, open the folder containing the sibling `knick-icons/` and `knick-icons-site/` checkouts. Read this file, the site’s [AGENTS.md](../AGENTS.md), [DESIGN.md](../DESIGN.md) and [decision log](MEMORY.md). Confirm the site contains `08367e9` and the library contains `92e0c9a` with `git merge-base --is-ancestor <hash> HEAD` inside the corresponding checkout. These commits include the gallery and audio batch. Use only original Knick assets.

For a fresh workspace with Git access, extract the accompanying handoff ZIP into an empty directory. Run the following from that directory. The bundles carry the local commits beyond the GitHub baselines and leave the remote branches untouched.

```sh
git clone https://github.com/christianvirgiltorres/knick-icons.git
git -C knick-icons fetch ../knick-icons.bundle refs/heads/main
git -C knick-icons switch -c editor-handoff FETCH_HEAD
git clone https://github.com/christianvirgiltorres/knick-icons-site.git
git -C knick-icons-site fetch ../knick-icons-site.bundle refs/heads/main
git -C knick-icons-site switch -c editor-handoff FETCH_HEAD
```

For development, use the site’s Node 24 environment. From the site checkout, run `npm ci`, set `export KNICK_SOURCE=../knick-icons`, then run `npm run kn -- check --offline` and `npm run dev`. Before completing implementation run `npm run verify`; run the library’s `npm run check` and `npm run lint` if its sources changed. The site’s generated directories are owned by `npm run kn -- sync`.

**Prompt to paste into the next chat**

> Read knick-icons-site/docs/icon-editor-handoff.md and the site’s AGENTS.md. Start at milestone 1 using the local gallery and audio-icon commits named in the handoff. Build the Camera, Microphone and Headphones material study. Show shade, depth, smoothness and a custom glow at 24px and enlarged, then report which treatments hold up before extending them to the whole library.
