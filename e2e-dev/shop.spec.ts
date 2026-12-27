// KAN-384 (CAT-I5): home, category and product pages against the REAL dev stack: browser ->
// https://shop.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend. The store and the products are its
// own (test-store.ts, test-goods.ts). Settings and what a run leaves behind: e2e-dev/README.md.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { DEV_BASE_URL, newTestMobile } from './dev-env';
import { otpLogin } from './otp-login';
import { StaffApi } from './staff-api';
import { ATTA, putGoodsOnSale, RICE, type TestGoods } from './test-goods';
import { STORE_POINT, TestStore } from './test-store';

test.describe.configure({ mode: 'serial' });

const NO_PRICES =
  'The test store has no price or stock for Test Shop Atta: prices (KAN-83) and stock (KAN-84) are not there yet.';
/** Androth: no store and no city of ours within 50 km. */
const ELSEWHERE = { latitude: 10.8138, longitude: 73.6802 };

let staff: StaffApi;
let store: TestStore;
let goods: TestGoods;
test.beforeAll(async ({ browser }) => {
  staff = await StaffApi.signIn();
  store = await TestStore.open(staff);
  const page = await browser.newPage();
  goods = await putGoodsOnSale(staff, page);
  await page.close();
});
test.afterAll(async () => {
  await goods?.hide();
  await store?.close();
  await staff?.dispose();
});

const productUrl = ({ number, name }: { number: string; name: string }) =>
  `/product/${name.toLowerCase().replaceAll(' ', '-')}-${number.toLowerCase()}`;
const card = (page: Page, name: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });

/** Chooses a place without the picker, which location.spec.ts tests. */
async function deliverTo(page: Page, point: typeof STORE_POINT, area: string) {
  const res = await page.request.post('/api/location', {
    data: { point, place: { area, city: 'Lakshadweep', pincode: '682559' } },
    headers: { Origin: new URL(DEV_BASE_URL).origin }
  });
  expect(res.ok(), await res.text()).toBe(true);
}

/** Chooses the place with the picker, as a customer does. */
async function detectPlace(page: Page) {
  await page.getByRole('button', { name: /^Change delivery location/ }).click();
  await page.getByRole('button', { name: /Use my current location/ }).click();
  await page.getByRole('button', { name: 'Confirm location' }).click();
  await expect(page.getByRole('button', { name: /^Change delivery location/ })).toContainText(
    'Delivery in 15 minutes'
  );
}

async function skipWithoutPrices(page: Page) {
  await page.goto(productUrl(goods.atta));
  await expect(page.getByRole('heading', { level: 1 })).toContainText(ATTA.name);
  test.skip((await page.getByText('Not sold at your address.').count()) > 0, NO_PRICES);
}

/** The picture is there and has the size it should have, not the grey tile of a missing one. */
const loaded = (picture: Locator) =>
  expect
    .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth), { timeout: 20_000 })
    .toBeGreaterThanOrEqual(160);

test('a product page shows the real product, also where nobody sells it', async ({ page }) => {
  await deliverTo(page, STORE_POINT, 'Minicoy');
  const answer = await page.goto(productUrl(goods.rice));
  expect(answer?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(RICE.name);
  await expect(page.getByText('Not sold at your address.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to cart' })).toHaveCount(0);
  await loaded(page.getByRole('img', { name: `${RICE.name}, front of the pack` }).first());
  await expect(page.getByText('Test Mill, 1 Test Road, Bengaluru 560001')).toBeVisible();

  const status = async (path: string) => {
    const res = await page.request.get(path, { maxRedirects: 0 });
    return [res.status(), res.headers().location];
  };
  const number = goods.rice.number.toLowerCase();
  expect(await status(`/product/old-name-${number}`)).toEqual([308, productUrl(goods.rice)]);
  expect((await status('/product/nothing-pr-999999999'))[0]).toBe(404);
  expect((await status('/category/no-such-category'))[0]).toBe(404);
});

