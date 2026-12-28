import { describe, expect, it, vi } from 'vitest';
import { getSiteConfig } from '@/config/site';
import { pricedShop, shopWithoutPrices } from '@/test/priced-shop';
import { parseListQuery } from '@/lib/shop/list-query';
import { jsonLdText } from './json-ld';
import { breadcrumbData, productData } from './shop-data';
import { categoryMetadata, productMetadata } from './shop-metadata';

const site = getSiteConfig({ SITE_URL: 'https://shop.example.test', SITE_INDEXING: 'true' });

async function category(slug: string, text = '') {
  const query = parseListQuery(new URLSearchParams(text));
  return categoryMetadata(site, await pricedShop.category(slug, query, null), query);
}

describe('category metadata', () => {
  it('lists the plain page', async () => {
    expect(await category('milk')).toMatchObject({
      title: 'Milk, buy online',
      alternates: { canonical: 'https://shop.example.test/category/milk' },
      robots: { index: true, follow: true }
    });
  });

  it('page 2 stands for itself', async () => {
    expect(await category('dairy-bread-and-eggs', 'page=2')).toMatchObject({
      title: 'Dairy, bread and eggs, buy online, page 2',
      alternates: { canonical: 'https://shop.example.test/category/dairy-bread-and-eggs?page=2' },
      robots: { index: true }
    });
  });

  it('filtered, sorted and empty lists stay out of search results', async () => {
    for (const text of ['offer=1', 'sort=newest']) {
      expect(await category('milk', text)).toMatchObject({
        alternates: { canonical: 'https://shop.example.test/category/milk' },
        robots: { index: false, follow: true }
      });
    }
    expect((await category('frozen-food')).robots).toEqual({ index: false, follow: true });
  });
});

describe('product metadata', () => {
  it('has size, price and picture, and an address without choices', async () => {
    const meta = productMetadata(site, await pricedShop.product('PR-000001', null));
    expect(meta).toMatchObject({
      title: 'Sunrise Chakki Atta 1 kg, price',
      alternates: {
        canonical: 'https://shop.example.test/product/sunrise-chakki-atta-pr-000001'
      },
      openGraph: { images: [{ alt: 'Sunrise Chakki Atta, front of the pack' }] }
    });
    expect(meta.description).toContain('₹58');
  });

  it('cuts a long description at a word', async () => {
    const product = await pricedShop.product('PR-000001', null);
    const { description } = productMetadata(site, {
      ...product,
      description: 'Stone ground wheat. '.repeat(20)
    });
    expect(description!.length).toBeLessThanOrEqual(160);
    expect(description).toMatch(/\w…$|\.…$/);
  });
});

describe('structured data', () => {
  it('has one offer per size with price and stock', async () => {
    const data = productData(site.url, await pricedShop.product('PR-000001', null));
    expect(data).toMatchObject({
      '@type': 'Product',
      sku: 'PR-000001',
      brand: { name: 'Sunrise' },
      offers: [
        { price: '58.00', priceCurrency: 'INR', availability: 'https://schema.org/InStock' },
        { url: 'https://shop.example.test/product/sunrise-chakki-atta-pr-000001?size=5-kg' },
        { price: '425.00', availability: 'https://schema.org/OutOfStock' }
      ]
    });
  });

  it('names no price that could not be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const product = await shopWithoutPrices.product('PR-000001', null);
    expect(productData(site.url, product)).not.toHaveProperty('offers');
    expect(productMetadata(site, product).description).not.toContain('₹');
  });

  it('names no price where the product is not sold', async () => {
    expect(productData(site.url, await pricedShop.product('PR-000051', null))).not.toHaveProperty(
      'offers'
    );
  });

  it('starts the breadcrumb at home', () => {
    const { itemListElement } = breadcrumbData(site.url, [{ name: 'Milk', slug: 'milk' }]);
    expect(itemListElement.map(({ item }) => item)).toEqual([
      'https://shop.example.test/',
      'https://shop.example.test/category/milk'
    ]);
  });

  it('a name can not end the script tag', () => {
    const text = jsonLdText({ name: '</script><script>alert(1)</script>' });
    expect(text).not.toContain('<');
    expect(JSON.parse(text)).toEqual({ name: '</script><script>alert(1)</script>' });
  });
});
