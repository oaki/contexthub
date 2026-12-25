import { test as base } from '@playwright/test';

export const ANALYTICS = 'analytics.saniolabs.com';

/** Test visits never reach the analytics server. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(`https://${ANALYTICS}/**`, (route) => route.fulfill({ body: '', contentType: 'text/javascript' }));
    await use(page);
  },
});
export { expect } from '@playwright/test';
