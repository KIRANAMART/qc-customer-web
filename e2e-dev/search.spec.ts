// KAN-385 (CAT-I6): product search with misspelled and Hindi words against the REAL dev stack: browser ->
// https://shop.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend. The store and the products are its
// own (test-store.ts, test-goods.ts). Settings and what a run leaves behind: e2e-dev/README.md.
import { expect, test, type Page } from '@playwright/test';
import { deliverTo } from './deliver-to';
import { StaffApi } from './staff-api';
import { hideGoods, productUrl, putSearchGoodsOnSale, SEARCH_GOODS } from './test-goods';
import { STORE_POINT, TestStore } from './test-store';

test.describe.configure({ mode: 'serial' });

const NO_PRICES =
  'The test store has no price or stock for the search goods: prices (KAN-83) and stock (KAN-84) are not there yet.';
const NO_WORD_LIST =
  'The Hindi word list is not loaded. Run "php artisan catalog:refresh-search" in the backend.';
const { tomato, potato, onion, milk, chocolate, atta } = SEARCH_GOODS;

let staff: StaffApi;
let store: TestStore;
let potatoUrl: string;
test.beforeAll(async ({ browser }) => {
  staff = await StaffApi.signIn();
  store = await TestStore.open(staff);
  const page = await browser.newPage();
  potatoUrl = productUrl(await putSearchGoodsOnSale(staff, page));
  await page.close();
});
test.afterAll(async () => {
  if (staff) await hideGoods(staff, Object.values(SEARCH_GOODS));
  await store?.close();
  await staff?.dispose();
});
test.beforeEach(({ page }) => deliverTo(page, STORE_POINT, 'Minicoy'));

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const field = (page: Page) => page.getByRole('combobox', { name: 'Search products' });
const names = (page: Page) => page.getByRole('article').getByRole('heading', { level: 3 });
const search = (page: Page, words: string) =>
  page.goto(`/search?${new URLSearchParams({ q: words })}`);

async function skipWithoutPrices(page: Page) {
  await page.goto(potatoUrl);
  await expect(heading(page)).toContainText(potato.name);
  test.skip((await page.getByText('Not sold at your address.').count()) > 0, NO_PRICES);
  // The backend keeps the list of what a store sells for a minute, so new goods can take that long.
  await expect(async () => {
    await search(page, potato.name);
    await expect(names(page).first()).toHaveText(potato.name, { timeout: 2_000 });
  }).toPass({ timeout: 75_000, intervals: [5_000] });
}

test('knows a Hindi word also where nobody sells the product', async ({ page }) => {
  // "Test Shop Rice" is on sale, but not in the test store.
  await search(page, 'chawal');
  await expect(heading(page), NO_WORD_LIST).toHaveText('Chawal is not sold near you');

  await search(page, 'zzqx jam');
  await expect(heading(page)).toHaveText('No results for "zzqx jam"');
  await expect(page.getByText('Check the spelling.')).toBeVisible();
  await expect(names(page)).toHaveCount(0);
});

test('Hindi words bring the right product first', async ({ page }) => {
  await skipWithoutPrices(page);
  for (const [typed, means, product] of [
    ['aloo', 'potato', potato],
    ['pyaaz', 'onion', onion],
    ['doodh', 'milk', milk]
  ] as const) {
    await search(page, typed);
    await expect(heading(page)).toHaveText(`Results for "${typed}"`);
    await expect(page.getByText(`Showing products for ${typed} and ${means}.`)).toBeVisible();
    await expect(names(page).first()).toHaveText(product.name);
  }
  // "doodh" finds the milk chocolate too, after the milk.
  await expect(names(page)).toHaveText([milk.name, chocolate.name]);
});

test('a misspelled word is corrected, and the page says so', async ({ page }) => {
  await skipWithoutPrices(page);
  await search(page, 'tomoto');
  await expect(heading(page)).toHaveText('Results for "tomato"');
  await expect(
    page.getByText('We found nothing for "tomoto", so we searched for tomato.')
  ).toBeVisible();
  await expect(names(page).first()).toHaveText(tomato.name);

  // A misspelled Hindi word.
  await search(page, 'dooodh');
  await expect(heading(page)).toHaveText('Results for "doodh"');
  await expect(names(page).first()).toHaveText(milk.name);
});

test('a size in the words is on the card, or the page says that nobody has it', async ({
  page
}) => {
  await skipWithoutPrices(page);
  const card = page.getByRole('article').filter({ hasText: atta.name });
  await search(page, 'atta 5 kg');
  await expect(card).toContainText('5 kg');
  await expect(page.getByText(/We don't have/)).toHaveCount(0);

  await search(page, 'atta 10 kg');
  await expect(page.getByText(/We don't have 10 kg near you/)).toBeVisible();
  await expect(card).toBeVisible();
});

test('suggestions while typing lead to the product', async ({ page }) => {
  await skipWithoutPrices(page);
  await page.goto('/');
  const options = page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option');
  // Typing works once the page's JavaScript runs.
  await expect(async () => {
    await field(page).fill('');
    await field(page).pressSequentially('aloo', { delay: 50 });
    await expect(options.filter({ hasText: 'potato (aloo)' })).toBeVisible({ timeout: 5_000 });
  }).toPass({ timeout: 30_000 });
  await options.filter({ hasText: potato.name }).click();
  await expect(page).toHaveURL(potatoUrl);
  await expect(heading(page)).toContainText(potato.name);

  // The old words are still in the field.
  await field(page).fill('');
  await field(page).pressSequentially('tomoto', { delay: 50 });
  await expect(page.getByRole('group', { name: 'Did you mean' })).toContainText('tomato');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/search?q=tomoto');
  await expect(names(page).first()).toHaveText(tomato.name);
});
