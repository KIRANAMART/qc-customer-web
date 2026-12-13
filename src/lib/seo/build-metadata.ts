import type { Metadata } from 'next';
import type { SiteConfig } from '@/config/site';

type PageSeo = {
  /** Page title; the layout template adds " | KiranaMart". Omit for the home page. */
  title?: string;
  description?: string;
  /** Path of the page, e.g. "/" or "/c/fruits-vegetables". Becomes the canonical URL. */
  path: string;
};

/** One place that turns page info into Next metadata: canonical URL, Open Graph, robots. */
export function buildMetadata(site: SiteConfig, page: PageSeo): Metadata {
  const url = new URL(page.path, site.url).toString();
  const description = page.description ?? site.description;
  return {
    ...(page.title ? { title: page.title } : {}),
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: site.name,
      locale: site.locale,
      url,
      title: page.title ?? site.name,
      description
    },
    robots: site.indexing ? { index: true, follow: true } : { index: false, follow: false }
  };
}
