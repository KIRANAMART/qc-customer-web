import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Sheet, SheetContent } from '@kiranamart/ui-web';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockShop } from '@/lib/shop/adapters/mock';
import { NO_FILTERS } from '@/lib/shop/list-query';
import { stubApi } from '@/test/api-server';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';
import { FilterForm } from './filter-form';

afterEach(() => vi.unstubAllGlobals());

const API = 'shop/categories/dairy-bread-and-eggs/products';
const read = async (offer: boolean) => {
  const { details: _details, ...page } = await mockShop.category(
    'dairy-bread-and-eggs',
    { sort: 'recommended', page: 1, filters: { ...NO_FILTERS, offer } },
    null
  );
  return page;
};

async function show(onApply = vi.fn()) {
  const [all, offers] = [await read(false), await read(true)];
  const calls = stubApi({
    [`GET ${API}?count=1`]: jsonResponse(200, all),
    [`GET ${API}?offer=1&count=1`]: jsonResponse(200, offers)
  });
  renderWithQuery(
    <Sheet open>
      <SheetContent>
        <FilterForm
          api={API}
          applied={NO_FILTERS}
          menu={all.filters}
          total={all.total}
          onApply={onApply}
        />
      </SheetContent>
    </Sheet>
  );
  return { all, offers, calls, onApply };
}

describe('FilterForm', () => {
  it('counts after a tick and applies only with the button', async () => {
    const { all, offers, onApply } = await show();
    await screen.findByRole('button', { name: `Show ${all.total} products` });
    fireEvent.click(screen.getByRole('checkbox', { name: /On offer/ }));
    expect(screen.getByRole('button', { name: 'Show products' })).toBeInTheDocument();
    const apply = await screen.findByRole('button', { name: `Show ${offers.total} products` });
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.click(apply);
    expect(onApply).toHaveBeenCalledExactlyOnceWith({ ...NO_FILTERS, offer: true });
  });

  it('searches in all brands; a chosen one comes back to the short list', async () => {
    const { all, onApply } = await show();
    fireEvent.click(screen.getByRole('button', { name: `All ${all.filters.brand.length} brands` }));
    fireEvent.change(screen.getByLabelText('Search a brand'), { target: { value: 'nan' } });
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    fireEvent.click(screen.getByRole('checkbox', { name: /Nandi/ }));
    fireEvent.change(screen.getByLabelText('Search a brand'), { target: { value: 'zzz' } });
    expect(screen.getByText('Nothing found for "zzz".')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to filters' }));
    expect(screen.getByRole('checkbox', { name: /Nandi/ })).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    fireEvent.click(screen.getByRole('button', { name: /^Show/ }));
    expect(onApply).toHaveBeenCalledWith(NO_FILTERS);
  });

  it('still applies when counting fails', async () => {
    const { onApply } = await show();
    fireEvent.click(screen.getByRole('checkbox', { name: /Delivered from our store/ }));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole('button', { name: 'Show products' }));
    expect(onApply).toHaveBeenCalledWith({ ...NO_FILTERS, ourStore: true });
  });
});
