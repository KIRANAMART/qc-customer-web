// Products of our own for the shop test (KAN-384) and the search test (KAN-385), made through the admin API. They are made once
// and used again. Between runs they are hidden, so customers never see them. Each has a price in the test store (KAN-449).
import type { Page } from '@playwright/test';
import type { StaffApi } from './staff-api';
import type { TestStore } from './test-store';

const PHOTO = 'test-shop-photo.png';
/** The text belongs to the photo, and all our products share one. */
const PHOTO_ALT = 'Test product, front of the pack';
/** Not a real HSN code: chapter 99 has no goods. */
const TAX = { name: 'Test Shop Tax', hsn_code: '99990384', gst_rate: 5, note: null };

const PACK = { status: 'active', attributes: [] };
/** The SKUs name the products for the stock (KAN-84) of the test store. */
export const ATTA = {
  name: 'Test Shop Atta',
  category: 'wheat-atta',
  sizes: [
    { size: 1, unit: 'kg', mrp_paise: 7000, sku: 'E2E-SHOP-ATTA-1KG', ...PACK },
    { size: 5, unit: 'kg', mrp_paise: 32000, sku: 'E2E-SHOP-ATTA-5KG', ...PACK }
  ]
};
/** On sale, but without a price in the test store. */
export const RICE = {
  name: 'Test Shop Rice',
  category: 'basmati-rice',
  sizes: [{ size: 1, unit: 'kg', mrp_paise: 15000, sku: 'E2E-SHOP-RICE-1KG', ...PACK }]
};

const oneKg = (name: string, category: string, sku: string, unit: 'kg' | 'l' = 'kg') => ({
  name,
  category,
  sizes: [{ size: 1, unit, mrp_paise: 6000, sku, ...PACK }]
});
/** What the search test looks for. The chocolate has "milk" in its name, but is not milk. */
export const SEARCH_GOODS = {
  tomato: oneKg('Test Shop Tomato', 'onion-potato-and-tomato', 'E2E-SEARCH-TOMATO-1KG'),
  potato: oneKg('Test Shop Potato', 'onion-potato-and-tomato', 'E2E-SEARCH-POTATO-1KG'),
  onion: oneKg('Test Shop Onion', 'onion-potato-and-tomato', 'E2E-SEARCH-ONION-1KG'),
  milk: oneKg('Test Shop Cow Milk', 'cow-milk', 'E2E-SEARCH-MILK-1L', 'l'),
  chocolate: oneKg('Test Shop Milk Chocolate', 'chocolates-and-sweets', 'E2E-SEARCH-CHOCOLATE-1KG'),
  atta: ATTA,
  rice: RICE
};

type Goods = typeof ATTA;

interface Category {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
}
interface Product {
  id: string;
  number: string;
  name: string;
  status: 'draft' | 'active' | 'hidden';
  version: number;
}
interface StorePrice {
  store: { id: string };
  price_paise: number | null;
  version: number;
}
interface Picture {
  id: string;
  file_name: string;
  status: string;
}
interface Attribute {
  id: string;
  code: string;
  values: { id: string; code: string | null }[];
}

export const productUrl = ({ number, name }: { number: string; name: string }) =>
  `/product/${name.toLowerCase().replaceAll(' ', '-')}-${number.toLowerCase()}`;

export interface TestGoods {
  atta: Product;
  rice: Product;
  /** From the main category down to the one of the atta. */
  path: Category[];
  hide: () => Promise<void>;
}

/** `page`: any page, it only draws the photo. */
export async function putGoodsOnSale(
  api: StaffApi,
  store: TestStore,
  page: Page
): Promise<TestGoods> {
  const categories = await listCategories(api);
  const atta = await onSale(api, page, ATTA, categories);
  await setPrices(api, store, atta);
  const rice = await onSale(api, page, RICE, categories);
  return {
    atta,
    rice,
    path: pathTo(categories, ATTA.category),
    hide: () => hideGoods(api, [ATTA, RICE])
  };
}

/** For the search test; answers the potato. Take them off again with hideGoods(). */
export async function putSearchGoodsOnSale(
  api: StaffApi,
  store: TestStore,
  page: Page
): Promise<Product> {
  const categories = await listCategories(api);
  let potato: Product | undefined;
  for (const goods of Object.values(SEARCH_GOODS)) {
    const product = await onSale(api, page, goods, categories);
    if (goods !== RICE) await setPrices(api, store, product);
    if (goods === SEARCH_GOODS.potato) potato = product;
  }
  return potato!;
}

export async function hideGoods(api: StaffApi, goods: Goods[]): Promise<void> {
  for (const { name } of goods) {
    // Read again: a change by someone else may not keep it in the shop.
    const product = await find(api, name);
    if (product?.status === 'active') await turn(api, product, 'hide');
  }
}

