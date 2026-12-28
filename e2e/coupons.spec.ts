import { expect, test, type Page } from '@playwright/test';

// Coupons in the cart (KAN-447) on the production build with AUTH_MODE=mock: src/lib/coupons/adapters/
// mock.ts and src/lib/cart/adapters/mock.ts. FRESH20 is the coupon that the smoke test of qc-admin-web
// creates (e2e/coupons.spec.ts there).
const PHONE = { width: 360, height: 740 };
const HOST = '127.0.0.1';

const sheetOf = (page: Page) => page.getByRole('dialog', { name: 'Coupons' });
const partOf = (page: Page) => page.getByRole('region', { name: 'Coupon', exact: true });

async function smallCart(page: Page, name = 'small') {
  await page.context().addCookies([{ name: 'qc_mock_cart', value: name, domain: HOST, path: '/' }]);
}

test('use FRESH20 from the list, change it, take it off and undo', async ({ page }) => {
  await page.goto('/cart');
  const row = page.getByRole('button', { name: /^Use a coupon/ });
  await expect(row).toContainText('2 coupons work for this cart');
  await row.click();
  await expect(page).toHaveURL('/cart?coupons=1');
  await sheetOf(page).getByRole('button', { name: 'Use FRESH20' }).click();
  await expect(page.getByText('FRESH20 is used. You save ₹65.')).toBeVisible();
  await expect(sheetOf(page)).toBeHidden();
  await expect(page).toHaveURL('/cart');
  const bill = page.getByRole('region', { name: 'Bill' });
  await expect(bill).toContainText('Coupon FRESH20- ₹65');

  // It stays in the cart.
  await page.reload();
  await expect(partOf(page)).toContainText('You save ₹65 with FRESH20');

  await page.getByRole('button', { name: 'Change coupon' }).click();
  await expect(sheetOf(page)).toContainText('In use, you save ₹65');
  await sheetOf(page).getByRole('button', { name: 'Use SAVE50' }).click();
  await expect(bill).toContainText('Coupon SAVE50- ₹50');

  await page.getByRole('button', { name: 'Remove SAVE50' }).click();
  await expect(bill).not.toContainText('Coupon');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(bill).toContainText('Coupon SAVE50- ₹50');
});

test('typed codes: the reason for a wrong one, small letters are fine', async ({ page }) => {
  await page.goto('/cart');
  await page.getByRole('button', { name: /^Use a coupon/ }).click();
  const sheet = sheetOf(page);
  const field = sheet.getByRole('textbox', { name: 'Coupon code' });
  for (const [code, text] of [
    ['SAVE500', "We don't know this code."],
    ['DIWALI25', /DIWALI25 ended on \d+ \w+/],
    ['NEWYEAR100', /NEWYEAR100 starts on \d+ \w+.*, 18:00\./],
    ['DELHI40', 'DELHI40 is used up. All 500 orders with it are placed.'],
    ['HSR30', "HSR30 doesn't work for this address."],
    ['RAIN20', 'RAIN20 is not available any more.'],
    ['SERVER500', "We couldn't check the code."]
  ] as const) {
    await field.fill(code);
    await field.press('Enter');
    await expect(sheet.getByRole('alert')).toContainText(text);
    await expect(field).toHaveValue(code);
  }
  await field.fill('sorry75');
  await field.press('Enter');
  await expect(partOf(page)).toContainText('You save ₹75 with SORRY75');
});

test('Back closes the sheet, and an opened link shows it', async ({ page }) => {
  await page.goto('/');
  await page.goto('/cart');
  await page.getByRole('button', { name: /^Use a coupon/ }).click();
  await expect(sheetOf(page)).toBeVisible();
  await page.goBack();
  await expect(sheetOf(page)).toBeHidden();
  await expect(page).toHaveURL('/cart');

  await page.goto('/cart?coupons=1');
  await sheetOf(page).getByRole('button', { name: 'Close' }).click();
  await expect(sheetOf(page)).toBeHidden();
  await expect(page).toHaveURL('/cart');
});

test('a coupon waits for a bigger cart and comes back by itself', async ({ page }) => {
  await page.goto('/cart');
  await page.getByRole('button', { name: /^Use a coupon/ }).click();
  await sheetOf(page).getByRole('button', { name: 'Use FRESH20' }).click();
  await expect(partOf(page)).toContainText('You save ₹65');
  await smallCart(page);
  await page.reload();
  await expect(partOf(page)).toContainText('Add ₹25 more to use FRESH20');
  await smallCart(page, '');
  await page.reload();
  await expect(partOf(page)).toContainText('You save ₹65 with FRESH20');
});

test('a coupon that ended is taken off, and that is said once', async ({ page }) => {
  await page
    .context()
    .addCookies([{ name: 'qc_cust_coupon', value: 'DIWALI25', domain: HOST, path: '/' }]);
  const forgotten = page.waitForResponse((res) => res.request().method() === 'DELETE');
  await page.goto('/cart');
  await expect(page.getByText('DIWALI25 ended.')).toBeVisible();
  expect((await forgotten).status()).toBe(204);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Use a coupon/ })).toBeVisible();
  await expect(page.getByText('DIWALI25 ended.')).toBeHidden();
});

test('an empty cart has no coupons, and search engines stay out', async ({ page }) => {
  await smallCart(page, 'empty');
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  await expect(partOf(page)).toBeHidden();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE });
  test('cart and sheet fit, and the field does not zoom', async ({ page }) => {
    await page.goto('/cart');
    await expect(page.getByRole('button', { name: /^Use a coupon/ })).toBeVisible();
    const width = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await width()).toBeLessThanOrEqual(PHONE.width);
    await page.getByRole('button', { name: /^Use a coupon/ }).click();
    const field = sheetOf(page).getByRole('textbox', { name: 'Coupon code' });
    await expect(field).toBeVisible();
    // No keyboard by itself.
    await expect(field).not.toBeFocused();
    expect(await field.evaluate((el) => getComputedStyle(el).fontSize)).toBe('16px');
    expect(await width()).toBeLessThanOrEqual(PHONE.width);
    await sheetOf(page).getByRole('button', { name: 'Use FRESH20' }).click();
    await expect(partOf(page)).toContainText('You save ₹65 with FRESH20');
    expect(await width()).toBeLessThanOrEqual(PHONE.width);
  });
});
