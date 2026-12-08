# Website CI and production releases

## Policy

`main` accepts direct pushes. No reviewer or approval wait is required. The **Website gate** protects production release, not entry into the branch: a failing direct push remains on `main` but cannot deploy. Administrators and anyone able to change trusted workflow code can change this policy.

The `Website CI` workflow runs on every PR into `main`, every push to `main`, manual dispatch, and merge-group event. There are no workflow path filters. PRs and merge groups never deploy. Manual dispatch must target `main` and cannot bypass checks.

Jobs have stable names: **Detect changes**, **Validate website**, **Website gate**, **Deploy Pages**. The gate passes only after successful detection and either an explicitly documentation-only result with skipped validation, or successful website validation. Errors, cancellations, missing outputs, and unexpected skips block it.

Only these exact paths are non-site documentation:

- `README.md`, `LICENSE.md`, `MIGRATION_NOTES.md`
- `docs/audits/asset-audit.md`, `docs/audits/contrast-audit.md`, `docs/ci.md`

Every other path is potentially site-affecting, including `AGENTS.md`, Markdown/MDX under `src`, public assets, unknown documentation, tests, lockfiles, Nix/build configuration, and workflows. Renames are represented as deletion plus addition so neither path is missed. PR comparisons use merge-base to head; pushes use the event's before/after SHAs. Missing history triggers full validation; failed comparison/API operations block the gate.

Production additionally compares to the last actual successful Pages publishing step. A successful docs-only or superseded run does not become the deployment baseline. History inspection is bounded to 500 successful main runs; no baseline found means full validation. Legacy `Deploy GitHub Pages` runs are recognized during migration. Thus a README push with pending site changes still builds, tests, and publishes the current commit. A README-only push with no pending changes does not install dependencies, build, run browsers, or deploy.

Superseded PR validation jobs are cancelled. Production validations have distinct run groups: out-of-order change-detection completion must not let an older run cancel newer validation. Stale production runs may finish validation, but a serialized deployment job checks the current `main` SHA before publishing. Deployments share the existing `pages` concurrency group with cancellation disabled. An active release completes; only the current validated head can subsequently publish. Documentation-only runs never enter deployment concurrency.

## Local verification

Use the existing Nix shell (Node 24):

```sh
HTA_AUTO_PREVIEW=0 LAN_PREVIEW_AUTO=0 direnv exec . npm ci
HTA_AUTO_PREVIEW=0 LAN_PREVIEW_AUTO=0 direnv exec . npx playwright install chromium
HTA_AUTO_PREVIEW=0 LAN_PREVIEW_AUTO=0 direnv exec . npm run test:ci
nix shell nixpkgs#actionlint -c actionlint .github/workflows/actions.yaml
```

On Linux, install the Playwright browser OS dependencies using `npx playwright install --with-deps chromium` in a supported environment. CI uses Ubuntu. Individual commands:

- `npm run test:policy`: dependency-free Node policy/Git fixtures.
- `npm run check`: Astro/TypeScript, ESLint, and Prettier.
- `npm run build`: static production output.
- `npm run test:e2e`: test that existing output; starts Astro preview on port 4341 with no existing-server reuse.

Playwright covers generated content routes, internal links/fragments, first-party assets, primary CTAs, client navigation, menu scrolling/focus, optional application embedding, and accessibility. Chromium runs at desktop and mobile sizes, with narrow and landscape menu cases. Google Forms is intercepted with synthetic HTML; other external requests are blocked. No email is sent, application submitted, or external record created. External links are checked by destination, not remote uptime. The legacy Decap CMS shell gets a local availability/configuration check; its external identity/editor functionality is not tested.

Failures produce a local `playwright-report/` and `test-results/`, ignored by Git and lint. CI uploads them for seven days on failure. Traces contain synthetic/local page data, not production credentials. Tests have zero retries; repeatable failures are never converted into passing results through retries.

Automated axe results do not establish full accessibility conformance. Manual screen-reader, zoom, visual review, Safari/Firefox, real email delivery, and third-party form accessibility remain outside this suite. This pipeline is not a dependency-security audit or a performance budget.

## Production cutover

`HeartlandTranspersonalAlliance/hta-site` currently serves Jekyll from `master` at `/`. The verified legacy revision is `2f45e14e7ab920e6380913db4d4b45825ae67e60`. The `github-pages` environment permits `main` and `master`. The custom domain is `heartlandta.org`, with HTTPS enforced and `www.heartlandta.org` redirecting to the apex. The Astro release uses the same domain and DNS records.

Before the launch window, verify that `master` still matches the recorded revision, that `main` is allowed to deploy, and that the cutover PR has a green **Website gate**. Record the heads of both branches and the PR head. Verify that the production build serves `/`, uses production canonicals, and includes `dist/CNAME` and `dist/.nojekyll`.

1. Disable the legacy standalone workflow with `gh workflow disable 235566575 --repo HeartlandTranspersonalAlliance/hta-site`.
2. In **Settings → Pages → Build and deployment**, choose **GitHub Actions**. Confirm the custom domain and HTTPS settings after the switch. GitHub may take time to serve the new deployment.
3. Mark the cutover PR ready and merge it to `main`. Watch **Validate website**, **Website gate**, and **Deploy Pages** on the resulting `main` SHA. Use `gh workflow run actions.yaml --ref main --repo HeartlandTranspersonalAlliance/hta-site` if the launch push did not start a run. The **Publish Pages** step must succeed for the intended SHA.
4. Verify the apex, the `www` redirect, and the homepage, About, Initiatives and its legacy anchors, Board, Board Application, Volunteer Application, Contact, and News. Check CSS, images, canonicals, `/feed.xml`, `/rss.xml`, `/sitemap.xml`, and `/sitemap-index.xml`. Open both Google Forms signed out up to the first question and submit neither. Confirm that both `/news/ashley-bennett-secretary-director-of-marketing/` and `/news/board-update-ashley-bennett-elected/` return 404 and are absent from News, feeds, and sitemaps.
5. Once the Astro release is serving, fast-forward `master` to the prepared rollback commit so a future switch back to Jekyll keeps the announcement unpublished. Follow the branch verification below.

The validation job builds, tests, and uploads `dist`. The deployment job publishes that run's artifact after the gate. Only the deployment job has Pages write and OIDC permissions. A green gate by itself does not confirm publication.

## Rollback

For the first release, if the Astro deployment fails or the live checks expose a critical issue, wait for any Astro publication in progress to finish or cancel it and confirm it has stopped. Fetch `origin/master` and `origin/codex/hta-legacy-rollback` while Pages still uses GitHub Actions. If `master` already omits the announcement, use its current head. Otherwise review the diff and fast-forward `master` if the rollback branch descends from it and deletes only `_posts/2025-01-09-ashley-bennett-secretary-director-of-marketing.md`. If `master` has advanced separately, apply the one-file removal on top of its current head and verify the resulting diff before pushing.

Restore **Deploy from a branch → master → / (root)** in Pages settings. Keep `heartlandta.org` and HTTPS enabled. Use `gh api repos/HeartlandTranspersonalAlliance/hta-site/pages/builds/latest` to confirm Pages built the recorded `master` SHA. Then verify the homepage, News, the legacy board application route, and that the removed article returns 404 and is absent from `/feed.xml` and `/sitemap.xml`.

If Astro successfully published before the Jekyll rollback, relaunch with a validated site-affecting change on a new `main` SHA. The gate treats the earlier Astro SHA as already published. If Astro publication never succeeded, the current `main` workflow can retry it. For later Astro releases, revert the affected change in a new commit on `main` and verify that the Website gate publishes the revert.
