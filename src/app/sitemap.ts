import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getSiteConfig } from '@/config/site';

// /sitemap.xml stub. The catalog tickets add category and product URLs here
// (from the backend through @kiranamart/api-customer).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const site = getSiteConfig();
  return [{ url: `${site.url}/`, changeFrequency: 'daily', priority: 1 }];
}
