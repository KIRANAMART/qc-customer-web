import { defineConfig, devices } from '@playwright/test';
import { returningVisitor } from './e2e/support/returning-visitor';

// Smoke tests against a production build. Run: pnpm test:e2e
const PORT = 3200;
export const E2E_SITE_URL = 'https://shop.example.test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    // The location picker opens by itself on a first visit (KAN-266); only its own test wants that.
    storageState: returningVisitor('127.0.0.1')
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // CI builds in an earlier step; locally this builds first. Bind to 127.0.0.1 (Ubuntu localhost = ::1).
    command: process.env.CI
      ? `pnpm exec next start -H 127.0.0.1 -p ${PORT}`
      : `pnpm build && pnpm exec next start -H 127.0.0.1 -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: {
      // Read at runtime by the server, so the same build works for every environment.
      SITE_URL: E2E_SITE_URL,
      SITE_INDEXING: 'false',
      APP_ENV: 'test',
      // Google sign-in on, with Google's script replaced by e2e/support/fake-google.ts (KAN-174)
      GOOGLE_CLIENT_ID: 'e2e-google-client',
      // Drawn test map for the location picker (KAN-266)
      MAP_PROVIDER: 'fake'
    }
  }
});
