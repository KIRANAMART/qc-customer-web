// KAN-270 (STR-I4): delivery location and saved addresses against the REAL dev stack: browser ->
// https://shop.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend, with Google Places and Google Maps
// as soon as their keys are on dev. Settings and what a run leaves behind: e2e-dev/README.md.
import { expect, test, type Page } from '@playwright/test';
import { newTestMobile, newTestName } from './dev-env';
import { otpLogin } from './otp-login';
import { StaffApi } from './staff-api';
import { STORE_POINT, TestStore } from './test-store';

test.describe.configure({ mode: 'serial' });
test.use({
  storageState: { cookies: [], origins: [] }, // a real first visit
  geolocation: STORE_POINT,
  permissions: ['geolocation']
});

const person = { mobile: newTestMobile(), name: newTestName() };
let staff: StaffApi;
let store: TestStore;
test.beforeAll(async () => {
  staff = await StaffApi.signIn();
  store = await TestStore.open(staff);
});
test.afterAll(async () => {
  await store?.close();
  await staff?.dispose();
});

const header = (page: Page) => page.getByRole('button', { name: /^Change delivery location/ });
const places = (page: Page) => page.getByRole('list', { name: 'Places' });
const confirm = (page: Page) => page.getByRole('button', { name: 'Confirm location' });

async function detect(page: Page) {
  await page.getByRole('button', { name: /Use my current location/ }).click();
  await expect(page.getByRole('heading', { name: /^Is (the pin|this)/ })).toBeVisible();
}

/** Androth has no store and no city of ours within 50 km. */
async function searchAndroth(page: Page) {
  await page.getByLabel('Search area, street or building').fill('Androth');
  await places(page)
    .getByRole('button', { name: /^Androth/ })
    .first()
    .click();
}

async function login(page: Page, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await otpLogin(page, person.mobile);
}

test('first visit: detect inside the area shows the ETA, and the place is kept', async ({
  page
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Where should we deliver?' })).toBeVisible();
  await detect(page);
  await expect(page.getByText('We deliver here in 15 minutes.')).toBeVisible();
  await confirm(page).click();
  await expect(header(page)).toContainText('Delivery in 15 minutes');
  await expect(header(page)).toContainText('Minicoy');
  await page.reload();
  await expect(header(page)).toContainText('Delivery in 15 minutes');
  await expect(page).toHaveURL(/\/$/);
});

test('search outside every area shows the not-serviceable page', async ({ page }) => {
  await page.goto('/');
  await searchAndroth(page);
  await expect(page.getByText("We don't deliver here yet.")).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/not-serviceable$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('We are not in Androth yet');
  await page.goto('/');
  await expect(page).toHaveURL(/\/not-serviceable$/);

  // Back to a place we serve.
  await page.getByRole('button', { name: 'Change location' }).click();
  await detect(page);
  await confirm(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(header(page)).toContainText('Delivery in 15 minutes');
});

test('addresses are saved, and used at the next visit on another device', async ({
  page,
  browser
}) => {
  // The place in the header is where the address form starts.
  await page.goto('/');
  await detect(page);
  await confirm(page).click();
  await expect(header(page)).toContainText('Minicoy');

  await login(page, '/account');
  await page.getByLabel('Full name').fill(person.name);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto('/account/addresses');
  await expect(page.getByRole('heading', { name: 'No saved addresses yet' })).toBeVisible();

  await page.getByRole('button', { name: 'Add new address' }).click();
  await page.getByRole('button', { name: 'Use this place' }).click();
  await page.getByLabel('Flat, house or floor').fill('12, 2nd floor');
  await page.getByLabel('Building or street').fill('Lighthouse Road');
  await expect(page.getByLabel('Who receives the order?')).toHaveValue(person.name);
  await page.getByRole('button', { name: 'Save address' }).click();
  const home = page.getByRole('article', { name: 'Home' });
  await expect(home).toContainText('12, 2nd floor, Lighthouse Road');
  await expect(home).toContainText('Default');
  await expect(home).toContainText('Delivery in 15 minutes');

  // Outside our areas: it can be saved, and becomes the default.
  await page.getByRole('button', { name: 'Add new address' }).click();
  await searchAndroth(page);
  await page.getByRole('button', { name: 'Use this place' }).click();
  await page.getByRole('radio', { name: 'Work' }).click();
  await page.getByLabel('Flat, house or floor').fill('5');
  await page.getByLabel('Building or street').fill('Harbour Office');
  await page.getByRole('button', { name: 'Save address' }).click();
  const work = page.getByRole('article', { name: 'Work' });
  await expect(work).toContainText('Not delivering here yet');
  await page.getByRole('button', { name: 'Make default: Work' }).click();
  await expect(work).toContainText('Default');

  await page.getByRole('button', { name: 'Edit: Home' }).click();
  await page.getByLabel('Flat, house or floor').fill('14, ground floor');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(home).toContainText('14, ground floor, Lighthouse Road');

  // Choosing Home marks it as the last used one.
  await page.goto('/');
  await header(page).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Home/ }).click();
  await expect(header(page)).toContainText('Home, ');

  // Another device knows nothing until login. Then Home comes back, not the default (Work).
  const other = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const phone = await other.newPage();
  await login(phone, '/');
  await expect(phone).toHaveURL(/\/$/);
  await expect(header(phone)).toContainText('Delivery in 15 minutes');
  await expect(header(phone)).toContainText('Home, ');
  await phone.goto('/account/addresses');
  await expect(phone.getByRole('article')).toHaveCount(2);
  await phone.getByRole('button', { name: 'Delete: Work' }).click();
  await phone.getByRole('button', { name: 'Delete address' }).click();
  await expect(phone.getByRole('article')).toHaveCount(1);
  await expect(phone.getByRole('article', { name: 'Home' })).toContainText('Default');
  await other.close();
});

// Last, so that a problem with the keys does not hide the results above.
test('Google finds a street and shows the map', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search area, street or building').fill('Indiranagar Bengaluru');
  await expect(places(page)).toBeVisible();
  test.skip(
    (await page.getByText(/^Test list/).count()) > 0,
    'The Google keys are not on dev yet (qc-gitops docs/google-maps.md).'
  );
  await expect(page.getByText('Google Maps', { exact: true })).toBeVisible();
  await places(page)
    .getByRole('button', { name: /^Indiranagar/ })
    .first()
    .click();
  await expect(page.getByText(/^(Bengaluru|Bangalore) 560\d{3}$/)).toBeVisible();
  const map = page.getByRole('group', { name: /^Map\./ });
  await expect(map.locator('.gm-style')).toBeVisible();

  // The address follows the pin.
  await map.locator('.gm-style').hover();
  await page.mouse.down();
  await page.mouse.move(300, 500, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByText('Checking if we deliver here…')).toBeVisible();
  await expect(page.getByText(/ 560\d{3}$/)).toBeVisible();
});
