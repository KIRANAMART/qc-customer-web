import type { ShopProduct } from '@/lib/shop/types';
import { ProductCard } from './product-card';

export const GRID = 'grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-4';

/** Cards of a category; search results (KAN-379) use the same. */
export function ProductGrid({ products }: { products: ShopProduct[] }) {
  return (
    <ul className={GRID}>
      {products.map((product) => (
        <li key={product.id} className='min-w-0'>
          <ProductCard product={product} sizes='(min-width: 1024px) 200px, 45vw' />
        </li>
      ))}
    </ul>
  );
}
