# 0007: The generator is the lever; files and manifest are its output

- Status: accepted, 2026-12-01; the generator's location is superseded by 0008 (it moves to the library)
- Context: 1,944 files cannot be reviewed or edited by hand, and a tweak to one palette value touches all of
  them. 0001 already makes the library the source of truth for icons; the glow files need the same discipline.
- Decision:
  - `src/lib/glow/generate.ts` is pure: `generateGlow(name, source, variant, {tone, animate})` and
    `glowFiles(name, source)` (all 12 files for one icon). It relies on the library's `knick-<name>-window` and
    `knick-<name>-rear` ids and renames every id to `kg-<name>-` so many icons can share a page. A missing id is a
    `GlowError` with a fix, collected with every other problem.
  - `buildSiteData(snapshot)` in `src/lib/manifest/build.ts` returns the manifest plus every generated file
    (`icons/` and `icons-glow/`). The manifest lists each icon's three variants with the byte size of all four
    files, and `stats` records file count, total and median sizes. zod requires exactly three variants per icon.
  - `kn sync` wipes `public/icons/` and `public/icons-glow/` and writes them from `buildSiteData`.
    `kn check` rebuilds in memory and fails on any missing, changed or extra file, or a manifest drift.
    `kn doctor` reports the glow file count. `kn glow <icon…> | --all` writes variants for inspection.
  - Tests: unit tests check the manifest lists every file at the right size (from the snapshot and from the
    committed tree); e2e downloads are compared byte-for-byte with `public/icons-glow/`.
- Consequences: To change the glow, edit the generator and run `npm run kn -- sync`; the diff shows every
  affected file. Never edit `public/icons-glow/` by hand. A library icon without the window/rear ids fails the sync
  with a pointer to the icon instead of shipping a broken variant.
