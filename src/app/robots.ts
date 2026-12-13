import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getSiteConfig } from '@/config/site';

// /robots.txt. dev and staging (SITE_INDEXING=false) block all crawlers; production allows them.
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const site = getSiteConfig();
  if (!site.indexing) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/account/', '/cart', '/checkout'] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url
  };
}
