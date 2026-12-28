import { toast, Toaster } from '@kiranamart/ui-web';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAddress } from '@/test/address';
import { stubApi } from '@/test/api-server';
import { INDIRANAGAR, locationState } from '@/test/location';
import { cartPage } from '@/test/quoted-cart';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';
import { CartView } from './cart-view';

const refresh = vi.fn();
vi.mock('@/features/location/components/location-provider', () => ({
  useLocation: () => locationState
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), back: vi.fn() }),
  usePathname: () => '/cart',
  useSearchParams: () => useAddress()
}));

const KEPT = { quoteId: '01kdhqvz0000000000000000aa', expiresAt: '2026-12-28T12:10:00+05:30' };
const api = (answers: Parameters<typeof stubApi>[0] = {}) =>
  stubApi({
    'GET cart/coupons': jsonResponse(200, { coupons: [] }),
    'POST cart/prices': new Response(null, { status: 204 }),
    'POST cart/checkout': jsonResponse(200, KEPT),
    'PATCH cart/lines/atta': new Response(null, { status: 204 }),
    ...answers
  });
const ui = (page = cartPage('usual')) => (
  <>
    <CartView {...page} />
    <Toaster />
  </>
);
const show = (...args: Parameters<typeof cartPage>) => renderWithQuery(ui(cartPage(...args)));
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const notice = () => within(screen.getByRole('alert', { name: 'Changed prices' }));