test.describe('at the test store', () => {
  test.use({ geolocation: STORE_POINT, permissions: ['geolocation'] });

  test('pick the location, open the category, open the product', async ({ page }) => {
    await page.goto('/');
    await detectPlace(page);
    await skipWithoutPrices(page);

    const [main, second, third] = goods.path.map(({ name }) => name) as [string, string, string];
    // The backend keeps the list of what a store sells for a minute, so new goods can take that long.
    await expect(async () => {
      await page.goto(`/category/${goods.path[0]!.slug}`);
      await expect(card(page, ATTA.name)).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 75_000, intervals: [5_000] });

    await page.goto('/');
    await page
      .getByRole('region', { name: 'Shop by category' })
      .getByRole('link', { name: main })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(main);
    await expect(card(page, ATTA.name)).toBeVisible();
    // On sale, in the same main category, but not in this store.
    await expect(card(page, RICE.name)).toHaveCount(0);

    await page
      .getByRole('navigation', { name: `Parts of ${main}` })
      .getByRole('link', { name: second })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(second);
    await page.getByRole('link', { name: third, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(third);
    await loaded(card(page, ATTA.name).locator('img'));

    await card(page, ATTA.name).getByRole('link', { name: ATTA.name }).click();
    await expect(page).toHaveURL(productUrl(goods.atta));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${ATTA.name}, 1 kg`);
    await expect(page.getByText('Delivery in 15 minutes').last()).toBeVisible();
    await page.getByText('5 kg', { exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${ATTA.name}, 5 kg`);
    await page.getByRole('button', { name: 'Add to cart' }).first().click();
    await expect(page.getByText(/The cart is not open yet/)).toBeVisible();
  });
});

test('another place, or none, does not show the goods of the test store', async ({ page }) => {
  await page.goto('/');
  test.skip(
    (await page.getByText('Prices are for Test Shop Minicoy').count()) > 0,
    'The test store is the main store. Set STORES_MAIN_STORE of the backend to a real store.'
  );
  const [main] = goods.path;
  for (const area of ['Androth', null]) {
    await page.context().clearCookies({ name: 'qc_cust_loc' });
    if (area) await deliverTo(page, ELSEWHERE, area);
    await page.goto(productUrl(goods.atta));
    await expect(
      page.getByText(area ? 'Not sold at your address.' : 'Not sold here right now.')
    ).toBeVisible();
    await page.goto(`/category/${main!.slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(main!.name);
    await expect(card(page, ATTA.name)).toHaveCount(0);
  }
});

test('the sitemap lists what the main store sells, and every address works', async ({ page }) => {
  // A visitor without a location sees the main store, and so do search engines.
  await page.goto('/');
  const categories = await page
    .getByRole('region', { name: 'Shop by category' })
    .getByRole('link')
    .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).pathname));
  const sitemap = async () => {
    const xml = await (await page.request.get('/sitemap.xml')).text();
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url!));
  };
  expect((await sitemap())[0]?.origin, 'SITE_URL of the shop').toBe(new URL(DEV_BASE_URL).origin);
  test.skip(categories.length === 0, 'The main store sells nothing yet: no prices or stock.');

  // Read in the background after a restart, and kept for an hour.
  let listed: string[] = [];
  await expect(async () => {
    listed = (await sitemap()).map(({ pathname }) => pathname);
    expect(listed).toEqual(expect.arrayContaining(categories));
  }).toPass({ timeout: 90_000, intervals: [5_000] });
  const products = listed.filter((path) => path.startsWith('/product/'));
  expect(products.length).toBeGreaterThan(0);
  // Never the goods of another store.
  expect(listed).not.toContain(productUrl(goods.atta));
  for (const path of [...categories.slice(0, 3), ...products.slice(0, 3)]) {
    expect((await page.request.get(path, { maxRedirects: 0 })).status(), path).toBe(200);
  }
});

test('pages opened together after 15 minutes keep the customer logged in', async ({ page }) => {
  await page.goto('/login?next=/account');
  await otpLogin(page, newTestMobile());
  await expect(page.getByLabel('Full name')).toBeVisible();

  // The access token is gone after 15 minutes. Several tabs then renew the session at once.
  await page.context().clearCookies({ name: 'qc_cust_at' });
  const tabs = await Promise.all(
    ['/', '/account', `/category/${goods.path[0]!.slug}`, productUrl(goods.rice)].map(
      async (path) => {
        const tab = await page.context().newPage();
        await tab.goto(path);
        return tab;
      }
    )
  );
  for (const tab of tabs) {
    await tab.reload();
    await expect(tab.getByRole('button', { name: /^Account/ })).toBeVisible();
  }
});
