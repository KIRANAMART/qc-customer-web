import { FormAlert } from '@/components/form-alert';
import type { HomeData } from '@/lib/shop/load';
import { CategoryGrid } from '../components/category-grid';
import { PlaceNotice } from '../components/place-notice';
import { ProductRail } from '../components/product-rail';
import { ShopMessage } from '../components/shop-message';
import { ReloadButton } from './reload-button';

/** Home page (wireframe CAT-W5.1): categories first, then rows of products. */
export function HomeView({ categories, feed }: HomeData) {
  return (
    <>
      <h1 className='sr-only'>Groceries delivered to your door</h1>
      {feed && <PlaceNotice place={feed.place} />}
      <div className='mx-auto flex max-w-6xl flex-col gap-7 px-4 py-4 sm:py-5'>
        <CategoryGrid categories={categories} />
        {!feed && (
          <div className='flex flex-col items-start gap-3'>
            <FormAlert>
              <strong>We couldn&apos;t load the products.</strong> The categories still work.
            </FormAlert>
            <ReloadButton />
          </div>
        )}
        {feed?.rows.map(({ category, products }) => (
          <ProductRail
            key={category?.id ?? 'offers'}
            title={category?.name ?? 'Best offers near you'}
            products={products}
            categorySlug={category?.slug}
          />
        ))}
        {/* A new store before its first delivery. */}
        {feed && categories.length === 0 && feed.rows.length === 0 && (
          <ShopMessage as='h2' title='We are filling the shelves'>
            There is nothing to buy here yet. Please come back soon.
          </ShopMessage>
        )}
      </div>
    </>
  );
}
