import { categoryPath } from '@/lib/shop/paths';
import type { MenuCategory } from '@/lib/shop/types';
import { ShopLink } from '../navigation/shop-link';
import { ShopImage } from './shop-image';

/** "Shop by category": the main categories with something to buy, in the order staff set. */
export function CategoryGrid({ categories }: { categories: MenuCategory[] }) {
  if (categories.length === 0) return null;
  return (
    <section aria-labelledby='shop-by-category' className='flex flex-col gap-3'>
      <h2 id='shop-by-category' className='text-lg font-bold sm:text-xl'>
        Shop by category
      </h2>
      <ul className='grid grid-cols-4 gap-x-2 gap-y-3.5 sm:grid-cols-5 sm:gap-3 lg:grid-cols-7'>
        {categories.map(({ id, name, slug, image }) => (
          <li key={id} className='min-w-0'>
            <ShopLink
              href={categoryPath(slug)}
              to={{ kind: 'category', slug }}
              className='focus-visible:ring-ring/50 flex flex-col gap-1.5 rounded-xl text-center text-xs leading-tight font-medium outline-none focus-visible:ring-3 sm:text-sm'
            >
              <ShopImage
                image={image}
                sizes='(min-width: 640px) 150px, 76px'
                decorative
                small
                className='w-full rounded-xl'
              />
              <span className='wrap-break-word'>{name}</span>
            </ShopLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
