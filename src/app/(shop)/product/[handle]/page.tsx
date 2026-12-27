import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getSiteConfig } from '@/config/site';
import { ProductView } from '@/features/catalog/product/product-view';
import { JsonLd } from '@/lib/seo/json-ld';
import { breadcrumbData, productData } from '@/lib/seo/shop-data';
import { productMetadata } from '@/lib/seo/shop-metadata';
import type { SearchParams } from '@/lib/shop/list-query';
import { loadProduct } from '@/lib/shop/load';
import { productNumberFrom, productPath } from '@/lib/shop/paths';

interface Props {
  params: Promise<{ handle: string }>;
  searchParams: Promise<SearchParams>;
}

async function read({ params }: Props) {
  const { handle } = await params;
  const number = productNumberFrom(handle);
  return { handle, product: number ? await loadProduct(number) : null };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { product } = await read(props);
  return product ? productMetadata(getSiteConfig(), product) : { title: 'Product not found' };
}

export default async function Product(props: Props) {
  const { handle, product } = await read(props);
  if (!product) notFound();
  if (handle !== product.slug) {
    // Old or mistyped name: lead on to the right address and keep the chosen size and seller.
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(await props.searchParams)) {
      for (const one of [value ?? []].flat()) query.append(name, one);
    }
    permanentRedirect(`${productPath(product.slug)}${query.size > 0 ? `?${query}` : ''}`);
  }
  const { url } = getSiteConfig();
  return (
    <>
      <JsonLd data={breadcrumbData(url, product.category_path)} />
      <JsonLd data={productData(url, product)} />
      {/* Another product starts anew: pictures, folded details, open sheets. */}
      <ProductView key={product.id} product={product} />
    </>
  );
}
