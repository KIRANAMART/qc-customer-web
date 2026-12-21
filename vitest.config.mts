import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Unit and component tests. Playwright smoke tests live in e2e/ and run separately.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    // e2e-dev/*.test.ts: helpers of the dev end-to-end test (KAN-174); its *.spec.ts run in Playwright.
    include: ['src/**/*.test.{ts,tsx}', 'e2e-dev/**/*.test.ts']
  }
});
