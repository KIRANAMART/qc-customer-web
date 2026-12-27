import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSiteConfig } from '@/config/site';
import { CategoryView } from '@/features/catalog/category/category-view';
import { JsonLd } from '@/lib/seo/json-ld';
import { categoryMetadata } from '@/lib/seo/shop-metadata';
import { breadcrumbData } from '@/lib/seo/shop-data';
import { parseListQuery, withoutCategory, type SearchParams } from '@/lib/shop/list-query';
import { loadCategory } from '@/lib/shop/load';
import { isSlug } from '@/lib/shop/paths';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}

async function read({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = withoutCategory(parseListQuery(await searchParams));
  const page = isSlug(slug) ? await loadCategory(slug, query) : null;
  // ?page=99 of three pages is no page either.
  const exists = page && (query.page === 1 || query.page <= page.lastPage);
  return { query, page: exists ? page : null };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { page, query } = await read(props);
  return page ? categoryMetadata(getSiteConfig(), page, query) : { title: 'Category not found' };
}

export default async function Category(props: Props) {
  const { page, query } = await read(props);
  if (!page) notFound();
  return (
    <>
      <JsonLd data={breadcrumbData(getSiteConfig().url, page.details.category.path)} />
      <CategoryView page={page} query={query} />
    </>
  );
}
