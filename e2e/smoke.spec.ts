import { expect, test } from '@playwright/test';
import { E2E_SITE_URL } from '../playwright.config';

// Smoke tests on the production build (KAN-61). The server runs with SITE_URL=E2E_SITE_URL
// and SITE_INDEXING=false, like dev/staging.

test('home page renders with design system styles', async ({ page }) => {
  const res = await page.goto('/');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Groceries delivered to your door'
  );
  await expect(page.getByRole('link', { name: 'KiranaMart' })).toBeVisible();

  // Primary colour comes from @kiranamart/tokens (Teal #0F7B5F), not from local CSS.
  const add = page.getByRole('button', { name: /^Add/ }).first();
  await expect(add).toHaveCSS('border-color', 'rgb(15, 123, 95)');
  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(font).toContain('Plus Jakarta Sans');
});

test('home page has SEO metadata from runtime SITE_URL', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('KiranaMart: groceries in minutes');
  // Next writes the root URL without the trailing slash
  const home = new RegExp(`^${E2E_SITE_URL}/?$`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', home);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', home);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /delivered in minutes/
  );
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-IN');
  // dev/staging must never be indexed
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
});

test('robots.txt blocks crawlers when indexing is off', async ({ request }) => {
  const res = await request.get('/robots.txt');
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain('User-Agent: *');
  expect(body).toContain('Disallow: /');
});

test('sitemap.xml lists home, categories and products with the public URL', async ({ request }) => {
  const res = await request.get('/sitemap.xml');
  expect(res.status()).toBe(200);
  const body = await res.text();
  for (const path of ['/', '/category/milk', '/product/toned-milk-pr-000015']) {
    expect(body).toContain(`<loc>${E2E_SITE_URL}${path}</loc>`);
  }
  // Nothing to buy there.
  expect(body).not.toContain('/category/frozen-food');
});

test('health probe and security headers', async ({ request }) => {
  const res = await request.get('/api/health', { headers: { 'x-request-id': 'req_e2e_smoke_1' } });
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ status: 'ok' });
  expect(res.headers()['x-request-id']).toBe('req_e2e_smoke_1');
  expect(res.headers()['x-content-type-options']).toBe('nosniff');
  expect(res.headers()['x-frame-options']).toBe('DENY');
});

test('unknown page returns 404 with a way home', async ({ page }) => {
  const res = await page.goto('/does-not-exist');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Go to home' })).toHaveAttribute('href', '/');
});
