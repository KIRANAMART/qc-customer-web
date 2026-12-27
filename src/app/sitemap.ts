import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getSiteConfig } from '@/config/site';
import { getServerShop } from '@/lib/shop/adapters';
import { categoryPath, productPath } from '@/lib/shop/paths';
import { SitemapReader } from '@/lib/shop/sitemap-reader';

// One per server, so the list is read once an hour and not for every visit.
const reader = new SitemapReader(getServerShop);

// /sitemap.xml: home, categories with something to buy, products of the main store.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const { url } = getSiteConfig();
  const { categories, products } = await reader.get();
  return [
    { url: `${url}/`, changeFrequency: 'daily', priority: 1 },
    ...categories.map((slug) => ({
      url: `${url}${categoryPath(slug)}`,
      changeFrequency: 'daily' as const,
      priority: 0.8
    })),
    ...products.map((slug) => ({
      url: `${url}${productPath(slug)}`,
      changeFrequency: 'daily' as const,
      priority: 0.6
    }))
  ];
}
