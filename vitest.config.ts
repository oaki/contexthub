import { defineConfig } from 'vitest/config';

// tests/unit/*.mjs run with node --test, tests/e2e with Playwright.
export default defineConfig({ test: { include: ['tests/unit/**/*.test.ts'] } });
