import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  // No retries: a flaky test must be fixed, not hidden.
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    viewport: { width: 1500, height: 900 },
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
