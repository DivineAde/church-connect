import { defineConfig } from '@playwright/test';

// Runs against the built apps. The database must be migrated and seeded first, and
// E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD must name the seeded administrator.
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: [
    {
      command: 'node dist/main.js',
      cwd: '../api',
      // "test" turns off rate limiting, which a fast test run would otherwise hit.
      env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
      url: 'http://localhost:4000/api/v1/health/live',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'pnpm start -p 3000',
      url: 'http://localhost:3000',
      reuseExistingServer: !process.env.CI,
    },
  ],
});
