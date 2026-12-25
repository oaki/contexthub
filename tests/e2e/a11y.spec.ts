import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

for (const path of ['/', '/blog/', '/blog/how-we-built-saskamath/', '/privacy/']) {
  test(`no accessibility violations on ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  });
}

test('Tab goes through the page in order, always with a visible focus', async ({ page }) => {
  await page.goto('/');
  const seen: string[] = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      return { text: el.textContent!.trim().replace(/\s+/g, ' '), outline: getComputedStyle(el).outlineStyle };
    });
    expect(focused.outline, focused.text).not.toBe('none');
    seen.push(focused.text);
  }
  expect(seen.slice(0, 5)).toEqual(['Skip to the content', 'ContextHub', 'Games', 'Parents', 'Blog']);
  expect(seen.slice(5).map((t) => t.replace(/ages.*/, ''))).toEqual(['Playful Abacus', 'SaskaMath', 'Memory Puzzle', 'Orbit Pinball', 'Play Playful Abacus', 'Play SaskaMath', 'Play Memory Puzzle']);
});
