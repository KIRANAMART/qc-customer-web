import { buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import {
  countFilters,
  listQueryString,
  NO_FILTERS,
  type ShopListQuery
} from '@/lib/shop/list-query';
import { categoryPath } from '@/lib/shop/paths';
import type { LoadedCategory } from '@/lib/shop/load';
import { Breadcrumb } from '../components/breadcrumb';
import { PageBar } from '../components/page-bar';
import { PlaceNotice } from '../components/place-notice';
import { ShopMessage } from '../components/shop-message';
import { ActiveFilters } from '../list/active-filters';
import { ListArea } from '../list/list-area';
import { ListTools } from '../list/list-tools';
import { ProductFeed } from '../list/product-feed';
import { ShopLink } from '../navigation/shop-link';
import { SubCategoryNav } from './sub-category-nav';
import { ThirdLevelChips } from './third-level-chips';

/** Category page (wireframe CAT-W5.2), the same for all three levels. */
export function CategoryView({ page, query }: { page: LoadedCategory; query: ShopListQuery }) {
  const { category, place, sub_categories, third_level } = page.details;
  const [main = category, second] = category.path;
  const path = categoryPath(category.slug);
  const api = `shop/categories/${category.slug}/products`;
  const filtered = countFilters(query.filters) > 0;
  const { details: _details, loadedAt, ...first } = page;

  return (
    <>
      <PageBar title={main.name} parent={categoryParent(category.path.map((step) => step.slug))} />
      <PlaceNotice place={place} />
      <div className='mx-auto flex max-w-6xl'>
        {sub_categories.length > 0 && (
          <SubCategoryNav
            main={main}
            subCategories={sub_categories}
            openSlug={second?.slug ?? main.slug}
          />
        )}
        <div className='flex min-w-0 flex-1 flex-col gap-3 border-l px-2.5 pt-3 pb-5 sm:gap-4 sm:px-6 sm:pt-4 sm:pb-7'>
          <Breadcrumb steps={category.path.slice(0, -1)} current={category.name} />
          <div className='flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-4'>
            <div>
              <h1 className='text-lg leading-tight font-bold sm:text-2xl'>{category.name}</h1>
              <p className='text-muted-foreground text-sm'>
                {page.total} {page.total === 1 ? 'product' : 'products'}
              </p>
            </div>
            {category.products > 0 && (
              <ListTools
                path={path}
                api={api}
                query={query}
                menu={page.filters}
                total={page.total}
              />
            )}
          </div>
          {second && (
            <ThirdLevelChips parent={second} categories={third_level} openSlug={category.slug} />
          )}
          <ActiveFilters path={path} query={query} menu={page.filters} />
          <ListArea>
            {page.total > 0 ? (
              <ProductFeed
                // Another list starts with its own first page.
                key={`${path}${listQueryString(query)}`}
                path={path}
                api={api}
                query={query}
                first={first}
                loadedAt={loadedAt}
              />
            ) : filtered && category.products > 0 ? (
              <ShopMessage
                as='h2'
                title='Nothing matches these filters'
                action={
                  <ShopLink
                    href={`${path}${listQueryString({ ...query, page: 1, filters: NO_FILTERS })}`}
                    to={{ kind: 'list' }}
                    className={cn(buttonVariants({ variant: 'outline' }), 'h-11 px-4')}
                  >
                    Clear all filters
                  </ShopLink>
                }
              >
                Take one off, or clear them all to see {category.products}{' '}
                {category.products === 1 ? 'product' : 'products'}.
              </ShopMessage>
            ) : (
              <NothingHere name={category.name} main={main} isMain={!second} />
            )}
          </ListArea>
        </div>
      </div>
    </>
  );
}

/** One level up, for the back arrow. */
function categoryParent(slugs: string[]): string {
  const parent = slugs.at(-2);
  return parent ? categoryPath(parent) : '/';
}

function NothingHere({
  name,
  main,
  isMain
}: {
  name: string;
  main: { name: string; slug: string };
  isMain: boolean;
}) {
  const look = cn(buttonVariants({ variant: 'outline' }), 'h-auto min-h-11 px-4 whitespace-normal');
  return (
    <ShopMessage
      as='h2'
      title={`No ${name.toLowerCase()} near you right now`}
      action={
        isMain ? (
          <Link href='/' className={look}>
            Go to the shop
          </Link>
        ) : (
          <ShopLink
            href={categoryPath(main.slug)}
            to={{ kind: 'category', slug: main.slug }}
            className={look}
          >
            See all {main.name.toLowerCase()}
          </ShopLink>
        )
      }
    >
      They are sold out or not sold in your area yet.
      {isMain
        ? ' Have a look at the rest of the shop.'
        : ` Have a look at the rest of ${main.name}.`}
    </ShopMessage>
  );
}
