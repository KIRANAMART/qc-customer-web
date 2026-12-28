import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INDIRANAGAR, locationState } from '@/test/location';
import { pricedShop, shopWithoutPrices } from '@/test/priced-shop';
import { renderWithQuery } from '@/test/render-with-query';
import { offerDelivery } from './offer-text';
import { ProductView } from './product-view';

vi.mock('@/features/location/components/location-provider', () => ({
  useLocation: () => locationState
}));
const refresh = vi.hoisted(() => vi.fn());
let search = '';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh }),
  useSearchParams: () => new URLSearchParams(search)
}));
beforeEach(() => {
  search = '';
  locationState.location = INDIRANAGAR;
});
afterEach(() => vi.restoreAllMocks());

const show = async (number: string, shop = pricedShop) =>
  renderWithQuery(<ProductView product={await shop.product(number, INDIRANAGAR.point)} />);
const heading = () => screen.getByRole('heading', { level: 1 });

describe('ProductView', () => {
  it('opens the size of the link and writes another one into the address', async () => {
    search = 'size=5-kg';
    const replace = vi.spyOn(window.history, 'replaceState');
    await show('PR-000001');
    expect(heading()).toHaveTextContent('Sunrise Chakki Atta, 5 kg');
    expect(screen.getByRole('radio', { name: /^5 kg/ })).toBeChecked();
    expect(screen.getByText('₹43.80 per kg, all taxes included')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /^1 kg/ }));
    expect(replace).toHaveBeenLastCalledWith(null, '', '/?size=1-kg');
  });

  it('lists the other sellers and keeps the chosen one in the address', async () => {
    const replace = vi.spyOn(window.history, 'replaceState');
    await show('PR-000001');
    fireEvent.click(screen.getByRole('button', { name: '2 more sellers from ₹64' }));
    const sheet = await screen.findByRole('dialog', { name: '3 sellers for 1 kg' });
    expect(within(sheet).getByRole('button', { name: /^Chosen/ })).toBeDisabled();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Choose Sharma Stores' }));
    expect(replace).toHaveBeenLastCalledWith(
      null,
      '',
      expect.stringMatching(/^\/\?size=1-kg&seller=01k0dem0v/)
    );
  });

  it('asks for the location, and says whose price it is, without one', async () => {
    locationState.location = null;
    await show('PR-000001');
    expect(screen.getByText(/Price for Indiranagar, Bengaluru/)).toBeInTheDocument();
    // One button in the bar of the phone, one next to the picture.
    const [button] = screen.getAllByRole('button', { name: 'Set location to add' });
    fireEvent.click(button!);
    expect(locationState.openPickerToAdd).toHaveBeenCalled();
  });

  it('promises no delivery time where nobody delivers', async () => {
    locationState.location = {
      ...INDIRANAGAR,
      delivery: { ...INDIRANAGAR.delivery, serviceable: false, reason: 'outside', store: null }
    };
    await show('PR-000001');
    expect(screen.getByText('No delivery to your address yet')).toBeInTheDocument();
    expect(screen.queryByText('Delivery in 15 minutes')).not.toBeInTheDocument();
  });

  it('sold out: no sellers, and what can be had instead', async () => {
    await show('PR-000022');
    expect(screen.getByText('Out of stock near you.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'You can get these now' })).toBeInTheDocument();
    expect(screen.queryByText(/Sold by/)).not.toBeInTheDocument();
  });

  it('not sold at the address: no price and no button to buy', async () => {
    await show('PR-000051');
    expect(heading()).toHaveTextContent(/^Red Matta Rice$/);
    expect(screen.getByRole('button', { name: 'Change location' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add to cart' })).not.toBeInTheDocument();
  });

  it('a medicine has its warning and everything open', async () => {
    await show('PR-000050');
    expect(screen.getByText(/Read the leaflet before use/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });
});

describe('price block (PRC-W4.1)', () => {
  const price = () => within(screen.getByRole('region', { name: 'Price' }));

  it('a lowered price: MRP, % off and the lowest price before, explained with its days', async () => {
    search = 'size=5-kg';
    await show('PR-000001');
    expect(price().getByText('₹219')).toBeInTheDocument();
    expect(price().getByText('10% off MRP')).toBeInTheDocument();
    expect(price().getByText(/^Lowest price in the 30 days before:/)).toHaveTextContent('₹229');
    fireEvent.click(price().getByRole('button', { name: 'About this price' }));
    const about = within(await screen.findByRole('dialog', { name: 'About this price' }));
    expect(about.getByText('₹229 lowest price')).toBeInTheDocument();
    expect(about.getByText(/today's price started, \d+ \w+ to \d+ \w+\.$/)).toBeInTheDocument();
    expect(about.getByText('₹43.80 per kg')).toBeInTheDocument();
  });

  it('a normal price, a new product and the first price each say what is compared', async () => {
    const { unmount } = await show('PR-000003');
    expect(price().getByText(/^Lowest price in the last 30 days:/)).toHaveTextContent('₹78');
    unmount();
    const eggs = await show('PR-000031');
    expect(price().getByText(/^Lowest price since it is on sale here, \d+ \w+:/)).toHaveTextContent(
      '₹70'
    );
    eggs.unmount();
    await show('PR-000042');
    expect(price().getByText('New at this store. There is no earlier price.')).toBeInTheDocument();
    expect(price().queryByText(/% off/)).not.toBeInTheDocument();
  });

  it('at MRP it names the MRP, loose goods have none', async () => {
    const { unmount } = await show('PR-000019');
    expect(price().getByText('MRP ₹25')).toBeInTheDocument();
    expect(price().queryByRole('button')).not.toBeInTheDocument();
    unmount();
    await show('PR-000009');
    expect(price().queryByText(/MRP/)).not.toBeInTheDocument();
  });

  it('without a price the page stays, but nothing can be bought', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await show('PR-000001', shopWithoutPrices);
    expect(heading()).toHaveTextContent('Sunrise Chakki Atta, 1 kg');
    expect(screen.queryByText(/₹/)).not.toBeInTheDocument();
    for (const button of screen.getAllByRole('button', { name: 'No price right now' })) {
      expect(button).toBeDisabled();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refresh).toHaveBeenCalledOnce();
  });
});

describe('offerDelivery', () => {
  it('says when a closed store opens', async () => {
    const { place, sizes } = await pricedShop.product('PR-000002', {
      latitude: 12.9352,
      longitude: 77.6245
    });
    const now = new Date('2026-12-27T20:00:00+05:30');
    const opens = { ...place, next_opening_at: '2026-12-28T06:00:00+05:30' };
    const offer = sizes[0]!.seller;
    expect(offerDelivery(offer, opens, now)).toBe('Opens tomorrow at 06:00');
    expect(offerDelivery(offer, { ...opens, next_opening_at: null }, now)).toBe('Closed right now');
    expect(offerDelivery({ ...offer, open_now: true, delivery_minutes: 15 }, opens, now)).toBe(
      'Delivery in 15 minutes'
    );
  });
});
