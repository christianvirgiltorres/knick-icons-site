# Feature Map

Each feature: what it does, how a person reaches it, and how an agent drives or checks it.

| Feature | What it does | As a user | As an agent |
|---|---|---|---|
| Sticky nav | Brand + version, section links (≥760px), GitHub link. Stays at the top, aligned with content. | Always visible; tap a link to jump. | e2e `layout:` asserts `header.top == 0` and left edge == `.container`. |
| Hero | Two-tone headline with the real icon count, install/browse CTAs, version · license · npm status, 12-icon stage. | Top of `/`. | Count and version come from the manifest; `npm run kn -- releases`. |
| Icon grid | All icons on the dark stage, lazy-loaded SVGs. | `#icons` or "Browse icons". | e2e `icons:` checks every image decodes; `kn check` checks the files match the library. |
| Search | AND-token search over name, keywords and component, ranked (exact name > segment > prefix > keyword …). `/` focuses it. `?q=` is kept in the URL. | Type in the search field. | Logic in `src/lib/search.ts` (unit tests); e2e `search:`. |
| Tag filter | Chips for the 12 most common keyword terms (≥3 icons). | Chips under search. | Derived in `build.ts` → `manifest.facets`. |
| Detail sheet | Big preview on dark/light, 16–32px sizes, Copy SVG, Download SVG, Copy import, Copy name, usage snippets, keywords, size, source link. Arrow keys / ‹ › step. Esc closes. | Tap any icon. Share `/?icon=rocket`. | e2e `detail sheet:` reads the clipboard and the download and compares bytes with `public/icons/`. |
| Install | GitHub install command (`npm install github:christianvirgiltorres/knick-icons`, verified to export every component), React and `<img>` usage. | `#install`. | Snippets from `src/lib/snippets.ts` (unit tests). npm status from `manifest.package.npmPublished`. |
| Milestones | 12 measured facts, each with its source line. | `#milestones`. | `src/features/milestones/derive.ts` (unit tests); values from `manifest.stats`. |
| Releases | Current version (tagged or not), published releases, changelog from git. | `#releases`. | `npm run kn -- releases --json`. |
| Footer | Library, site source, license, gallery links; synced commit. | Bottom of page. | `manifest.source.commit`. |
| Data pipeline | Library → manifest + icons. | n/a | `npm run kn -- doctor | fetch | sync | check`. |
