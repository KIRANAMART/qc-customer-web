// Two products of its own for the shop test (KAN-384), made through the admin API. They are made once
// and used again. Between runs they are hidden, so customers never see them.
import type { Page } from '@playwright/test';
import type { StaffApi } from './staff-api';

const PHOTO = 'test-shop-photo.png';
/** Not a real HSN code: chapter 99 has no goods. */
const TAX = { name: 'Test Shop Tax', hsn_code: '99990384', gst_rate: 5, note: null };

const PACK = { status: 'active', attributes: [] };
/** The SKUs name the products for the price (KAN-83) and stock (KAN-84) of the test store. */
export const ATTA = {
  name: 'Test Shop Atta',
  category: 'wheat-atta',
  sizes: [
    { size: 1, unit: 'kg', mrp_paise: 7000, sku: 'E2E-SHOP-ATTA-1KG', ...PACK },
    { size: 5, unit: 'kg', mrp_paise: 32000, sku: 'E2E-SHOP-ATTA-5KG', ...PACK }
  ]
};
/** On sale, but not in the test store. */
export const RICE = {
  name: 'Test Shop Rice',
  category: 'basmati-rice',
  sizes: [{ size: 1, unit: 'kg', mrp_paise: 15000, sku: 'E2E-SHOP-RICE-1KG', ...PACK }]
};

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

export interface TestGoods {
  atta: Product;
  rice: Product;
  /** From the main category down to the one of the atta. */
  path: Category[];
  hide: () => Promise<void>;
}

/** `page`: any page, it only draws the photo. */
export async function putGoodsOnSale(api: StaffApi, page: Page): Promise<TestGoods> {
  const categories = await api.call<Category[]>('GET', '/catalog/categories');
  const atta = await onSale(api, page, ATTA, categories);
  const rice = await onSale(api, page, RICE, categories);
  return {
    atta,
    rice,
    path: pathTo(categories, ATTA.category),
    async hide() {
      for (const { name } of [atta, rice]) {
        // Read again: a change by someone else may not keep it in the shop.
        const product = await find(api, name);
        if (product?.status === 'active') await turn(api, product, 'hide');
      }
    }
  };
}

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
  { name, category, sizes }: typeof ATTA,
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
    images: [{ image_id: await photo(api, page), alt_text: `${name}, front of the pack` }]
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
