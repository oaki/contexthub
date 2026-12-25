import { faq } from '../../src/data/faq';
import { expect, test } from './fixtures';

test.use({ javaScriptEnabled: false });

test('is complete without JavaScript', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Maths and memory games for children');
  for (const url of ['https://abakus.contexthub.uk/', 'https://math.contexthub.uk/', 'https://memory-puzzle-game3.contexthub.uk/', 'https://contexthub.uk/pinball/']) {
    await expect(page.locator(`a[href="${url}"]`).first()).toBeVisible();
  }
  for (const { a } of faq) await expect(page.getByText(a, { exact: true })).toHaveCount(1);
  await expect(page.locator('.ages tbody tr')).toHaveCount(4);
  await expect(page.locator('svg.poster')).toBeVisible();
  await expect(page.getByText('Tap a bead')).toBeHidden();
  await expect(page.getByText('Try it here').first()).toBeHidden();
});

test('states the facts in the text', async ({ page }) => {
  await page.goto('/');
  const text = await page.locator('body').innerText();
  for (const phrase of [/free/i, /No account/, /no adverts/]) expect(text).toMatch(phrase);
  const rows = await page.locator('.ages tbody tr').allInnerTexts();
  for (const [name, age, practises] of [['Playful Abacus', '4 to 8', 'soroban'], ['SaskaMath', '4 to 8', 'sums'], ['Memory Puzzle', '4 to 8', 'matching'], ['Orbit Pinball', '10 and up', 'aim']]) {
    expect(rows.find((r) => r.includes(name))).toMatch(new RegExp(`${age}[\\s\\S]*${practises}`));
  }
});
