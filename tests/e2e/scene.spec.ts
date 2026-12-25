import type { Page } from '@playwright/test';
import { expect as base, test } from './fixtures';

// Without a graphics card (CI) the scene draws about one frame each second.
const expect = base.configure({ timeout: 30_000 });
test.describe.configure({ timeout: 240_000 });

const ready = (page: Page) => expect(page.locator('html')).toHaveClass(/has3d/);
const toStop = (page: Page, i: number) =>
  page.evaluate((i) => document.querySelectorAll('[data-stop]')[i].scrollIntoView({ block: 'center', behavior: 'instant' }), i);
const state = (page: Page) => page.evaluate(() => window.__scene!.state);

/** Clicks over a grid in the area of the object until the check passes. */
async function tapUntil(page: Page, area: { x: [number, number]; y: [number, number] }, done: () => Promise<boolean>) {
  const { width, height } = page.viewportSize()!;
  for (let y = area.y[0]; y <= area.y[1]; y += 0.04) {
    for (let x = area.x[0]; x <= area.x[1]; x += 0.05) {
      await page.mouse.click(width * x, height * y);
      if (await done()) return true;
    }
  }
  return false;
}

for (const [name, viewport, area] of [
  ['desktop', { width: 1440, height: 900 }, { x: [0.55, 0.9], y: [0.3, 0.7] }],
  ['phone', { width: 390, height: 844 }, { x: [0.2, 0.8], y: [0.12, 0.42] }],
] as const) {
  test(`3D on ${name}: beads, cards, fade, no sideways scroll`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize(viewport);
    await page.goto('/');
    await ready(page);
    await expect(page.locator('svg.poster')).toBeHidden();

    const spots = { x: [...area.x] as [number, number], y: [...area.y] as [number, number] };
    expect(await tapUntil(page, spots, async () => (await page.locator('#reads').textContent()) !== '37')).toBe(true);

    await toStop(page, 3);
    await expect.poll(async () => Math.round((await state(page)).p)).toBe(3);
    await page.waitForTimeout(1500);
    const before = (await state(page)).cards.join();
    expect(await tapUntil(page, spots, async () => (await state(page)).cards.join() !== before)).toBe(true);

    await page.locator('#parents').evaluate((el) => el.nextElementSibling!.scrollIntoView({ behavior: 'instant' }));
    await expect.poll(() => page.locator('#stage').evaluate((c) => getComputedStyle(c).opacity)).toBe('0');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('the pose follows the section after a resize', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await toStop(page, 2);
  await expect.poll(async () => Math.round((await state(page)).p)).toBe(2);
});

test('with reduced motion nothing moves by itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await ready(page);
  await toStop(page, 4);
  await page.waitForTimeout(1000);
  const clip = { x: 700, y: 100, width: 700, height: 700 };
  const first = await page.screenshot({ clip });
  await page.waitForTimeout(500);
  expect((await page.screenshot({ clip })).equals(first)).toBe(true);
});

test('a lost WebGL context brings the picture back', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page.locator('#stage').dispatchEvent('webglcontextlost');
  await expect(page.locator('html')).toHaveClass(/no3d/);
  await expect(page.locator('svg.poster')).toBeVisible();
});

test('data saving: the 3D code is not downloaded', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  const scripts: string[] = [];
  page.on('request', (r) => { if (/scene\..*\.js/.test(r.url())) scripts.push(r.url()); });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/no3d/);
  expect(scripts).toEqual([]);
});

test('no WebGL: the picture stays and the 3D code is not downloaded', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : original.call(this, type as '2d', ...(rest as []));
    } as typeof original;
  });
  const scripts: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => { if (/scene\..*\.js/.test(r.url())) scripts.push(r.url()); });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/no3d/);
  await expect(page.locator('svg.poster')).toBeVisible();
  expect(scripts).toEqual([]);
  expect(errors).toEqual([]);
});

test('with reduced motion a tap still launches the ball, and it stops again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await ready(page);
  await toStop(page, 4);
  await page.waitForTimeout(1000);
  const clip = { x: 700, y: 100, width: 700, height: 700 };
  await page.mouse.click(1030, 450);
  const early = await page.screenshot({ clip });
  await expect.poll(async () => (await page.screenshot({ clip })).equals(early), { intervals: [300] }).toBe(false);
  let last = early;
  await expect.poll(async () => {
    const now = await page.screenshot({ clip });
    const still = now.equals(last);
    last = now;
    return still;
  }, { timeout: 120_000, intervals: [2000] }).toBe(true);
});