beforeEach(() => {
  refresh.mockClear();
  locationState.location = INDIRANAGAR;
  locationState.openPicker.mockClear();
});
afterEach(() => {
  toast.dismiss();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the way on', () => {
  it('keeps the bill of the page, and says that the checkout is not open yet', async () => {
    let answer = (_: Response) => {};
    const calls = api({
      'POST cart/checkout': () => new Promise<Response>((resolve) => (answer = resolve))
    });
    show('usual');
    fireEvent.click(button('Continue, ₹332'));
    expect(await screen.findByText('Please wait…')).toBeDisabled();
    answer(jsonResponse(200, KEPT));
    expect(await screen.findByText('The checkout is not open yet.')).toBeInTheDocument();
    expect(calls.filter(({ route }) => route.startsWith('POST'))).toEqual([
      { route: 'POST cart/checkout', body: { toPayPaise: 33_200 } }
    ]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it.each(['PRICES_CHANGED', 'CART_NOT_READY'])('shows the new cart after %s', async (code) => {
    api({ 'POST cart/checkout': jsonResponse(409, { code }) });
    show('usual');
    fireEvent.click(button('Continue, ₹332'));
    expect(await screen.findByText(/^Your cart just changed/)).toBeInTheDocument();
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.queryByText('The checkout is not open yet.')).not.toBeInTheDocument();
  });

  it('stays in the cart when the bill could not be kept', async () => {
    api({ 'POST cart/checkout': jsonResponse(502, { code: 'SERVER_ERROR' }) });
    show('usual');
    fireEvent.click(button('Continue, ₹332'));
    expect(await screen.findByText(/^We couldn't open the checkout/)).toBeInTheDocument();
    expect(button('Continue, ₹332')).toBeEnabled();
  });

  it('asks a visitor without a place for it first', () => {
    api();
    locationState.location = null;
    show('usual');
    expect(screen.getByText('Fees for Indiranagar')).toBeInTheDocument();
    fireEvent.click(button('Set location to continue'));
    expect(locationState.openPicker).toHaveBeenCalledOnce();
  });

  it('is closed without a bill; the items stay', () => {
    api();
    renderWithQuery(ui({ ...cartPage('usual'), quote: null }));
    expect(button('Continue')).toBeDisabled();
    expect(
      within(screen.getByRole('list', { name: 'Items' })).getAllByRole('listitem')
    ).toHaveLength(3);
  });

  it('is closed while an item is sold out, and that item can be removed', async () => {
    const calls = api({ 'PATCH cart/lines/bread': new Response(null, { status: 204 }) });
    show('sold-out');
    expect(button('Continue')).toBeDisabled();
    expect(button('Continue')).toHaveAccessibleDescription(/can't be ordered now/);
    fireEvent.click(button('Remove Whole Wheat Bread'));
    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(calls).toContainEqual({ route: 'PATCH cart/lines/bread', body: { quantity: 0 } });
  });
});

describe('changed prices (PRC-W4.3)', () => {
  it('takes a yes, for exactly these prices', async () => {
    let answer = (_: Response) => {};
    const calls = api({
      'POST cart/prices': () => new Promise<Response>((resolve) => (answer = resolve))
    });
    const page = cartPage('up');
    renderWithQuery(ui(page));
    expect(notice().getByRole('heading')).toHaveTextContent('1 price went up');
    expect(notice().getByText('₹10 more')).toBeInTheDocument();
    expect(screen.getByText('Now ₹229, was ₹219')).toBeInTheDocument();
    fireEvent.click(button('OK, use the new price'));
    expect(await screen.findByText('One moment…')).toBeDisabled();
    expect(button('Please wait…')).toBeDisabled();
    answer(new Response(null, { status: 204 }));
    expect(await screen.findByText('The new price is used.')).toBeInTheDocument();
    expect(refresh).toHaveBeenCalledOnce();
    expect(calls).toContainEqual({
      route: 'POST cart/prices',
      body: { stamp: page.quote!.stamp }
    });
  });

  it('accepts and goes on in one tap', async () => {
    const calls = api();
    show('up');
    fireEvent.click(button('Accept and continue, ₹342'));
    expect(await screen.findByText('The checkout is not open yet.')).toBeInTheDocument();
    expect(calls.map(({ route }) => route).filter((route) => route.startsWith('POST'))).toEqual([
      'POST cart/prices',
      'POST cart/checkout'
    ]);
  });

  it('never goes on when the answer could not be saved', async () => {
    api({ 'POST cart/prices': jsonResponse(502, { code: 'SERVER_ERROR' }) });
    show('up');
    fireEvent.click(button('Accept and continue, ₹342'));
    expect(await screen.findByText(/^We couldn't save your answer/)).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.queryByText('The checkout is not open yet.')).not.toBeInTheDocument();
  });

  it('asks again when the prices changed while the customer answered', async () => {
    api({ 'POST cart/prices': jsonResponse(409, { code: 'PRICES_CHANGED' }) });
    let next = () => {};
    function Page() {
      const [name, setName] = useState<'up' | 'up-more'>('up');
      next = () => setName('up-more');
      return ui(cartPage(name));
    }
    renderWithQuery(<Page />);
    fireEvent.click(button('OK, use the new price'));
    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    act(() => next());
    expect(await screen.findByText('The price changed again')).toBeInTheDocument();
    expect(screen.queryByText(/^We couldn't save/)).not.toBeInTheDocument();
    expect(button('Accept and continue, ₹345')).toBeEnabled();
  });

  it('takes an item out, and Undo brings it back', async () => {
    const calls = api();
    show('up');
    fireEvent.click(button('Remove Sunrise Chakki Atta, 5 kg'));
    expect(await screen.findByText('Sunrise Chakki Atta is removed.')).toBeInTheDocument();
    fireEvent.click(button('Undo'));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(2));
    expect(calls.filter(({ route }) => route.startsWith('PATCH')).map(({ body }) => body)).toEqual([
      { quantity: 0 },
      { quantity: 1 }
    ]);
  });

  it('lower prices need no answer and are remembered by themselves', async () => {
    const calls = api();
    show('down');
    const good = screen.getByRole('status', { name: 'Changed prices' });
    expect(good).toHaveTextContent('1 price went downYou pay less now.');
    expect(within(good).queryByRole('button')).not.toBeInTheDocument();
    expect(button('Continue, ₹328')).toBeEnabled();
    await waitFor(() => expect(calls.map(({ route }) => route)).toContain('POST cart/prices'));
    expect(refresh).not.toHaveBeenCalled();
  });

  it('with many changes the lower prices wait behind a button', () => {
    api();
    show('many');
    expect(notice().getAllByRole('listitem')).toHaveLength(4);
    fireEvent.click(button('Show 1 lower price'));
    expect(notice().getAllByRole('listitem')).toHaveLength(5);
  });

  it('checks again when someone comes back after a while, not at once', () => {
    api();
    vi.useFakeTimers();
    show('usual');
    const turn = (state: string) => {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state as 'visible');
      fireEvent(document, new Event('visibilitychange'));
    };
    turn('hidden');
    vi.advanceTimersByTime(5_000);
    turn('visible');
    expect(refresh).not.toHaveBeenCalled();
    turn('hidden');
    vi.advanceTimersByTime(31_000);
    turn('visible');
    expect(refresh).toHaveBeenCalledOnce();
  });
});
