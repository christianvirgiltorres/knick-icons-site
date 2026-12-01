# 0008: The glow variants live in the library; the site consumes them

- Status: proposed, 2026-12-01 (accepted once knick-icons PR #2 is merged)
- Context: 0007 put the glow generator in this site repo, so the site owned 1,944 files the npm library didn't
  have. Christian decided the variants belong in the npm icon library ("of course it will go to the npm icon
  library"). 0001 already says the library is the single source of truth for icons; the glow files are icon
  artwork too.
- Decision:
  - The generator moves to the library as `scripts/glow.py` (a Python port, matching the library's Python-only
    build). `scripts/build.py` writes `glow/<variant>/<icon>[.light][.still].svg` and `--check` catches a stale
    `glow/`. The library also ships `GlowIcon`, `OuterGlow`, `InnerGlow`, `BothGlow` and `glowSrc` (`knick-icons/glow`),
    and exports the files as `knick-icons/glow/*`. Proposed as knick-icons 0.3.0 (christianvirgiltorres/knick-icons#2).
  - This site no longer generates anything. `scripts/lib/source.ts` reads the library's `glow/` into the
    `SourceSnapshot`; `buildSiteData` requires all 12 files for every icon, rejects stray files, and records sizes in
    the manifest as before. `kn sync` copies them to `public/icons-glow/`; `kn check` still fails on any missing,
    changed or extra file. `kn glow` is removed (inspect variants in the library instead).
  - `src/lib/glow/paths.ts` keeps only the file naming and the 32 × 32 box geometry the UI needs.
  - `tests/unit/glow.test.ts` now checks the copied files against the invariants of 0004–0006 (padding, renamed
    ids, MIT notice, transform/opacity-only keyframes, still frames without animation), so a library change that
    breaks them fails here.
- Verified (Dec 1, 2026): the Python port's output for all 162 icons is byte-identical to the files this site
  generated (`diff -r` of the library's `glow/` against `public/icons-glow/`: no differences). Built from the PR
  branch, the site's 2,106 public files are unchanged; only the manifest's library commit, version, history and
  commit/contributor counts would change.
- Consequences:
  - Until the library PR is merged, `kn check`/`kn sync` against the library's `main` fail with one issue
    ("the library checkout has no glow variants") and a fix. So this site's change waits for the library PR. After
    the merge: `npm run kn -- fetch && npm run kn -- sync`, review, commit.
  - To change how the glow looks, edit `scripts/glow.py` in the library, rebuild there, then sync here.
  - The site keeps its own `src/components/GlowIcon.tsx` (same URL convention as the library's). It could switch to
    the package's component once the site depends on the published package; not done here.
  - Supersedes the "generator lives here" part of 0007; its invariants (never edit generated files, drift is
    caught by `kn check`) still hold.
