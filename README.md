# knick-icons-site

The public site for **[Knick](https://github.com/christianvirgiltorres/knick-icons)**, a set of original glass
icons for React and the web. Live at **https://knick-icons.vercel.app**.

- Searchable grid of every icon, with a detail sheet to copy the SVG, download it, or copy the React import.
- Three generated glow variants per icon (outer, inner, both) for dark and light surfaces, with still frames for
  reduced motion: 1,944 files in `public/icons-glow/`. Compare them in the [glow lab](https://knick-icons.vercel.app/lab/glow).
- Install and usage for React and plain SVG.
- Releases and changelog read from the library's git history and GitHub releases.
- Milestones computed from the library, each with its source.

## How the data works

The icon library is the source of truth. `npm run kn -- sync` reads it and writes
`src/generated/manifest.json` plus `public/icons/`, and generates the glow variants into `public/icons-glow/`. Both are committed, so the Vercel build never needs the
network. CI runs `kn check` to fail if the site drifts from the library. See [AGENTS.md](AGENTS.md).

```sh
npm install
npm run kn -- doctor     # what's missing and how to fix it
npm run kn -- fetch      # clone the library into .knick-source
npm run kn -- sync       # regenerate data
npm run dev
npm run verify           # lint, types, unit, drift check, build, Playwright
```

Design notes: [DESIGN.md](DESIGN.md). Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Decisions and what we've learned: [docs/MEMORY.md](docs/MEMORY.md), [docs/decisions](docs/decisions).

Planned work: [Icon editor implementation handoff](docs/icon-editor-handoff.md).

MIT © Christian Virgil Torres
