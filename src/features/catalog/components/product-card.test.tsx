import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockShop } from '@/lib/shop/adapters/mock';
import { parseListQuery } from '@/lib/shop/list-query';
import type { ShopProduct } from '@/lib/shop/types';
import { INDIRANAGAR, locationState } from '@/test/location';
import { renderWithQuery } from '@/test/render-with-query';
import { ProductCard } from './product-card';

const toast = vi.hoisted(() => vi.fn());
vi.mock('@kiranamart/ui-web', async (original) => ({ ...(await original<object>()), toast }));
vi.mock('@/features/location/components/location-provider', () => ({
  useLocation: () => locationState
}));

async function show(category: string, name: string) {
  const { products } = await mockShop.category(category, parseListQuery({}), null);
  const product = products.find((p) => p.name === name) as ShopProduct;
  renderWithQuery(<ProductCard product={product} sizes='120px' />);
}
beforeEach(() => {
  vi.clearAllMocks();
  locationState.location = INDIRANAGAR;
});

describe('ProductCard', () => {
  it('shows name, size, price, MRP and the discount, and leads to the product', async () => {
    await show('milk', 'Organic Toned Milk');
    expect(screen.getByRole('link', { name: 'Organic Toned Milk' })).toHaveAttribute(
      'href',
      '/product/organic-toned-milk-pr-000018'
    );
    expect(screen.getByText('₹95')).toBeInTheDocument();
    expect(screen.getByText('9% off')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Vegetarian' })).toBeInTheDocument();
  });

  it('asks for the location before anything can be added', async () => {
    locationState.location = null;
    await show('milk', 'Organic Toned Milk');
    fireEvent.click(screen.getByRole('button', { name: 'Add Organic Toned Milk, 1 l' }));
    expect(locationState.openPickerToAdd).toHaveBeenCalledOnce();
    expect(toast).not.toHaveBeenCalled();
  });

  it('with more sizes, Add opens them; a sold out one can not be added', async () => {
    await show('atta', 'Sunrise Chakki Atta');
    fireEvent.click(screen.getByRole('button', { name: /^Add, 3 sizes/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Sunrise Chakki Atta' });
    expect(within(sheet).getByRole('button', { name: /Out of stock/ })).toBeDisabled();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add Sunrise Chakki Atta, 5 kg' }));
    expect(toast).toHaveBeenCalledOnce();
  });

  it('a sold out product stays in the list without Add', async () => {
    await show('milk', 'Lactose Free Milk');
    expect(screen.getByRole('button', { name: /Out of stock/ })).toBeDisabled();
    expect(screen.queryByText('6% off')).not.toBeInTheDocument();
  });
});
