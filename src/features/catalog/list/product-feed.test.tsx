import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockShop } from '@/lib/shop/adapters/mock';
import { NO_FILTERS } from '@/lib/shop/list-query';
import { stubApi } from '@/test/api-server';
import { locationState } from '@/test/location';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';
import { ProductFeed } from './product-feed';

vi.mock('@/features/location/components/location-provider', () => ({
  useLocation: () => locationState
}));
afterEach(() => vi.unstubAllGlobals());

const query = { sort: 'recommended', page: 1, filters: NO_FILTERS } as const;
const SLUG = 'dairy-bread-and-eggs';

async function show(answers: Parameters<typeof stubApi>[0]) {
  stubApi(answers);
  const { details: _details, ...first } = await mockShop.category(SLUG, query, null);
  renderWithQuery(
    <ProductFeed
      path={`/category/${SLUG}`}
      api={`shop/categories/${SLUG}/products`}
      query={query}
      first={first}
      loadedAt={1}
    />
  );
}

describe('ProductFeed', () => {
  it('"Show more" is a link to the next page and adds its products here', async () => {
    const second = await mockShop.category(SLUG, { ...query, page: 2 }, null);
    await show({ [`GET shop/categories/${SLUG}/products?page=2`]: jsonResponse(200, second) });
    expect(screen.getByText('Showing 24 of 26')).toBeInTheDocument();
    const more = screen.getByRole('link', { name: 'Show more' });
    expect(more).toHaveAttribute('href', `/category/${SLUG}?page=2`);
    fireEvent.click(more);
    expect(await screen.findByText('Showing 26 of 26')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(26);
    expect(screen.queryByRole('link', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('keeps what is there when more can not be loaded', async () => {
    await show({});
    fireEvent.click(screen.getByRole('link', { name: 'Show more' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load more.");
    expect(screen.getAllByRole('article')).toHaveLength(24);
    expect(screen.getByRole('link', { name: 'Try again' })).toBeInTheDocument();
  });
});
