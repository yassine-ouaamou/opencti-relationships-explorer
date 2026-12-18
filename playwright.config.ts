import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://localhost:4173/opencti-relationships-explorer/',
    // Set CHROMIUM_PATH to use a preinstalled browser instead of the one Playwright downloads.
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] } : {},
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/opencti-relationships-explorer/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
