# 0003: Static Next.js on Vercel, auto-deploy from main, public repo

- Status: accepted, 2026-12-01
- Context: The site is an open-source showcase. It has no secrets, no user data and no runtime API.
- Decision:
  - Next.js 16 App Router, fully static (`/` prerenders). No environment variables are required to build.
  - Public GitHub repo `christianvirgiltorres/knick-icons-site`, scanned for secrets before the first push;
    `.env*` and `.vercel/` are gitignored.
  - New Vercel project `knick-icons`, Git-connected so `main` deploys to production and PRs get previews.
  - CI (GitHub Actions, in `ci/workflows/` until enabled; see `ci/README.md`) runs lint, typecheck, unit tests, `kn check` and the Playwright suite. Nothing in CI
    publishes or deploys; the scheduled library-sync workflow only opens a PR for a human to merge.
- Consequences: Rolling back is a Vercel "promote previous deployment" or a git revert. The npm package is not
  published by this repo; that stays a human decision in the library repo.
