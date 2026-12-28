import { Toaster } from '@kiranamart/ui-web';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CartReloadProvider } from '@/features/cart/hooks/cart-reload';
import { toCouponInCart } from '@/lib/cart/coupon-in-cart';
import { mockCoupons } from '@/lib/coupons/adapters/mock';
import type { CouponContext, CouponInCart } from '@/lib/coupons/types';
import { resetAddress, useAddress } from '@/test/address';
import { stubApi } from '@/test/api-server';
import { locationState } from '@/test/location';
import { jsonResponse, renderWithQuery } from '@/test/render-with-query';
import { CartCoupon } from './cart-coupon';

const refresh = vi.fn();
vi.mock('@/features/location/components/location-provider', () => ({
  useLocation: () => locationState
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh }),
  usePathname: () => '/cart',
  useSearchParams: () => useAddress()
}));

const TOTAL = 32_700;
const context = (itemTotalPaise = TOTAL): CouponContext => ({
  itemTotalPaise,
  point: null,
  accessToken: null
});
const inCart = async (code: string, total?: number): Promise<CouponInCart> =>
  toCouponInCart(await mockCoupons.check(code, context(total)));

/** Our routes with the mock coupons behind them. */
function api(answers: Parameters<typeof stubApi>[0] = {}) {
  return stubApi({
    'GET cart/coupons': async () =>
      jsonResponse(200, { coupons: await mockCoupons.list(context()) }),
    'POST cart/coupon': async (body) => {
      const check = await mockCoupons.check((body as { code: string }).code, context());
      const { code, problem, saving_paise: savingPaise } = check;
      return jsonResponse(200, { code, savingPaise, problem });
    },
    'DELETE cart/coupon': new Response(null, { status: 204 }),
    ...answers
  });
}
const show = (coupon: CouponInCart = { kind: 'none' }, total = TOTAL) =>
  renderWithQuery(
    <>
      <CartReloadProvider>
        <CartCoupon coupon={coupon} itemTotalPaise={total} />
      </CartReloadProvider>
      <Toaster />
    </>
  );
const openSheet = async (name = /^Use a coupon/) => {
  fireEvent.click(await screen.findByRole('button', { name }));
  return within(await screen.findByRole('dialog', { name: 'Coupons' }));
};
const type = async (sheet: Awaited<ReturnType<typeof openSheet>>, code: string) => {
  fireEvent.change(sheet.getByRole('textbox', { name: 'Coupon code' }), {
    target: { value: code }
  });
  fireEvent.click(sheet.getByRole('button', { name: 'Use' }));
};

