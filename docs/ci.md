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

`HeartlandTranspersonalAlliance/hta-site` already publishes `main` to `https://heartlandta.org/` through GitHub Actions. [PR #2](https://github.com/HeartlandTranspersonalAlliance/hta-site/pull/2) published the Matrix discovery files at revision `c9b3713bf8de57c3b56d4ae917ca0b5e7f9663fb`. The cutover replaces the standalone Pages workflow with Website CI. Leave the Pages source, custom domain, HTTPS and DNS unchanged.

Before the launch window, record the last successful Pages deployment SHA and the heads of `main`, `master` and the cutover PR. Verify that the legacy fallback `master` still matches `2f45e14e7ab920e6380913db4d4b45825ae67e60` or review any changes. Confirm that `main` is allowed to deploy and the cutover PR has a green **Website gate**. Verify that the production build serves `/`, uses production canonicals and includes `dist/CNAME` and `dist/.nojekyll`.

1. Leave the standalone workflow enabled until the cutover PR removes it. After launch approval, mark the PR ready and merge it to `main`. Watch **Validate website**, **Website gate**, and **Deploy Pages** on the resulting `main` SHA. Use `gh workflow run actions.yaml --ref main --repo HeartlandTranspersonalAlliance/hta-site` if the launch push did not start a run. The **Publish Pages** step must succeed for the intended SHA.
2. Verify the apex, the `www` redirect, and the homepage, About, Initiatives and its legacy anchors, Board, Board Application, Volunteer Application, Contact, and News. Check CSS, images, canonicals, `/feed.xml`, `/rss.xml`, `/sitemap.xml`, and `/sitemap-index.xml`. Open both Google Forms signed out up to the first question and submit neither. Confirm that both `/news/ashley-bennett-secretary-director-of-marketing/` and `/news/board-update-ashley-bennett-elected/` return 404 and are absent from News, feeds, and sitemaps.
3. Check that `/.well-known/matrix/client` and `/.well-known/matrix/server` both return HTTP 200 at the apex, match the corresponding files under `public/` and permit cross-origin reads. The Pages upload includes hidden files so these paths survive packaging. CI checks every hidden output path before upload.
4. Once the new release is serving, fast-forward `master` to the prepared rollback commit so a future switch back to Jekyll keeps the announcement unpublished. Follow the branch verification below.

The validation job builds, tests, and uploads `dist`. The deployment job publishes that run's artifact after the gate. Only the deployment job has Pages write and OIDC permissions. A green gate by itself does not confirm publication.

## Rollback

If publishing fails or live checks expose a critical issue, wait for any publication in progress to finish or cancel it and confirm it has stopped. Check which SHA is serving. If the previous site is still live, keep Pages on GitHub Actions while fixing the failed release. To recover after a bad publication, use the last successful SHA to prepare a tested corrective change on `main`. Preserve the Website gate, Matrix discovery and the announcement removal.

For an emergency Jekyll rollback, fetch `origin/master` and `origin/codex/hta-legacy-rollback` while Pages still uses GitHub Actions. If `master` already omits the announcement, use its current head. Otherwise review the diff and fast-forward `master` if the rollback branch descends from it and deletes only `_posts/2025-01-09-ashley-bennett-secretary-director-of-marketing.md`. If `master` has advanced separately, apply the one-file removal on top of its current head and verify the resulting diff before pushing.

The legacy rollback branch predates Matrix discovery. Before switching the Pages source, separately review and test adding the two discovery files at the site root under `.well-known/matrix/` and including `.well-known` in Jekyll's `_config.yml`. Record the resulting `master` SHA.

Select **Deploy from a branch → master → / (root)** in Pages settings. Keep `heartlandta.org` and HTTPS enabled. Use `gh api repos/HeartlandTranspersonalAlliance/hta-site/pages/builds/latest` to confirm Pages built the recorded `master` SHA. Then verify Matrix discovery, the homepage, News, the legacy board application route, and that the removed article returns 404 and is absent from `/feed.xml` and `/sitemap.xml`.

To relaunch after a Jekyll rollback, restore **GitHub Actions** as the Pages source. If Astro successfully published before the Jekyll rollback, relaunch with a validated site-affecting change on a new `main` SHA. The gate treats the earlier Astro SHA as already published. If Astro publication never succeeded, the current `main` workflow can retry it. For later Astro releases, revert the affected change in a new commit on `main` and verify that the Website gate publishes the revert.
