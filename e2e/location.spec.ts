import { expect, test, type Page } from '@playwright/test';

// Location picker, address book and not-serviceable page (KAN-266) on the production build with
// AUTH_MODE=mock (src/lib/location/delivery/mock.ts, src/lib/places/areas.ts) and the test map.
// The mock keeps state for the whole server: tests that change addresses use a new customer.

const INDIRANAGAR = { latitude: 12.9725, longitude: 77.6405 };
const randomMobile = () => `7${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;

const header = (page: Page) => page.getByRole('button', { name: /^Change delivery location/ });
const search = (page: Page) => page.getByLabel('Search area, street or building');

async function post(page: Page, path: string, data: object) {
  const res = await page.request.post(path, {
    data,
    headers: { Origin: new URL(test.info().project.use.baseURL!).origin }
  });
  expect(res.ok(), `${path} answered ${res.status()}`).toBe(true);
}

const loginAsNeha = (page: Page) =>
  post(page, '/api/auth/login', { email: 'neha@example.com', password: 'Password1' });

async function loginAsNewCustomer(page: Page) {
  const phone = `+91${randomMobile()}`;
  await post(page, '/api/auth/otp/request', { phone });
  await post(page, '/api/auth/otp/verify', { phone, code: '123456' });
}

async function choosePlace(page: Page, text: string, place: RegExp) {
  await search(page).fill(text);
  await page.getByRole('list', { name: 'Places' }).getByRole('button', { name: place }).click();
}

test.describe('first visit', () => {
  test.use({
    storageState: { cookies: [], origins: [] },
    geolocation: INDIRANAGAR,
    permissions: ['geolocation']
  });

  test('picker opens once, detects, and the location is kept', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Where should we deliver?' })).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await page.reload();
    await expect(header(page)).toContainText('Set your location');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await header(page).click();
    await page.getByRole('button', { name: /Use my current location/ }).click();
    await expect(page.getByText('We deliver here in 15 minutes.')).toBeVisible();
    await page.getByRole('button', { name: 'Confirm location' }).click();
    await expect(header(page)).toContainText('Delivery in 15 minutes');
    await expect(header(page)).toContainText('Indiranagar, Bengaluru');

    await page.reload();
    await expect(header(page)).toContainText('Indiranagar, Bengaluru');
    await page.goto('/login');
    await page.goto('/');
    await expect(header(page)).toContainText('Indiranagar, Bengaluru');

    const cookie = (await page.context().cookies()).find((c) => c.name === 'qc_cust_loc');
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax' });
  });
});

test('location blocked: search still works, and a closed store says when it opens', async ({
  page
}) => {
  await page.goto('/');
  await header(page).click();
  // No permission was given to this browser, so it answers "denied".
  await page.getByRole('button', { name: /Use my current location/ }).click();
  await expect(page.getByText('Location is blocked for this site.')).toBeVisible();

  await search(page).fill('indrangr');
  await expect(page.getByText('No places found')).toBeVisible();
  await choosePlace(page, 'koramangala', /^Koramangala/);
  await expect(page.getByText('We deliver here.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Confirm location' }).click();
  await expect(header(page)).toContainText(/Opens .*at 06:00/);
  await expect(page.getByText(/You can fill your cart now and order then/)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test('not serviceable: notify me, look around, then a place we serve', async ({ page }) => {
  await page.goto('/');
  await header(page).click();
  await choosePlace(page, 'devanahalli', /^Devanahalli/);
  await expect(page.getByText("We don't deliver here yet.")).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page).toHaveURL(/\/not-serviceable$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("We don't deliver here yet");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

  await page.getByRole('button', { name: 'Notify me' }).click();
  await expect(page.getByText('Enter a 10-digit mobile number')).toBeVisible();
  await page.getByLabel('Get a message when we start').fill(randomMobile());
  await page.getByRole('button', { name: 'Notify me' }).click();
  await expect(page.getByText('Thanks, you are on the list.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Thanks, you are on the list.')).toBeVisible();

  // The shop stays closed to an unserved place until the person asks to look around.
  await page.goto('/');
  await expect(page).toHaveURL(/\/not-serviceable$/);
  await page.getByRole('button', { name: 'Look around the shop anyway' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(/We don't deliver to Devanahalli yet/)).toBeVisible();

  await page.getByRole('button', { name: 'Change', exact: true }).click();
  await choosePlace(page, 'indira', /^Indiranagar Bengaluru/);
  await page.getByRole('button', { name: 'Confirm location' }).click();
  await expect(header(page)).toContainText('Delivery in 15 minutes');
  await page.goto('/not-serviceable');
  await expect(page).toHaveURL(/\/$/);
});

test('signed in: last address is used, another one is one tap away', async ({ page }) => {
  await loginAsNeha(page);
  await page.goto('/');
  await expect(header(page)).toContainText('Home, ');
  await header(page).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Mum's house/ })
    .click();
  await expect(page).toHaveURL(/\/not-serviceable$/);
  await expect(page.getByLabel('Get a message when we start')).toHaveValue('98765 43210');
  await page.getByRole('button', { name: 'Change location' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Home/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(header(page)).toContainText('Home, ');
});

test('address book: add, edit, default and delete', async ({ page }) => {
  await page.goto('/account/addresses');
  await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Faddresses$/);
  await loginAsNewCustomer(page);
  await page.goto('/account/addresses');
  await expect(page.getByRole('heading', { name: 'No saved addresses yet' })).toBeVisible();

  // First address: the pin first, then the details; it becomes the default.
  await page.getByRole('button', { name: 'Add new address' }).click();
  await choosePlace(page, 'indira', /^Indiranagar Bengaluru/);
  await page.getByRole('button', { name: 'Use this place' }).click();
  await page.getByRole('button', { name: 'Save address' }).click();
  await expect(page.getByText('Enter your flat, house or floor')).toBeVisible();
  await page.getByLabel('Flat, house or floor').fill('12, 2nd floor');
  await page.getByLabel('Building or street').fill('Lakeview Apartments');
  await page.getByLabel('Who receives the order?').fill('Asha Verma');
  await page.getByRole('button', { name: 'Save address' }).click();
  const home = page.getByRole('article', { name: 'Home' });
  await expect(home).toContainText('12, 2nd floor, Lakeview Apartments, Indiranagar, Bengaluru');
  await expect(home).toContainText('Default');

  // Second one, outside the delivery area: it can be saved.
  await page.getByRole('button', { name: 'Add new address' }).click();
  await choosePlace(page, 'devanahalli', /^Devanahalli/);
  await page.getByRole('button', { name: 'Use this place' }).click();
  await page.getByRole('radio', { name: 'Work' }).click();
  await page.getByLabel('Flat, house or floor').fill('5');
  await page.getByLabel('Building or street').fill('Tech Park');
  await page.getByLabel('Who receives the order?').fill('Asha Verma');
  await page.getByRole('button', { name: 'Save address' }).click();
  const work = page.getByRole('article', { name: 'Work' });
  await expect(work).toBeVisible();

  await page.getByRole('button', { name: 'Edit: Work' }).click();
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  await page.getByLabel('Landmark (optional)').fill('Gate 2');
  await page.getByLabel('Flat, house or floor').fill('7');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(work).toContainText('7, Tech Park');

  await page.getByRole('button', { name: 'Make default: Work' }).click();
  await expect(work).toContainText('Default');
  await page.getByRole('button', { name: 'Delete: Work' }).click();
  await expect(page.getByRole('dialog')).toContainText('Home becomes your default address.');
  await page.getByRole('button', { name: 'Delete address' }).click();
  await expect(work).toHaveCount(0);
  await expect(home).toContainText('Default');
});

test('on a phone: the pin moves by keyboard, Escape closes, nothing scrolls sideways', async ({
  page
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await header(page).click();
  await choosePlace(page, 'indira', /^Indiranagar Bengaluru/);
  // The pin moves with the keyboard, and the address is asked again.
  const map = page.getByRole('button', { name: /^Map\./ });
  await map.focus();
  await map.press('ArrowUp');
  await expect(page.getByRole('button', { name: 'Confirm location' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Confirm location' })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(header(page)).toBeFocused();
});
