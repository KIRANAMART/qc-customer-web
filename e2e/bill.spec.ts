import { expect, test, type Page } from '@playwright/test';

// Prices, bill and changed prices (KAN-448) on the production build with AUTH_MODE=mock. The carts are
// in src/lib/cart/adapters/mock-carts.ts, the bill in src/lib/bill/adapters/mock.ts.
const PHONE = { width: 360, height: 740 };

const cookie = (page: Page, name: string, value: string) =>
  page.context().addCookies([{ name, value, domain: '127.0.0.1', path: '/' }]);

/** A visitor with a place, and one of the mock carts. */
async function openCart(page: Page, cart: string) {
  const res = await page.request.post('/api/location', {
    data: {
      point: { latitude: 12.9725, longitude: 77.6405 },
      place: { area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' }
    },
    headers: { Origin: new URL(test.info().project.use.baseURL!).origin }
  });
  expect(res.ok()).toBe(true);
  await cookie(page, 'qc_mock_cart', cart);
  await page.goto('/cart');
}

const billOf = (page: Page) => page.getByRole('region', { name: 'Bill' });
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const width = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test('the bill of a small cart, its fees explained, and a coupon in it', async ({ page }) => {
  await openCart(page, 'tiny');
  const bill = billOf(page);
  await expect(bill).toContainText('Delivery fee₹25.00');
  await expect(bill).toContainText('Small cart feeFor orders below ₹99₹20.00');
  await expect(bill).toContainText('Handling fee₹5.00');
  await expect(bill).toContainText('To payAll taxes included₹130.00');
  await expect(page.getByRole('region', { name: 'Free delivery' })).toContainText(
    'Add ₹119 more for free delivery'
  );
  await button(page, 'About the fees').click();
  const sheet = page.getByRole('dialog', { name: 'About the fees' });
  await expect(sheet).toContainText('₹99 to ₹198.99₹15.00');
  await sheet.getByRole('button', { name: 'Close' }).last().click();
  await expect(sheet).toBeHidden();

  await openCart(page, 'usual');
  await expect(button(page, 'Continue, ₹332')).toBeVisible();
  await button(page, /^Use a coupon/).click();
  await button(page, 'Use FRESH20').click();
  await expect(bill).toContainText('Coupon FRESH20- ₹65.00');
  await expect(bill).toContainText('You save ₹94.00₹29.00 off MRP and ₹65.00 with FRESH20');
  await expect(button(page, 'Continue, ₹267')).toBeVisible();

  // The bill is kept for the checkout, which gets its id.
  const kept = page.waitForResponse((res) => res.url().endsWith('/api/cart/checkout'));
  await button(page, 'Continue, ₹267').click();
  expect(await (await kept).json()).toMatchObject({ quoteId: 'mock-quote' });
  await expect(page.getByText('The checkout is not open yet.')).toBeVisible();
});

test('a price that went up while the cart was open stops "Continue"', async ({ page }) => {
  await openCart(page, 'usual');
  await cookie(page, 'qc_mock_cart', 'up');
  await button(page, 'Continue, ₹332').click();
  await expect(page.getByText(/^Your cart just changed/)).toBeVisible();
  await expect(page.getByRole('alert', { name: 'Changed prices' })).toContainText(
    '1 price went up'
  );
  await button(page, 'Accept and continue, ₹342').click();
  await expect(page.getByText('The checkout is not open yet.')).toBeVisible();
});

test('a higher price needs a yes, and is not asked again', async ({ page }) => {
  await openCart(page, 'up');
  const notice = page.getByRole('alert', { name: 'Changed prices' });
  await expect(notice).toContainText('1 price went up');
  await expect(button(page, 'Accept and continue, ₹342')).toBeVisible();

  // It changes once more while the customer reads.
  await cookie(page, 'qc_mock_cart', 'up-more');
  await button(page, 'OK, use the new price').click();
  await expect(notice).toContainText('The price changed again');
  await expect(notice).toContainText('₹13 more');
  await button(page, 'OK, use the new price').click();
  await expect(page.getByText('The new price is used.')).toBeVisible();
  await expect(notice).toBeHidden();
  await expect(button(page, 'Continue, ₹345')).toBeVisible();
  await page.reload();
  await expect(billOf(page)).toContainText('₹345.00');
  await expect(notice).toBeHidden();
});

test('an item that got more expensive is taken out and comes back', async ({ page }) => {
  await openCart(page, 'up');
  await button(page, 'Remove Sunrise Chakki Atta, 5 kg').click();
  await expect(billOf(page)).toContainText('Delivery fee₹15.00');
  await expect(page.getByRole('list', { name: 'Items' }).getByRole('listitem')).toHaveCount(2);
  await button(page, 'Undo').click();
  await expect(page.getByRole('list', { name: 'Items' }).getByRole('listitem')).toHaveCount(3);
});

test('a lower price is good news, once', async ({ page }) => {
  const saved = page.waitForResponse((res) => res.url().endsWith('/api/cart/prices'));
  await openCart(page, 'down');
  const notice = page.getByRole('status', { name: 'Changed prices' });
  await expect(notice).toContainText('You pay less now.');
  expect((await saved).status()).toBe(204);
  await page.reload();
  await expect(button(page, 'Continue, ₹328')).toBeVisible();
  await expect(notice).toBeHidden();
});

test('without a bill nobody goes on, and the items stay', async ({ page }) => {
  await openCart(page, 'bill-fails');
  await expect(billOf(page).getByRole('alert')).toContainText('We could not work out the bill.');
  await expect(button(page, 'Continue')).toBeDisabled();
  await cookie(page, 'qc_mock_cart', 'usual');
  await billOf(page).getByRole('button', { name: 'Try again' }).click();
  await expect(button(page, 'Continue, ₹332')).toBeEnabled();
});

test('a price is explained on the product page, and missing when it failed', async ({ page }) => {
  await page.goto('/product/sunrise-chakki-atta-PR-000001?size=5-kg');
  const price = page.getByRole('region', { name: 'Price' });
  await expect(price).toContainText('Lowest price in the 30 days before');
  await price.getByRole('button', { name: 'About this price' }).click();
  await expect(page.getByRole('dialog', { name: 'About this price' })).toContainText(
    '₹229 lowest price'
  );
  await cookie(page, 'qc_mock_prices', 'fail');
  await page.reload();
  await expect(page.getByText("We couldn't load the price.")).toBeVisible();
  await expect(button(page, 'No price right now').first()).toBeDisabled();
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE });
  test('a long cart fits, and the way on is always in view', async ({ page }) => {
    await openCart(page, 'many');
    await expect(page.getByRole('alert', { name: 'Changed prices' })).toBeVisible();
    await expect(button(page, /^Accept and continue/)).toBeInViewport({ ratio: 1 });
    expect(await width(page)).toBeLessThanOrEqual(PHONE.width);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(button(page, /^Accept and continue/)).toBeInViewport({ ratio: 1 });
    // The end of the bill is not hidden behind it.
    await expect(billOf(page).getByText(/^You save/)).toBeInViewport({ ratio: 1 });
    await button(page, 'About the fees').click();
    expect(await width(page)).toBeLessThanOrEqual(PHONE.width);
  });
});
