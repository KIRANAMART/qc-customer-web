'use client';

import { cn } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { categoryPath } from '@/lib/shop/paths';
import type { MenuCategory } from '@/lib/shop/types';
import { ShopImage } from '../components/shop-image';
import { ShopLink } from '../navigation/shop-link';
import { useShopNavigation } from '../navigation/shop-navigation';

/** Level 2 on the left, on the phone too. It stays in place while the products scroll. */
export function SubCategoryNav({
  main,
  subCategories,
  openSlug
}: {
  main: { name: string; slug: string };
  subCategories: MenuCategory[];
  /** Level 2 that is open, or the main category for "All". */
  openSlug: string;
}) {
  const { pending } = useShopNavigation();
  // The tapped one lights up at once; a level 3 is not in this list, then nothing moves.
  const entries = [{ slug: main.slug, name: 'All', image: null }, ...subCategories];
  const tapped = pending?.kind === 'category' ? pending.slug : null;
  const current = entries.some((entry) => entry.slug === tapped) ? tapped : openSlug;

  return (
    <nav
      aria-label={`Parts of ${main.name}`}
      className='sticky top-14 flex max-h-[calc(100dvh-3.5rem)] w-21 shrink-0 flex-col gap-0.5 self-start overflow-y-auto py-1 sm:top-16 sm:max-h-[calc(100dvh-4rem)] sm:w-52 sm:gap-1 sm:px-3 sm:py-4'
    >
      {entries.map(({ slug, name, image }) => {
        const open = slug === current;
        return (
          <ShopLink
            key={slug}
            href={categoryPath(slug)}
            to={{ kind: 'category', slug }}
            aria-current={open ? 'page' : undefined}
            className={cn(
              'focus-visible:ring-ring/50 flex shrink-0 flex-col items-center gap-1 px-1 py-2.5 text-center text-xs leading-tight outline-none focus-visible:ring-3 focus-visible:ring-inset sm:flex-row sm:gap-2.5 sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-left sm:text-sm',
              open ? 'bg-primary/10 font-bold' : 'font-medium'
            )}
          >
            {image ? (
              <ShopImage
                image={image}
                sizes='48px'
                decorative
                small
                className='w-12 shrink-0 rounded-full sm:w-10'
              />
            ) : (
              <span className='bg-muted flex size-12 shrink-0 items-center justify-center rounded-full sm:size-10'>
                <Icons.grid />
              </span>
            )}
            <span className='max-w-full wrap-break-word'>{name}</span>
          </ShopLink>
        );
      })}
    </nav>
  );
}
