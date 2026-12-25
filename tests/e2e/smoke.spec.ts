import { ANALYTICS, expect, test } from './fixtures';

test('loads from our own server, apart from our analytics', async ({ page }) => {
  const foreign: string[] = [];
  page.on('request', (r) => {
    const host = new URL(r.url()).hostname;
    if (host && host !== 'localhost' && host !== ANALYTICS) foreign.push(r.url());
  });
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
  await page.waitForLoadState('networkidle');
  expect(foreign).toEqual([]);
});

test('keeps no cookie and no browser storage', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});
