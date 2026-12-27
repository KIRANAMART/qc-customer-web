import { ProductRail } from '@/features/catalog/components/product-rail';
import type { MoreProducts } from '@/lib/search/types';

/** Other products under few or no results, with a heading so nobody takes them for a result. */
export function MoreRail({ more }: { more: MoreProducts }) {
  const { reason, category, products } = more;
  const title = {
    same_category: `More from ${category.name}`,
    in_stock: 'You can get these now',
    similar: 'Similar products'
  }[reason];
  return (
    <ProductRail
      title={title}
      products={products}
      categorySlug={reason === 'same_category' ? category.slug : undefined}
    />
  );
}