beforeEach(() => {
  refresh.mockClear();
  resetAddress('/cart');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('CartCoupon (PRC-W3.4)', () => {
  it('says how many coupons work, and shows them in their own address', async () => {
    api();
    show();
    expect(await screen.findByText('2 coupons work for this cart')).toBeInTheDocument();
    const sheet = await openSheet();
    expect(window.location.search).toBe('?coupons=1');
    const works = within(await sheet.findByRole('region', { name: 'For this cart' }));
    expect(works.getAllByRole('button', { name: /^Use / })).toHaveLength(2);
    expect(works.getByText('You save ₹65')).toBeInTheDocument();
    const later = within(sheet.getByRole('region', { name: 'Not yet' }));
    expect(later.getByText('Add ₹472 more to use it')).toBeInTheDocument();
    expect(later.queryByRole('button', { name: /^Use/ })).toBeNull();
    const more = works.getByRole('button', { name: 'Conditions of SAVE50' });
    fireEvent.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(works.getByText('3 times for each customer')).toBeVisible();
    fireEvent.click(sheet.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(window.location.search).toBe(''));
  });

  it('uses a coupon of the list, closes, and loads the bill again', async () => {
    let answer = (_: Response) => {};
    const calls = api({
      'POST cart/coupon': () => new Promise<Response>((resolve) => (answer = resolve))
    });
    show();
    const sheet = await openSheet();
    fireEvent.click(await sheet.findByRole('button', { name: 'Use FRESH20' }));
    // One at a time.
    expect(await sheet.findByText('One moment…')).toBeInTheDocument();
    expect(sheet.getByRole('button', { name: 'Use SAVE50' })).toBeDisabled();
    answer(jsonResponse(200, { code: 'FRESH20', savingPaise: 6_500, problem: null }));
    expect(await screen.findByText('FRESH20 is used. You save ₹65.')).toBeInTheDocument();
    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(window.location.search).toBe('');
    expect(calls).toContainEqual({ route: 'POST cart/coupon', body: { code: 'FRESH20' } });
  });

  it('keeps a wrong code in the field and says why; typing takes the message away', async () => {
    api();
    show();
    const sheet = await openSheet();
    await type(sheet, 'save 500');
    expect(await sheet.findByRole('alert')).toHaveTextContent("We don't know this code.");
    const field = sheet.getByRole('textbox', { name: 'Coupon code' });
    expect(field).toHaveValue('save 500');
    expect(field).toHaveAccessibleDescription(/We don't know this code/);
    expect(refresh).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: 'sorry75' } });
    expect(sheet.queryByRole('alert')).toBeNull();
    fireEvent.submit(field);
    expect(await screen.findByText('SORRY75 is used. You save ₹75.')).toBeInTheDocument();
  });

  it('stops typed codes after too many wrong ones, but not the list', async () => {
    api({
      'POST cart/coupon': jsonResponse(429, { code: 'COUPON_TOO_MANY_TRIES', retry_after: 600 })
    });
    show();
    const sheet = await openSheet();
    await type(sheet, 'SAVE99');
    expect(await sheet.findByRole('alert')).toHaveTextContent('Try again in 10 minutes.');
    expect(sheet.getByRole('textbox', { name: 'Coupon code' })).toBeDisabled();
    expect(await sheet.findByRole('button', { name: 'Use SAVE50' })).toBeEnabled();
  });

  it('says when the connection is the problem, for a code and for the list', async () => {
    let broken = true;
    api({
      'GET cart/coupons': async () =>
        broken
          ? jsonResponse(502, { code: 'SERVER_ERROR' })
          : jsonResponse(200, { coupons: await mockCoupons.list(context()) }),
      'POST cart/coupon': jsonResponse(502, { code: 'SERVER_ERROR' })
    });
    show();
    expect(await screen.findByText('Have a code? Type it here')).toBeInTheDocument();
    const sheet = await openSheet();
    expect(sheet.getByText('The coupons could not be loaded.')).toBeInTheDocument();
    await type(sheet, 'SORRY75');
    expect(await sheet.findByText(/We couldn't check the code/)).toBeInTheDocument();
    broken = false;
    fireEvent.click(sheet.getByRole('button', { name: 'Try again' }));
    expect(await sheet.findByRole('button', { name: 'Use FRESH20' })).toBeInTheDocument();
  });

  it('has only the field when there is no coupon', async () => {
    api({ 'GET cart/coupons': jsonResponse(200, { coupons: [] }) });
    show();
    const sheet = await openSheet();
    expect(sheet.getByText(/^No coupons in the list right now/)).toBeInTheDocument();
  });

  it('shows the used coupon, takes it off, and Undo uses it again', async () => {
    const calls = api();
    show(await inCart('FRESH20'));
    expect(screen.getByText('You save ₹65 with FRESH20')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove FRESH20' }));
    expect(await screen.findByText('FRESH20 is removed.')).toBeInTheDocument();
    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(2));
    expect(calls.map(({ route }) => route).filter((r) => r.endsWith('cart/coupon'))).toEqual([
      'DELETE cart/coupon',
      'POST cart/coupon'
    ]);
  });

  it('shows a coupon used by its code in the sheet too', async () => {
    api();
    show(await inCart('SORRY75'));
    const sheet = await openSheet(/^Change coupon/);
    expect(await sheet.findByText('In use, you save ₹75')).toBeInTheDocument();
    expect(sheet.getByRole('button', { name: 'Remove SORRY75' })).toBeInTheDocument();
    expect(sheet.getByRole('button', { name: 'Use FRESH20' })).toBeInTheDocument();
  });

  it('lets a coupon wait when the cart is too small', async () => {
    api();
    show(await inCart('FRESH20', 17_400), 17_400);
    expect(screen.getByText('Add ₹25 more to use FRESH20')).toBeInTheDocument();
    expect(screen.getByText(/from ₹199\. It comes back by itself\./)).toBeInTheDocument();
  });

  it('says once why a coupon is gone, and lets the cart forget it', async () => {
    const calls = api();
    show(await inCart('DIWALI25'));
    expect(await screen.findByText('DIWALI25 ended.')).toBeInTheDocument();
    expect(await screen.findByText(/2 other coupons work\./)).toBeInTheDocument();
    await waitFor(() =>
      expect(calls.filter(({ route }) => route === 'DELETE cart/coupon')).toHaveLength(1)
    );
    await openSheet(/^See coupons/);
  });

  it('keeps a coupon it could not check', async () => {
    const calls = api();
    show({ kind: 'unknown', code: 'FRESH20' });
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refresh).toHaveBeenCalledOnce();
    expect(calls.some(({ route }) => route.startsWith('DELETE'))).toBe(false);
  });
});
