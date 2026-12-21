import type { Page } from '@playwright/test';

// Fake Google Identity Services for the smoke tests (KAN-174, "mocked Google in CI"). The real script at
// accounts.google.com/gsi/client is swapped for this one: renderButton draws a plain "Continue with
// Google" button, and a click "picks an account" by calling back with window.fakeGoogleCredential
// (default mock-google-new). The mock auth adapter knows these tokens (src/lib/auth/adapters/mock.ts).
const FAKE_GIS = `
window.google = { accounts: { id: {
  initialize(config) { window.fakeGisConfig = config; },
  renderButton(parent) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Continue with Google';
    b.addEventListener('click', () => window.fakeGisConfig.callback({
      credential: window.fakeGoogleCredential || 'mock-google-new'
    }));
    parent.appendChild(b);
  }
} } };
`;

export async function useFakeGoogle(page: Page, credential?: string) {
  await page.route('https://accounts.google.com/gsi/client', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: FAKE_GIS })
  );
  if (credential) {
    await page.addInitScript((c) => {
      (window as unknown as { fakeGoogleCredential: string }).fakeGoogleCredential = c;
    }, credential);
  }
}
