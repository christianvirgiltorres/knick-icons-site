# knick-icons-site

The public site for **[Knick](https://github.com/christianvirgiltorres/knick-icons)**.

- Knick opens at `/` with a Bloom palette preview, interactive examples and a link to Glass.
- Bloom at `/bloom` has adjustable ink, halo and SVG size. Existing `/ember` and homepage icon links still work.
- Glass at `/glass` groups the library by family. Search by icon, keyword or family, filter by tag, and copy an SVG or React import.
- Download one icon or the entire collection with the selected settings.
- Glass offers outer, inner and combined glow for light and dark surfaces. Compare them in the [glow lab](/app/lab/glow/page.tsx).
- Both galleries have family filters and interactive interface examples. Bloom lets you save palettes locally and share links with the current style.
- Bloom guidance at `/docs` covers standalone SVGs and copying a customized React component. The package’s named React imports are for Glass.
- `/about` compares the two sets and includes the Glass installation guide, milestones and release history.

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
