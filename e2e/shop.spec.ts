import { expect, test, type Page } from '@playwright/test';
import { E2E_SITE_URL } from '../playwright.config';

// Home, category and product pages (KAN-378) on the production build with AUTH_MODE=mock
// (src/lib/shop/adapters/mock.ts).

const ATTA = '/product/sunrise-chakki-atta-pr-000001';
const PHONE = { width: 360, height: 740 };

/** A place we deliver to, kept as the picker does it. */
async function deliverToIndiranagar(page: Page) {
  const res = await page.request.post('/api/location', {
    data: {
      point: { latitude: 12.9725, longitude: 77.6405 },
      place: { area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' }
    },
    headers: { Origin: new URL(test.info().project.use.baseURL!).origin }
  });
  expect(res.ok()).toBe(true);
}

const jsonLd = async (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    ([, text]) => JSON.parse(text!) as Record<string, unknown>
  );

test('from home to a category to a product, and back', async ({ page }) => {
  await deliverToIndiranagar(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Best offers near you' })).toBeVisible();
  await page
    .getByRole('region', { name: 'Shop by category' })
    .getByRole('link', { name: 'Dairy, bread and eggs' })
    .click();
  await expect(page).toHaveURL('/category/dairy-bread-and-eggs');
  await page
    .getByRole('navigation', { name: 'Parts of Dairy, bread and eggs' })
    .getByRole('link', { name: 'Milk' })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Milk');
  await page.getByRole('link', { name: 'Organic Toned Milk' }).click();
  await expect(page).toHaveURL('/product/organic-toned-milk-pr-000018');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Organic Toned Milk, 1 l');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Milk');
});

test('search engines get full pages, real status codes and one address per page', async ({
  request
}) => {
  const read = async (path: string) => {
    const res = await request.get(path, { maxRedirects: 0 });
    return { status: res.status(), location: res.headers().location, html: await res.text() };
  };

  const category = await read('/category/milk');
  expect(category.status).toBe(200);
  expect(category.html).toContain('<title>Milk, buy online | KiranaMart</title>');
  expect(category.html).toContain(`<link rel="canonical" href="${E2E_SITE_URL}/category/milk"/>`);
  expect(category.html).toContain('href="/product/toned-milk-pr-000015"');

  const product = await read(`${ATTA}?size=5-kg`);
  expect(product.status).toBe(200);
  expect(product.html).toContain('<title>Sunrise Chakki Atta 1 kg, price | KiranaMart</title>');
  expect(product.html).toContain(`<link rel="canonical" href="${E2E_SITE_URL}${ATTA}"/>`);
  // Folded on the phone, but always in the HTML.
  expect(product.html).toContain('FSSAI licence');
  const [breadcrumb, data] = await jsonLd(product.html);
  expect(breadcrumb).toMatchObject({ '@type': 'BreadcrumbList' });
  expect(data).toMatchObject({
    '@type': 'Product',
    offers: [{ price: '58.00' }, { price: '219.00' }, { price: '425.00' }]
  });

  expect(await read('/product/old-name-pr-000001?size=5-kg')).toMatchObject({
    status: 308,
    location: `${ATTA}?size=5-kg`
  });
  for (const path of [
    '/category/nope',
    '/category/milk?page=9',
    '/product/nope',
    '/product/x-pr-999999'
  ]) {
    expect((await read(path)).status, path).toBe(404);
  }
  for (const path of ['/category/server-error', '/product/server-error-pr-999500']) {
    expect((await read(path)).status, path).toBe(500);
  }
});

test('filters, order and "Show more" work and stay in the address', async ({ page }) => {
  await deliverToIndiranagar(page);
  await page.goto('/category/dairy-bread-and-eggs');
  await expect(page.getByText('Showing 24 of 26')).toBeVisible();
  await page.getByRole('link', { name: 'Show more' }).click();
  await expect(page.getByText('Showing 26 of 26')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(26);

  // Back from a product the added ones are still there.
  await page.getByRole('link', { name: 'Desi Ghee' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Desi Ghee, 500 ml');
  await page.goBack();
  await expect(page.getByRole('article')).toHaveCount(26);

  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  await page.getByRole('checkbox', { name: /^Non-veg/ }).click();
  await page.getByRole('button', { name: 'Show 2 products' }).click();
  await expect(page).toHaveURL(/\?food=non_veg$/);
  await expect(page.getByRole('article')).toHaveCount(2);

  await page.getByRole('button', { name: 'Sort: Recommended' }).click();
  await page.getByRole('menuitemradio', { name: 'Price: low to high' }).click();
  await expect(page).toHaveURL(/\?food=non_veg&sort=price-low$/);
  await expect(page.getByRole('article').first()).toContainText('White Eggs');

  await page.getByRole('link', { name: 'Remove filter Non-veg' }).click();
  await expect(page).toHaveURL(/eggs\?sort=price-low$/);
  await page.goto('/category/eggs?food=veg');
  await page.getByRole('link', { name: 'Clear all filters' }).click();
  await expect(page).toHaveURL('/category/eggs');
  await expect(page.getByRole('article')).toHaveCount(2);
});

test('size and seller of a product are kept in the address', async ({ page }) => {
  await deliverToIndiranagar(page);
  await page.goto(ATTA);
  await page.getByText('5 kg', { exact: true }).click();
  await expect(page).toHaveURL(/\?size=5-kg$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sunrise Chakki Atta, 5 kg');

  await page.getByRole('button', { name: /^2 more sellers from/ }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: 'About Sharma Stores' }).click();
  await expect(sheet.getByText('Sharma Stores (example business)')).toBeVisible();
  await sheet.getByRole('button', { name: 'Back' }).click();
  await sheet.getByRole('button', { name: 'Choose Sharma Stores' }).click();
  await expect(page.getByText('Delivery in 45 minutes')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Delivery in 45 minutes')).toBeVisible();
  await expect(page.getByRole('radio', { name: /^5 kg/ })).toBeChecked();

  await page.getByRole('button', { name: /^Open picture 1 of 2/ }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { name: /^2 of 2: .*back of the pack/ })).toBeVisible();
});

test('Add asks for the location first; prices follow it', async ({ page }) => {
  await page.goto('/category/milk');
  await expect(page.getByText('Prices are for Indiranagar, Bengaluru.')).toBeVisible();
  await page.getByRole('button', { name: 'Add Organic Toned Milk, 1 l' }).click();
  await expect(page.getByRole('heading', { name: 'Where should we deliver?' })).toBeVisible();
  await page.getByLabel('Search area, street or building').fill('indira');
  await page
    .getByRole('list', { name: 'Places' })
    .getByRole('button', { name: /^Indiranagar Bengaluru/ })
    .click();
  await page.getByRole('button', { name: 'Confirm location' }).click();
  await expect(page.getByText('Prices are for Indiranagar, Bengaluru.')).toHaveCount(0);
  await expect(page).toHaveURL('/category/milk');
  await page.getByRole('button', { name: 'Add Organic Toned Milk, 1 l' }).click();
  await expect(page.getByText(/The cart is not open yet/)).toBeVisible();
});

test.describe('phone', () => {
  test.use({ viewport: PHONE });

  test('own top bar, categories on the left, buy button in reach', async ({ page }) => {
    await deliverToIndiranagar(page);
    await page.goto('/category/milk');
    await expect(page.getByRole('link', { name: 'KiranaMart' })).toBeHidden();
    await expect(page.getByRole('button', { name: /^Change delivery location/ })).toHaveCount(1);
    await page.getByRole('button', { name: /^Sort/ }).click();
    await page.getByRole('radio', { name: 'Biggest discount' }).click();
    await expect(page).toHaveURL(/\?sort=discount$/);

    await page.getByRole('link', { name: 'Organic Toned Milk' }).click();
    const buy = page.getByRole('button', { name: 'Add to cart' });
    await expect(buy).toBeInViewport();
    await expect(page.getByText('FSSAI licence')).toBeHidden();
    await page.getByRole('button', { name: 'Ingredients, maker and more' }).click();
    await expect(page.getByText('FSSAI licence')).toBeVisible();
    await page.getByRole('link', { name: 'Back' }).click();
    await expect(page).toHaveURL(/\/category\/milk\?sort=discount$/);
  });

  test('no page is wider than the screen', async ({ page }) => {
    for (const path of ['/', '/category/dairy-bread-and-eggs', ATTA, '/product/x-pr-999999']) {
      await page.goto(path);
      const wider = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(wider, path).toBe(0);
    }
  });
});