/** Every size 5 rupees below its MRP in the test store. A price that is there already stays. */
async function setPrices(api: StaffApi, store: TestStore, { id }: Product) {
  const { pack_sizes: sizes } = await api.call<{ pack_sizes: { id: string; mrp_paise: number }[] }>(
    'GET',
    `/catalog/products/${id}`
  );
  for (const { id: size, mrp_paise: mrp } of sizes) {
    const path = `/pricing/prices/${size}`;
    const { stores } = await api.call<{ stores: StorePrice[] }>('GET', path);
    const saved = stores.find((one) => one.store.id === store.id);
    if (saved?.price_paise != null) continue;
    await api.call('PUT', path, {
      store_id: store.id,
      price_paise: mrp - 500,
      version: saved?.version ?? 0
    });
  }
}

const listCategories = (api: StaffApi) => api.call<Category[]>('GET', '/catalog/categories');

function pathTo(categories: Category[], slug: string): Category[] {
  const category = categories.find((c) => c.slug === slug);
  if (!category) throw new Error(`No category ${slug}. Run "php artisan catalog:seed-categories".`);
  const parent = categories.find((c) => c.id === category.parent_id);
  return [...(parent ? pathTo(categories, parent.slug) : []), category];
}

async function find(api: StaffApi, name: string): Promise<Product | undefined> {
  const found = await api.call<Product[]>(
    'GET',
    `/catalog/products?search=${encodeURIComponent(name)}`
  );
  return found.find((product) => product.name === name);
}

const turn = (api: StaffApi, { id, version }: Product, action: 'activate' | 'hide') =>
  api.call<Product>('POST', `/catalog/products/${id}/${action}`, { version });

async function onSale(
  api: StaffApi,
  page: Page,
  { name, category, sizes }: Goods,
  categories: Category[]
): Promise<Product> {
  const saved = await find(api, name);
  if (saved) return saved.status === 'active' ? saved : turn(api, saved, 'activate');
  return api.call<Product>('POST', '/catalog/products', {
    name,
    unbranded: true,
    category_id: pathTo(categories, category).at(-1)!.id,
    tax_class_id: await taxClass(api),
    sold_as: 'packed',
    status: 'active',
    label: {
      role: 'manufacturer',
      maker: 'Test Mill, 1 Test Road, Bengaluru 560001',
      care: 'care@example.test',
      fssai: '10012345678901',
      ingredients: 'Only for tests.'
    },
    pack_sizes: sizes,
    attributes: await answers(api),
    images: [{ image_id: await photo(api, page), alt_text: PHOTO_ALT }]
  });
}

async function taxClass(api: StaffApi): Promise<string> {
  const path = '/catalog/tax-classes';
  const [saved] = await api.call<{ id: string }[]>('GET', `${path}?search=${TAX.hsn_code}`);
  return (saved ?? (await api.call<{ id: string }>('POST', path, TAX))).id;
}

async function answers(api: StaffApi) {
  const attributes = await api.call<Attribute[]>('GET', '/catalog/attributes?per_page=100');
  const answer = (code: string, choice: string | number) => {
    const attribute = attributes.find((a) => a.code === code);
    if (!attribute) throw new Error(`No attribute ${code}`);
    const value =
      typeof choice === 'number' ? choice : attribute.values.find((v) => v.code === choice)?.id;
    return { attribute_id: attribute.id, value };
  };
  return [
    answer('food_type', 'veg'),
    answer('storage', 'room_temperature'),
    answer('shelf_life', 90),
    answer('country_of_origin', 'in')
  ];
}

async function photo(api: StaffApi, page: Page): Promise<string> {
  const saved = await savedPhoto(api);
  if (saved) return saved.id;
  const file = await draw(page);
  const upload = await api.call<{ id: string; url: string; headers: Record<string, string> }>(
    'POST',
    '/catalog/media/uploads',
    {
      file_name: PHOTO,
      content_type: 'image/png',
      size_bytes: file.length,
      used_for: 'product'
    }
  );
  const sent = await fetch(upload.url, {
    method: 'PUT',
    headers: upload.headers,
    body: new Uint8Array(file)
  });
  if (!sent.ok) throw new Error(`Photo not saved: ${sent.status}`);
  const { id } = await api.call<Picture>('POST', `/catalog/media/uploads/${upload.id}/complete`);
  for (const until = Date.now() + 60_000; Date.now() < until;) {
    if ((await savedPhoto(api))?.status === 'ready') return id;
    await page.waitForTimeout(2_000);
  }
  throw new Error('The photo has no shop sizes. Does the worker run (Horizon queue "media")?');
}

async function savedPhoto(api: StaffApi): Promise<Picture | undefined> {
  const pictures = await api.call<Picture[]>('GET', `/catalog/media?search=${PHOTO}`);
  return pictures.find((picture) => picture.file_name === PHOTO);
}

async function draw(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1200;
    const context = canvas.getContext('2d')!;
    context.fillStyle = 'white';
    context.fillRect(0, 0, 1200, 1200);
    context.fillStyle = 'peru';
    context.fillRect(300, 150, 600, 900);
    return canvas.toDataURL('image/png').split(',')[1]!;
  });
  return Buffer.from(base64, 'base64');
}
