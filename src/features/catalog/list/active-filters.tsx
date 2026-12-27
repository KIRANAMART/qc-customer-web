import {
  listUrl,
  NO_FILTERS,
  toggleChoice,
  type ShopFilters,
  type ShopListQuery
} from '@/lib/shop/list-query';
import { priceStepText } from '@/lib/shop/money';
import { FOOD_TYPES } from '@/lib/shop/product';
import type { FilterMenu } from '@/lib/shop/types';
import { Icons } from '@/components/icons';
import { ShopLink } from '../navigation/shop-link';

const labelIn = (choices: { value: string; label: string }[], value: string, other: string) =>
  choices.find((choice) => choice.value === value)?.label ?? other;

/** The filters that are on, each can be taken off alone. */
export function ActiveFilters({
  path,
  query,
  menu
}: {
  path: string;
  query: ShopListQuery;
  menu: FilterMenu;
}) {
  const { filters } = query;
  const chips: { key: string; label: string; without: ShopFilters }[] = [
    ...(filters.offer
      ? [{ key: 'offer', label: 'On offer', without: { ...filters, offer: false } }]
      : []),
    ...(filters.ourStore
      ? [
          {
            key: 'our-store',
            label: 'Delivered from our store',
            without: { ...filters, ourStore: false }
          }
        ]
      : []),
    // The categories of a search have chips of their own; here only one that is not among them.
    ...filters.category
      .filter((value) => !menu.category?.some((choice) => choice.value === value))
      .map((value) => ({
        key: value,
        label: 'Category',
        without: toggleChoice(filters, 'category', value)
      })),
    ...filters.foodType.map((value) => ({
      key: value,
      label: labelIn(menu.food_type, value, FOOD_TYPES[value] ?? 'Food type'),
      without: toggleChoice(filters, 'foodType', value)
    })),
    ...filters.brand.map((value) => ({
      key: value,
      label: labelIn(menu.brand, value, 'Brand'),
      without: toggleChoice(filters, 'brand', value)
    })),
    ...filters.price.map((value) => ({
      key: value,
      label: priceStepText(value),
      without: toggleChoice(filters, 'price', value)
    })),
    ...filters.country.map((value) => ({
      key: value,
      label: labelIn(menu.country, value, value.toUpperCase()),
      without: toggleChoice(filters, 'country', value)
    }))
  ];
  if (chips.length === 0) return null;
  const hrefWith = (next: ShopFilters) => listUrl(path, { ...query, page: 1, filters: next });

  return (
    <ul aria-label='Filters that are on' className='flex flex-wrap items-center gap-2'>
      {chips.map(({ key, label, without }) => (
        <li key={key}>
          <ShopLink
            href={hrefWith(without)}
            to={{ kind: 'list' }}
            className='bg-primary/10 border-primary focus-visible:ring-ring/50 flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold outline-none focus-visible:ring-3'
          >
            <span className='sr-only'>Remove filter</span> {label}
            <Icons.close className='size-3.5' />
          </ShopLink>
        </li>
      ))}
      <li>
        <ShopLink
          href={hrefWith(NO_FILTERS)}
          to={{ kind: 'list' }}
          className='text-primary flex h-10 items-center text-xs font-semibold underline underline-offset-4'
        >
          Clear all
        </ShopLink>
      </li>
    </ul>
  );
}
