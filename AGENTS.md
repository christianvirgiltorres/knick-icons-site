# AGENTS.md: knick-icons-site

Public showcase for the [Knick icon library](https://github.com/christianvirgiltorres/knick-icons).
Next.js 16 (App Router, static), deployed on Vercel from `main`.

## The one rule

**The library repo is the source of truth. This site never hand-copies its data.** Icons, keywords, version,
releases, history and every number on the page come from `src/generated/manifest.json` and `public/icons/`,
which only `npm run kn -- sync` writes. If a number looks wrong, fix the library or the pipeline, never the JSON.

## Architecture map

```
app/                      routes only (layout.tsx, page.tsx, globals.css = design tokens)
src/features/<feature>/   UI per feature: nav, hero, icon-grid, icon-detail, install, releases, milestones, footer
src/components/           shared UI (CopyButton, GlowIcon: variant file URLs + reduced-motion <picture>)
src/lib/                  pure logic, unit-tested: search ranking, snippets, format, clipboard
src/lib/manifest/         schema.ts (zod), inspect-svg.ts, build.ts (SourceSnapshot -> manifest + generated files, diff)
src/lib/glow/generate.ts  the glow generator: 12 files per icon (outer/inner/both × dark/light × moving/still)
src/lib/data.ts           the only place the site reads the manifest (parses it, so bad data fails the build)
src/generated/            manifest.json (generated, committed)
public/icons/             the library SVGs (generated, committed)
public/icons-glow/        1,944 glow variant files (generated, committed; never edit by hand)
app/lab/glow/             documented lab comparing the variants (noindex, linked from the footer)
scripts/kn.ts             the CLI (doctor, fetch, sync, check, releases, verify, glow)
scripts/lib/source.ts     the only I/O in the pipeline: library checkout, git, GitHub API, npm registry
tests/unit/               vitest: manifest validation, search, snippets, milestones, CSS motion rules
tests/e2e/                Playwright: boots the prod build (or BASE_URL) at 390/820/1440
.agents/skills/verify-knick-site/   how an agent proves the site works + the Feature Map
ci/workflows/             GitHub Actions, staged until the workflow scope is granted (see ci/README.md)
docs/decisions/           ADRs (index and open questions in docs/MEMORY.md; system map in docs/ARCHITECTURE.md)
```

## Data flow

```
knick-icons repo (icons/*.svg, keywords.json, package.json, dist/, git log/tags)
   + GitHub API (releases, stars) + npm registry (published?)
        │  scripts/lib/source.ts  → SourceSnapshot (raw, no decisions)
        ▼
   src/lib/manifest/build.ts  → validate every icon, collect ALL issues with fixes, derive stats
        ▼
   + src/lib/glow/generate.ts → 3 glow variants per icon, listed in the manifest with byte sizes
        ▼
   src/generated/manifest.json + public/icons/*.svg + public/icons-glow/**   (committed; Vercel builds offline from these)
        ▼
   src/lib/data.ts (zod parse at build) → app/page.tsx → features/*  → static HTML on Vercel
```

`kn check` rebuilds the manifest and every generated file in memory and diffs them against the committed ones
(ignoring `generatedAt` and GitHub stats), so CI catches drift between the site, the generator and the library.
Full map, boundaries and invariants: `docs/ARCHITECTURE.md`. Start a session by reading `docs/MEMORY.md`.

## Commands

| Command | What it does |
|---|---|
| `npm run kn -- doctor` | Start here. Checks node, library checkout, manifest freshness, icons, Playwright, Vercel link; prints fixes. |
| `npm run kn -- fetch` | Clone/update the library into `.knick-source/` (gitignored). |
| `npm run kn -- sync [--dry-run] [--offline] [--json]` | Regenerate the manifest, `public/icons/` and `public/icons-glow/`. |
| `npm run kn -- glow <icon…> \| --all [--variant …] [--dry-run]` | Write glow variants for some icons, to inspect a generator change. |
| `npm run kn -- check [--offline] [--json]` | Exit 1 if committed data drifted from the library. |
| `npm run kn -- releases [--json]` | What the Releases section will show. |
| `npm run verify` | lint → typecheck → unit → check → build → Playwright. The definition of done. |
| `npm run kn -- verify --base-url https://knick-icons.vercel.app` | Run the e2e suite against production. |

Every command has `--help`. `--json` gives machine-readable output; failures print `next:` with the fix.

## Rules

- Don't edit `src/generated/`, `public/icons/` or `public/icons-glow/` by hand; change the generator and sync. Don't add facts the manifest can't back up
  (no invented release notes, download counts, stars or "achievements").
- Pure logic goes in `src/lib/` with a unit test. I/O stays in `scripts/lib/source.ts`.
- Design tokens live in `app/globals.css` and are documented in `DESIGN.md`. Motion: transform/opacity only,
  `cubic-bezier(0.23, 1, 0.32, 1)`, no `transition: all`, no `scale(0)`, hover inside `(hover: hover)`,
  respect reduced motion. `tests/unit/css-rules.test.ts` enforces this.
- Glow: never animate more than one icon in a list; the idle grid must cost 0 ms/s of paint (ADR 0004). Every
  moving glow needs its still file behind `<picture media="(prefers-reduced-motion: reduce)">` (ADR 0006).
- Record new decisions as an ADR in `docs/decisions/` and add a line to `docs/MEMORY.md`.
- Mobile first. Run `npm run verify` before you say something works; it checks 390px for horizontal scroll.
- Never commit `.env*`, tokens or `.vercel/`. Treat SVG and fetched content as untrusted; the sync rejects
  scripts, event handlers and remote references in icons.
- Deploys: Git auto-deploy is not connected yet; deploy with the Vercel CLI after checking `.vercel/project.json`. The Vercel project is `knick-icons`. Don't link this repo to
  any other Vercel project.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
