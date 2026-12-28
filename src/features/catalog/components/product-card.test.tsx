import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockPriceList } from '@/lib/prices/adapters/mock';
import { parseListQuery } from '@/lib/shop/list-query';
import type { ShopProduct } from '@/lib/shop/types';
import { INDIRANAGAR, locationState } from '@/test/location';
import { stubApi } from '@/test/api-server';
import { pricedShop, shopWithoutPrices } from '@/test/priced-shop';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';
import { ProductCard } from './product-card';

const toast = vi.hoisted(() => vi.fn());
vi.mock('@kiranamart/ui-web', async (original) => ({ ...(await original<object>()), toast }));
vi.mock('@/features/location/components/location-provider', () => ({
  useLocation: () => locationState
}));

async function show(category: string, name: string, shop = pricedShop) {
  const { products } = await shop.category(category, parseListQuery({}), null);
  const product = products.find((p) => p.name === name) as ShopProduct;
  renderWithQuery(<ProductCard product={product} sizes='120px' />);
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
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
    expect(screen.getByText('9% off MRP')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Vegetarian' })).toBeInTheDocument();
  });

  it('asks for the location before anything can be added', async () => {
    locationState.location = null;
    await show('milk', 'Organic Toned Milk');
    fireEvent.click(screen.getByRole('button', { name: 'Add Organic Toned Milk, 1 l' }));
    expect(locationState.openPickerToAdd).toHaveBeenCalledOnce();
    expect(toast).not.toHaveBeenCalled();
  });

  it('with more sizes, Add opens them with their own prices; a sold out one can not be added', async () => {
    const path = vi.fn();
    vi.stubGlobal('fetch', async (url: string) => {
      const ids = new URL(url, 'http://shop.test').searchParams.getAll('size');
      path(ids.length);
      return jsonResponse(200, { prices: mockPriceList(ids, null) });
    });
    await show('atta', 'Sunrise Chakki Atta');
    fireEvent.click(screen.getByRole('button', { name: /^Add, 3 sizes/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Sunrise Chakki Atta' });
    fireEvent.click(
      await within(sheet).findByRole('button', { name: 'Add Sunrise Chakki Atta, 5 kg' })
    );
    expect(path).toHaveBeenCalledExactlyOnceWith(3);
    expect(within(sheet).getByRole('button', { name: /Out of stock/ })).toBeDisabled();
    expect(within(sheet).getByText('10% off MRP, ₹43.80 per kg')).toBeInTheDocument();
    expect(within(sheet).getByText('30-day low: ₹229')).toBeInTheDocument();
    expect(toast).toHaveBeenCalledOnce();
  });

  it('a sold out product stays in the list without Add', async () => {
    await show('milk', 'Lactose Free Milk');
    expect(screen.getByRole('button', { name: /Out of stock/ })).toBeDisabled();
    expect(screen.queryByText(/% off/)).not.toBeInTheDocument();
  });

  it('says so when the prices of the sizes could not be loaded', async () => {
    stubApi({ 'GET shop/prices': jsonResponse(502, { code: 'SERVER_ERROR' }) });
    await show('atta', 'Sunrise Chakki Atta');
    fireEvent.click(screen.getByRole('button', { name: /^Add, 3 sizes/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Sunrise Chakki Atta' });
    expect(await within(sheet).findByText('The prices could not be loaded.')).toBeInTheDocument();
    expect(within(sheet).getAllByRole('button', { name: /^No price now/ })[0]).toBeDisabled();
  });

  it('writes the lowest price below a struck MRP, and nothing next to a price at MRP', async () => {
    await show('flavoured-milk', 'Kesar Milk');
    expect(screen.getByText('30-day low: ₹39')).toBeInTheDocument();
    expect(screen.getByText('10% off MRP')).toBeInTheDocument();
  });

  it('is silent for a price at MRP', async () => {
    await show('toned-milk', 'Double Toned Milk');
    expect(screen.getByText('₹25')).toBeInTheDocument();
    expect(screen.queryByText(/MRP|low|New here/)).not.toBeInTheDocument();
  });

  it('has no "% off" when it was cheaper before, or never had another price', async () => {
    await show('juices', 'Mango Drink');
    expect(screen.getByText('30-day low: ₹22')).toBeInTheDocument();
    await show('chips', 'Masala Chips');
    expect(screen.getByText('New here')).toBeInTheDocument();
    expect(screen.queryByText(/% off/)).not.toBeInTheDocument();
  });

  it('shows no other price when the prices could not be loaded, and can not be added', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await show('milk', 'Organic Toned Milk', shopWithoutPrices);
    expect(screen.getByText('Price could not be loaded')).toBeInTheDocument();
    expect(screen.queryByText(/₹/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^No price now/ })).toBeDisabled();
  });
});
