# 0001: Generate site data from the library; commit the output

- Status: accepted, 2026-12-01
- Context: The site shows icons, keywords, version, releases and stats that all already exist in
  `christianvirgiltorres/knick-icons`. Copying them by hand would drift on the first library change, and the
  user asked for no invented numbers.
- Decision:
  - One deep module, `src/lib/manifest/build.ts`, turns a raw `SourceSnapshot` into a validated `Manifest`.
    It is pure (no I/O) and unit-tested. It collects **every** problem with a `fix:` hint instead of
    stopping at the first.
  - All I/O (files, git, GitHub API, npm registry) is isolated in `scripts/lib/source.ts`.
  - A small CLI (`scripts/kn.ts`) exposes `doctor`, `fetch`, `sync`, `check`, `releases`, `verify`, each with
    `--help` and `--json`, so agents can drive it instead of reading prose.
  - The output (`src/generated/manifest.json`, `public/icons/`) is **committed**. Vercel builds never touch the
    network, and a library outage can't break a deploy.
  - `kn check` diffs a fresh manifest against the committed one, ignoring `generatedAt` and GitHub stats (they
    change without the library changing). CI runs it; a scheduled workflow opens a PR on drift.
  - The site parses the manifest with zod at build time (`src/lib/data.ts`), so a hand-edited file fails the build.
- Consequences: Library changes reach the site through a reviewed PR, not automatically. Stars and npm status are
  snapshots from the last sync and say so on the page.
