# CI workflows (ready, not yet enabled)

These are the GitHub Actions for this repo:

- `workflows/ci.yml`: on every push and PR, fetches the icon library, runs `kn check` (drift), then
  `npm run verify` (lint, typecheck, unit, build, Playwright).
- `workflows/library-sync.yml`: weekly and on demand, opens a PR when the library changed. It never merges
  or deploys.

They live here instead of `.github/workflows/` because the token that created the repo had no `workflow`
scope, and GitHub refuses workflow files pushed without it. To enable them:

```sh
gh auth refresh -h github.com -s workflow
mkdir -p .github && git mv ci/workflows .github/workflows
git commit -m "ci: enable GitHub Actions" && git push
```

For the sync PRs, also turn on Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests".
