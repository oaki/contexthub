import { readdirSync } from 'node:fs';
import { expect, test } from './fixtures';

const posts = readdirSync('src/content/blog').map((f) => `/blog/${f.replace(/\.md$/, '')}/`);
const paths = ['/', '/blog/', '/privacy/', ...posts];

test('each page has its own title, description and canonical, and one h1', async ({ page }) => {
  const titles = new Set<string>();
  for (const path of paths) {
    await page.goto(path);
    const title = await page.title();
    titles.add(title);
    expect(title.length, `title of ${path}`).toBeLessThanOrEqual(60);
    expect((await page.locator('meta[name="description"]').getAttribute('content'))!.length, path).toBeLessThanOrEqual(185);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://contexthub.uk${path}`);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
    JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  }
  expect(titles.size).toBe(paths.length);
});

test('sitemap, robots and share image answer', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Maths and memory games for children | ContextHub');
  expect((await request.get('/og-image.png')).status()).toBe(200);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const path of [...paths, '/pinball/']) expect(sitemap).toContain(`<loc>https://contexthub.uk${path}</loc><lastmod>`);
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap: https://contexthub.uk/sitemap.xml');
  expect((await request.get('/pinball/')).status()).toBe(200);
  expect((await request.get('/nothing-here/')).status()).toBe(404);
});
