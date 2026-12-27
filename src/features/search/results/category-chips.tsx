import { cn } from '@kiranamart/ui-web';
import { ShopLink } from '@/features/catalog/navigation/shop-link';
import { listUrl, toggleChoice, type ShopFilters, type ShopListQuery } from '@/lib/shop/list-query';
import type { FilterMenu } from '@/lib/shop/types';

const MAX_CHIPS = 8;

/** The categories the results come from. A chip shows only that one; the sheet takes several. */
export function CategoryChips({
  path,
  query,
  categories
}: {
  path: string;
  query: ShopListQuery;
  categories: NonNullable<FilterMenu['category']>;
}) {
  const { filters } = query;
  const chosen = filters.category;
  const show = (next: ShopFilters) => listUrl(path, { ...query, page: 1, filters: next });
  const chips = [
    { key: '', label: 'All', on: chosen.length === 0, href: show({ ...filters, category: [] }) },
    ...categories
      .filter(({ value, count }, i) => chosen.includes(value) || (i < MAX_CHIPS && count > 0))
      .map(({ value, label, count }) => {
        const on = chosen.includes(value);
        return {
          key: value,
          label: `${label} (${count})`,
          on,
          href: show(
            on ? toggleChoice(filters, 'category', value) : { ...filters, category: [value] }
          )
        };
      })
  ];
  // Only "All": filters hide everything.
  if (chips.length < 2) return null;
  return (
    <nav aria-label='Category' className='relative -mr-4 overflow-x-auto sm:mr-0'>
      <ul className='flex gap-2 p-0.5 pr-4'>
        {chips.map(({ key, label, on, href }) => (
          <li key={key} className='shrink-0'>
            <ShopLink
              href={href}
              to={{ kind: 'list' }}
              aria-current={on ? 'true' : undefined}
              className={cn(
                'focus-visible:ring-ring/50 flex h-10 items-center rounded-full border px-3 text-xs font-semibold whitespace-nowrap outline-none focus-visible:ring-3',
                on && 'bg-primary/10 border-primary'
              )}
            >
              {label}
            </ShopLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
