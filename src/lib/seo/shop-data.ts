import { categoryPath, productPath } from '@/lib/shop/paths';
import { sizeSlug, sizeText } from '@/lib/shop/product';
import type { ProductPage } from '@/lib/shop/types';

/** Home / Dairy / Milk */
export function breadcrumbData(siteUrl: string, path: { name: string; slug: string }[]) {
  const steps = [
    { name: 'Home', url: `${siteUrl}/` },
    ...path.map(({ name, slug }) => ({ name, url: `${siteUrl}${categoryPath(slug)}` }))
  ];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: steps.map(({ name, url }, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: url
    }))
  };
}

/**
 * One offer per pack size. Search engines send no location, so they read the prices of the main store.
 * Without a price there are no offers: a guess would be worse than nothing.
 */
export function productData(siteUrl: string, product: ProductPage) {
  const url = `${siteUrl}${productPath(product.slug)}`;
  const offers = product.sizes.flatMap(({ seller: { price }, ...size }) =>
    price ? [{ size, price }] : []
  );
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.number,
    url,
    ...(product.description ? { description: product.description } : {}),
    ...(product.images.length > 0
      ? { image: product.images.map(({ image }) => image.sizes.full) }
      : {}),
    ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand.name } } : {}),
    ...(product.category_path.length > 0
      ? { category: product.category_path.map(({ name }) => name).join(' > ') }
      : {}),
    ...(offers.length > 0
      ? {
          offers: offers.map(({ size, price }) => ({
            '@type': 'Offer',
            name: `${product.name}, ${sizeText(size)}`,
            url: `${url}?size=${sizeSlug(size)}`,
            price: (price.price_paise / 100).toFixed(2),
            priceCurrency: 'INR',
            itemCondition: 'https://schema.org/NewCondition',
            availability: `https://schema.org/${size.in_stock ? 'InStock' : 'OutOfStock'}`
          }))
        }
      : {})
  };
}
