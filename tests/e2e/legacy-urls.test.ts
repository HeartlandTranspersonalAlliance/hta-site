import { test, expect } from '@playwright/test';

const prefix = (process.env.BASE_PATH || '/').replace(/\/$/, '');

test('old archive URLs take readers to news', async ({ page }) => {
  for (const archive of ['categories', 'tags']) {
    await page.goto(`${prefix}/${archive}`);
    await expect(page).toHaveURL((url) => url.pathname === `${prefix}/news`);
    await expect(page.getByRole('heading', { name: 'Updates from HTA' })).toBeVisible();
  }
});

test('old feed and sitemap names still serve XML', async ({ request }) => {
  for (const [previous, current, root] of [
    ['feed.xml', 'rss.xml', '<rss'],
    ['sitemap.xml', 'sitemap-index.xml', '<sitemapindex'],
  ]) {
    const previousResponse = await request.get(`${prefix}/${previous}`);
    const currentResponse = await request.get(`${prefix}/${current}`);
    expect(previousResponse.ok()).toBe(true);
    expect(currentResponse.ok()).toBe(true);
    const xml = await currentResponse.text();
    expect(xml).toContain(root);
    expect(await previousResponse.text()).toBe(xml);
  }
});

test('old links to initiative sections still reach their program', async ({ page }) => {
  for (const [id, name] of [
    ['the-kansas-city-psychedelic-integration-circle', 'Kansas City Psychedelic Integration Circle'],
    ['the-psychedelic-society-of-kansas-city', 'Psychedelic Society of Kansas City'],
    ['safe-journey-sanctum', 'Safe Journey Sanctum'],
  ]) {
    await page.goto(`${prefix}/initiatives#${id}`);
    await expect(page.locator(`#${id}`).getByRole('heading', { name, exact: true })).toBeInViewport();
  }
});

test('removed board announcement stays absent', async ({ request }) => {
  for (const slug of ['ashley-bennett-secretary-director-of-marketing', 'board-update-ashley-bennett-elected']) {
    const article = await request.get(`${prefix}/news/${slug}`);
    expect(article.status()).toBe(404);
  }

  for (const route of ['news', 'rss.xml', 'feed.xml', 'sitemap-0.xml']) {
    const response = await request.get(`${prefix}/${route}`);
    expect(response.ok()).toBe(true);
    expect(await response.text()).not.toMatch(/Ashley Bennett|ashley-bennett/i);
  }
});
