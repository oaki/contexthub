import { expect, test } from './fixtures';

test('lists both kinds of articles', async ({ page }) => {
  await page.goto('/blog/');
  await expect(page.locator('.group')).toHaveCount(2);
  await expect(page.locator('.posts li')).toHaveCount(7);
});

test('an article has a date, its game and no 3D', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (r) => { if (r.url().includes('scene')) scripts.push(r.url()); });
  await page.goto('/blog/how-we-built-orbit-pinball/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('.byline time[datetime]').first()).toBeVisible();
  await expect(page.locator('.play a')).toHaveAttribute('href', 'https://contexthub.uk/pinball/');
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  const post = ld['@graph'].find((n: { '@type': string }) => n['@type'] === 'BlogPosting');
  for (const key of ['headline', 'datePublished', 'dateModified', 'author', 'mainEntityOfPage']) expect(post[key]).toBeTruthy();
  await page.waitForLoadState('networkidle');
  expect(scripts).toEqual([]);
});

test('every internal link of an article leads to a page', async ({ page, request }) => {
  await page.goto('/blog/');
  const posts = await page.locator('.posts a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  for (const path of posts) {
    await page.goto(path);
    for (const href of await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!))) {
      expect((await request.get(href)).status(), `${path} links to ${href}`).toBe(200);
    }
  }
});

test('home shows three articles; feeds list all of them', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('#blog .posts a[href^="/blog/"]')).toHaveCount(3);
  const rss = await (await request.get('/rss.xml')).text();
  expect(rss.match(/<item>/g)).toHaveLength(7);
  const llms = await request.get('/llms.txt');
  expect(llms.headers()['content-type']).toContain('text/plain');
  const text = await llms.text();
  for (const part of ['ContextHub', 'https://abakus.contexthub.uk/', 'https://contexthub.uk/pinball/', 'ages 4 to 8', 'https://contexthub.uk/blog/']) expect(text).toContain(part);
});
