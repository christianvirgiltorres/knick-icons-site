# Feature Map

Each feature: what it does, how a person reaches it, and how an agent drives or checks it.

| Feature | What it does | As a user | As an agent |
|---|---|---|---|
| Sticky nav | Brand + version, section links (≥760px), GitHub link. Stays at the top, aligned with content. | Always visible; tap a link to jump. | e2e `layout:` asserts `header.top == 0` and left edge == `.container`. |
| Hero | Two-tone headline with the real icon count, install/browse CTAs, version · license · npm status, 12-icon stage. | Top of `/`. | Count and version come from the manifest; `npm run kn -- releases`. |
| Icon grid | All icons on the dark stage, lazy-loaded SVGs. The hovered (mouse, `(hover: hover)`) or focused cell mounts its outer glow and fades it in; nothing else animates. | `#icons` or "Browse icons". Point at an icon to see it glow. | e2e `icons:` checks every image decodes; e2e `variants: the grid glows at most one icon`; `kn check` checks the files match the library. |
| Search | AND-token search over name, keywords and component, ranked (exact name > segment > prefix > keyword …). `/` focuses it. `?q=` is kept in the URL. | Type in the search field. | Logic in `src/lib/search.ts` (unit tests); e2e `search:`. |
| Tag filter | Chips for the 12 most common keyword terms (≥3 icons). | Chips under search. | Derived in `build.ts` → `manifest.facets`. |
| Detail sheet | Big preview on dark/light, 16–32px sizes (stills for glow), Variant switcher (Original / Outer / Inner / Both), Copy SVG, Download SVG and Copy React following the variant and surface, Copy name, usage snippets, keywords, size, source link. Warns on inner/both + Light. Arrow keys / ‹ › step. Esc closes. | Tap any icon, pick a variant and a surface. Share `/?icon=rocket`. | e2e `detail sheet:` and `variants: switcher …` read the clipboard and the download and compare bytes with `public/icons/` and `public/icons-glow/`; `variants: reduced motion …` checks the still swap. |
| Install | GitHub install command (`npm install github:christianvirgiltorres/knick-icons`, verified to export every component), React and `<img>` usage, and a Glow variants card with a copyable `GlowIcon` wrapper (not in the npm package yet). | `#install`. | Snippets from `src/lib/snippets.ts` (unit tests). npm status from `manifest.package.npmPublished`. |
| Milestones | 15 measured facts (incl. glow variants, glow file count and median size), each with its source line. | `#milestones`. | `src/features/milestones/derive.ts` (unit tests); values from `manifest.stats`. |
| Releases | Current version (tagged or not), published releases, changelog from git. | `#releases`. | `npm run kn -- releases --json`. |
| Footer | Library, site source, license, Glow lab, gallery links; synced commit. | Bottom of page. | `manifest.source.commit`. |
| Data pipeline | Library → manifest + icons. | n/a | `npm run kn -- doctor | fetch | sync | check`. |
| Glow variants | 3 variants per icon (outer, inner, both) × dark/light × moving/still = 1,944 files, generated in the library's `glow/` and copied to `public/icons-glow/`, listed in the manifest. | Detail sheet switcher; Install card. | `kn check` catches drift (missing, changed, extra); `glow.test.ts` checks the files' invariants; `committed.test.ts`; ADRs 0004–0008. |
| Glow lab | `/lab/glow`: search and heart in every variant on dark and light at 160/48/24px, with notes. noindex. | Footer → "Glow lab". | e2e `lab:` tests. |
