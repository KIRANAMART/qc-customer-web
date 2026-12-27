import { cn } from '@kiranamart/ui-web';
import { categoryPath } from '@/lib/shop/paths';
import type { MenuCategory } from '@/lib/shop/types';
import { ShopLink } from '../navigation/shop-link';

/** Level 3 as a row of chips above the products; the first one is the whole level 2. */
export function ThirdLevelChips({
  parent,
  categories,
  openSlug
}: {
  parent: { name: string; slug: string };
  categories: MenuCategory[];
  openSlug: string;
}) {
  if (categories.length === 0) return null;
  const chips = [{ slug: parent.slug, name: `All ${parent.name.toLowerCase()}` }, ...categories];
  return (
    <nav
      aria-label={`Kinds of ${parent.name}`}
      className='relative -mr-2.5 overflow-x-auto sm:mr-0'
    >
      <ul className='flex gap-2 p-0.5'>
        {chips.map(({ slug, name }) => (
          <li key={slug} className='shrink-0'>
            <ShopLink
              href={categoryPath(slug)}
              to={{ kind: 'category', slug }}
              aria-current={slug === openSlug ? 'page' : undefined}
              className={cn(
                'focus-visible:ring-ring/50 flex h-10 items-center rounded-full border px-3 text-xs font-semibold whitespace-nowrap outline-none focus-visible:ring-3',
                slug === openSlug && 'bg-primary/10 border-primary'
              )}
            >
              {name}
            </ShopLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
