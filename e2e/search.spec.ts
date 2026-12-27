import { expect, test, type Page } from '@playwright/test';

// Product search (KAN-379) on the production build with AUTH_MODE=mock
// (src/lib/search/adapters/mock.ts).

const PHONE = { width: 360, height: 740 };

const field = (page: Page) => page.getByRole('combobox', { name: 'Search products' });
const heading = (page: Page) => page.getByRole('heading', { level: 1 });

test('desktop: suggestions with the keyboard, then the results', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/api/shop/search/suggestions') asked.push(url.searchParams.get('q')!);
  });
  await page.goto('/');
  // The key works once the page's JavaScript runs.
  await expect(async () => {
    await page.keyboard.press('/');
    await expect(field(page)).toBeFocused({ timeout: 200 });
  }).toPass();
  await expect(page.getByRole('heading', { name: /^Popular/ })).toBeVisible();

  await field(page).pressSequentially('mil', { delay: 30 });
  const options = page.getByRole('listbox').getByRole('option');
  await expect(options.first()).toBeVisible();
  // One question after the pause, not one per letter.
  expect(asked).toEqual(['mil']);

  await page.keyboard.press('ArrowDown');
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await expect(field(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(options).toHaveCount(0);
  await expect(field(page)).toHaveValue('mil');

  await field(page).fill('milk');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/search?q=milk');
  await expect(heading(page)).toContainText('milk');
  // A screen reader hears the result, and the words stay in the field.
  await expect(heading(page)).toBeFocused();
  await expect(field(page)).toHaveValue('milk');

  // Found words are offered the next time.
  await page.goto('/');
  await field(page).click();
  await page
    .getByRole('region', { name: 'Recent searches' })
    .getByRole('link', { name: 'milk' })
    .click();
  await expect(page).toHaveURL('/search?q=milk');
});

test('category, filter, order and more products are in the address', async ({ page }) => {
  await page.goto('/search?q=milk');
  const chips = page.getByRole('navigation', { name: 'Category' });
  await chips.getByRole('link', { name: /^Toned milk/ }).click();
  await expect(page).toHaveURL('/search?q=milk&category=toned-milk');
  await expect(chips.getByRole('link', { name: /^Toned milk/ })).toHaveAttribute(
    'aria-current',
    'true'
  );

  await page.getByRole('button', { name: /^Sort/ }).click();
  await page.getByRole('menuitemradio', { name: 'Price: low to high' }).click();
  await expect(page).toHaveURL(/[?&]sort=price-low/);
  await expect(page).toHaveURL(/[?&]q=milk/);
  await expect(page).toHaveURL(/[?&]category=toned-milk/);

  await chips.getByRole('link', { name: 'All' }).click();
  await expect(page).not.toHaveURL(/category=/);

  await page.goto('/search?q=everything');
  const products = page.locator('main a[href^="/product/"]');
  const before = await products.count();
  await page.getByRole('link', { name: 'Show more' }).click();
  await expect.poll(() => products.count()).toBeGreaterThan(before);
});

test('phone: search is a screen of its own, Back closes it', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/category/milk');
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Search products' });
  const screen = page.getByRole('dialog', { name: 'Search' });

  await open.click();
  await expect(field(page)).toBeFocused();
  await page.goBack();
  await expect(screen).toBeHidden();
  await expect(page).toHaveURL('/');

  await open.click();
  await field(page).fill('milk');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/search?q=milk');
  await expect(screen).toBeHidden();

  // Change the words, then go back over both searches to the page where it began.
  await page.getByRole('button', { name: 'Search products, now: milk' }).click();
  await expect(field(page)).toHaveValue('milk');
  await field(page).fill('atta');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/search?q=atta');
  await page.goBack();
  await expect(page).toHaveURL('/search?q=milk');
  await expect(screen).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(screen).toBeHidden();
});

test('nothing found, other words, not sold here: always a way on', async ({ page }) => {
  await page.goto('/search?q=dragon+fruit+jam');
  await expect(heading(page)).toHaveText('No results for "dragon fruit jam"');
  await expect(page.getByText('Check the spelling.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Shop by category' })).toBeVisible();

  await page.goto('/search?q=tomoto');
  await expect(page.locator('main a[href^="/product/"]').first()).toBeVisible();
  await expect(page.locator('main')).toContainText('tomoto');

  await page.goto('/search?q=red+matta+rice');
  await expect(heading(page)).toHaveText('Red matta rice is not sold near you');

  await page.goto('/search?q=server+error');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('search pages stay out of search engines and never need JavaScript to show products', async ({
  request
}) => {
  const res = await request.get('/search?q=milk');
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).toMatch(/<meta name="robots" content="noindex/);
  expect(html).toContain('href="/product/toned-milk-pr-000015"');
  // A page after the last one leads to the first.
  const past = await request.get('/search?q=milk&page=9', { maxRedirects: 0 });
  expect(past.status()).toBe(307);
  expect(past.headers().location).toBe('/search?q=milk');
});

test('no search page is wider than a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/search', '/search?q=milk', '/search?q=dragon+fruit+jam', '/search?q=x']) {
    await page.goto(path);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(extra, path).toBe(0);
  }
});
