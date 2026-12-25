import { expect, test } from './fixtures';

// A slow network: the text is on the screen before the web fonts arrive.
for (const path of ['/', '/blog/', '/blog/how-we-built-saskamath/', '/privacy/']) {
  for (const width of [412, 1350]) {
    test(`late fonts do not move ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 823 });
      await page.route('**/fonts/*.woff2', async (route) => {
        await new Promise((r) => setTimeout(r, 1500));
        await route.continue();
      });
      await page.addInitScript(() => {
        const w = window as Window & { shift?: number };
        w.shift = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as (PerformanceEntry & { value: number })[]) w.shift! += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(2500);
      // The plan sets 0.02 for the home page and an article. The long legal page only has to stay well under 0.1.
      const limit = path === '/privacy/' ? 0.05 : 0.02;
      expect(await page.evaluate(() => (window as Window & { shift?: number }).shift)).toBeLessThanOrEqual(limit);
    });
  }
}
