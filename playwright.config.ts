import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: process.env.CI ? 1 : 2,
  use: {
    baseURL: 'http://localhost:4391',
    // Software WebGL, so that the 3D layer also runs on a machine without a graphics card.
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  webServer: { command: 'npm run preview', env: { ASTRO_PREVIEW_BACKGROUND: '1' }, url: 'http://localhost:4391', reuseExistingServer: false },
});
