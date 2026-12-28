import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { billView, freeDeliveryView } from '@/lib/bill/view';
import { quotedCart } from '@/test/quoted-cart';
import { BillSection } from './bill-section';
import { FreeDeliveryBar } from './free-delivery-bar';

type Source = Parameters<typeof quotedCart>[0];
const onRetry = vi.fn();

function show(source: Source, more: Partial<Parameters<typeof BillSection>[0]> = {}, discount = 0) {
  const { quote } = quotedCart(source, { discountPaise: discount });
  render(<BillSection bill={billView(quote)} loading={false} onRetry={onRetry} {...more} />);
  return screen.getByRole('region', { name: 'Bill' });
}
/** Every line as it is read: "Item total MRP ₹356.00₹327.00". */
const linesOf = (bill: HTMLElement) =>
  within(bill)
    .getAllByRole('term')
    .map((term) => `${term.textContent}: ${term.nextElementSibling?.textContent}`);

describe('Bill (PRC-W4.2)', () => {
  it('has the lines of a normal cart, with paise and "Free" in words', () => {
    const bill = show('usual');
    expect(linesOf(bill)).toEqual([
      'Item total: MRP ₹356.00₹327.00',
      'Delivery fee: Free',
      'Handling fee: ₹5.00',
      'To payAll taxes included: ₹332.00'
    ]);
    expect(bill).toHaveTextContent('You save ₹29.00₹29.00 off MRP');
  });

  it('shows every fee of a small cart', () => {
    expect(linesOf(show('tiny'))).toEqual([
      'Item total: MRP ₹83.00₹80.00',
      'Delivery fee: ₹25.00',
      'Small cart feeFor orders below ₹99: ₹20.00',
      'Handling fee: ₹5.00',
      'To payAll taxes included: ₹130.00'
    ]);
  });

  it('puts the coupon right after the items and adds it to the saving', () => {
    const bill = show('usual', {}, 6_500);
    expect(linesOf(bill)[1]).toBe('Coupon FRESH20: - ₹65.00');
    expect(bill).toHaveTextContent('You save ₹94.00₹29.00 off MRP and ₹65.00 with FRESH20');
  });

  it('never says "You save ₹0", and strikes nothing at MRP', () => {
    const bill = show('nothing-saved');
    expect(bill).not.toHaveTextContent('You save');
    expect(bill).not.toHaveTextContent('MRP');
  });

  it('leaves out a fee that is off, but never the delivery fee', () => {
    const bill = show('no-handling');
    expect(bill).not.toHaveTextContent('Handling fee');
    expect(bill).toHaveTextContent('Delivery fee');
  });

  it('keeps paise and Indian commas', () => {
    expect(linesOf(show('large')).at(-1)).toBe('To payAll taxes included: ₹2,153.50');
  });

  it('says that two sellers cost one fee, and whose fees a guest sees', () => {
    const bill = show('two-sellers', {
      deliveryNote: 'One fee for the whole order',
      storeName: 'Indiranagar'
    });
    expect(bill).toHaveTextContent('Delivery feeOne fee for the whole order');
    expect(bill).toHaveTextContent('Fees for Indiranagar');
  });

  it('shows no old amount while a new one is on its way', () => {
    const bill = show('usual', { loading: true });
    expect(bill).toHaveAttribute('aria-busy', 'true');
    expect(bill).not.toHaveTextContent('₹');
  });

  it('says when the bill could not be worked out', () => {
    const bill = show('usual', { bill: null });
    expect(within(bill).getByRole('alert')).toHaveTextContent(
      'We could not work out the bill. Your cart is safe.'
    );
    fireEvent.click(within(bill).getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('explains the fees of this place', async () => {
    fireEvent.click(within(show('tiny')).getByRole('button', { name: 'About the fees' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'About the fees' }));
    expect(sheet.getByText('₹99 to ₹198.99').nextElementSibling).toHaveTextContent('₹15.00');
    expect(sheet.getByText('From ₹199').nextElementSibling).toHaveTextContent('Free');
    expect(sheet.getByText('₹20.00 for orders below ₹99.')).toBeInTheDocument();
    expect(sheet.getByText('₹5.00 for picking and packing your order.')).toBeInTheDocument();
  });
});

describe('FreeDeliveryBar', () => {
  const bar = (source: Source) =>
    render(<FreeDeliveryBar goal={freeDeliveryView(quotedCart(source).quote)!} />);

  it('says how much is missing', () => {
    bar('small');
    expect(screen.getByText('Add ₹25 more for free delivery')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Free delivery' })).toHaveValue(17_400);
    expect(screen.getByRole('link', { name: 'Add items' })).toHaveAttribute('href', '/');
    expect(screen.queryByText(/small cart fee/)).not.toBeInTheDocument();
  });

  it('names the closer goal of a small cart, and says when delivery is free', () => {
    bar('tiny').unmount();
    bar('tiny');
    expect(screen.getByText('With ₹19 more the small cart fee goes away.')).toBeInTheDocument();
    bar('usual');
    expect(screen.getByRole('status')).toHaveTextContent('Delivery is free for this cart');
  });
});
