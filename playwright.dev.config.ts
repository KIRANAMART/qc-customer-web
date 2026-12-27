import { defineConfig, devices } from '@playwright/test';
import { DEV_BASE_URL } from './e2e-dev/dev-env';
import { returningVisitor } from './e2e/support/returning-visitor';

// KAN-174, KAN-270, KAN-384, KAN-385: end-to-end customer login, delivery location, addresses, shop pages and search against the REAL dev stack
// (customer web AUTH_MODE=laravel -> Kong -> qc-backend). Not part of CI: it reads OTP codes and
// email links from the backend logs with kubectl. Run: pnpm test:e2e:dev   Settings: e2e-dev/README.md
export default defineConfig({
  testDir: './e2e-dev',
  testMatch: '**/*.spec.ts', // *.test.ts there are Vitest unit tests of the helpers
  // One flow after another: they share one test customer and the backend's OTP limits.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-dev' }]],
  use: {
    baseURL: DEV_BASE_URL,
    storageState: returningVisitor(new URL(DEV_BASE_URL).hostname),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
