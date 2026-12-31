# HTA Migration Notes (Jekyll -> Astro)

## What was migrated

- Site metadata (`src/config.yaml`) uses `https://heartlandta.org` and serves paths from the domain root.
- Global navigation and footer were rewritten for HTA pages and initiatives (`src/navigation.ts`).
- Homepage redesigned for a modern nonprofit/corporate feel (`src/pages/index.astro`).
- Existing program content was repurposed into:
  - `src/pages/initiatives.astro`
  - `src/pages/board.astro`
  - `src/pages/board-app.astro`
  - `src/pages/about.astro`
  - `src/pages/contact.astro`
- News routing switched from `/blog` to `/news`.
- The former board announcement is unpublished in Astro. See the cutover runbook for the corresponding legacy removal.
- Existing HTA images were copied into:
  - `src/assets/images/hta/` (for Astro components)
  - `public/images/hta/` (for Markdown post images)

## Content collection note

The post loader now points to `src/data/post/hta` in `src/content/config.ts`.
This avoids pulling AstroWind sample posts into HTA news.

## Next migration steps

- Add new HTA posts to `src/data/post/hta/`.

## Offline preview build

- Run `npm run build:offline` to generate `dist-offline/`.
- Open `dist-offline/index.html` directly from disk for file-based preview.

## GitHub Pages deploy

- Workflow file: `.github/workflows/actions.yaml`
- Trigger: push to `main`
- Deploy actions: `actions/upload-pages-artifact`, `actions/deploy-pages` (after the Website gate)
- Production target is `https://heartlandta.org/`.

See the [Website CI and cutover runbook](docs/ci.md) for the release gate and rollback procedure.
