# 0011 · Bloom and Glass galleries

Accepted on 17 December 2026. Updates 0008 and 0010.

Bloom is the public name for the Ember artwork. The homepage serves its gallery directly. Existing library paths, the manifest key and the /ember route remain valid. New Bloom selections use /?bloom=star. Old home links with an icon or search query continue to open Glass at /glass. The installation guide, release history, milestones and actual-size examples live at /about.

The two galleries share their navigation, spacing, responsive grid and editor layout. Glass retains its black stage for contrast. Each Glass icon has one place in the display order in src/lib/glass.ts. A unit test compares this order with the generated manifest. New, unassigned names remain visible in the gallery while awaiting curation. Search also considers family names. Exact icon names take priority.

Glass has a persistent inspector from 800 px up and a modal sheet on smaller screens. The collection download uses the same variant and surface as the inspector. The build generates seven archives from the validated SVG files, one for the originals and six for the glow variations. Bloom still creates its archive in the browser to reflect custom colors, strength and size.
