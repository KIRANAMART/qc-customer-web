import { describe, expect, it } from 'vitest';
import type { MockCart, MockCartName } from '@/lib/cart/adapters/mock-carts';
import { FEES } from '@/lib/cart/adapters/mock-carts';
import { quotedCart } from '@/test/quoted-cart';
import { quoteView } from './page-view';
import { priceNotice } from './price-notice';
import { seenPrices, stampOf } from './seen-prices';

const noticeOf = (source: MockCartName | MockCart) => {
  const { cart, quote } = quotedCart(source);
  return priceNotice(cart, quote);
};
const usual = { atta: 1, bread: 1, milk: 2 };

describe('priceNotice (PRC-W4.3)', () => {
  it('is silent when nothing changed', () => {
    expect(noticeOf('usual')).toBeNull();
  });

  it('one price up needs a yes, and the item can be taken out', () => {
    expect(noticeOf('up')).toMatchObject({
      needsYes: true,
      title: '1 price went up',
      text: 'Since you put it in the cart.',
      yesText: 'OK, use the new price',
      rows: [
        {
          title: 'Sunrise Chakki Atta, 5 kg',
          text: '1 in your cart',
          before: '₹219',
          now: '₹229',
          differencePaise: 1_000,
          higher: true,
          removeLineId: 'atta'
        }
      ],
      toPayBeforePaise: 33_200,
      toPayPaise: 34_200
    });
  });

  it('only lower prices need nothing', () => {
    expect(noticeOf('down')).toMatchObject({
      needsYes: false,
      title: '1 price went down',
      text: 'You pay less now.',
      rows: [{ text: '2 in your cart, price for one', higher: false, removeLineId: null }]
    });
  });

  it('puts up and down in one notice, higher prices first', () => {
    const notice = noticeOf('many')!;
    expect(notice.title).toBe('5 prices changed');
    expect(notice.yesText).toBe('OK, use the new prices');
    expect(notice.rows.map(({ key }) => key)).toEqual(['rice', 'atta', 'ghee', 'paneer', 'milk']);
  });

  it('a cheaper item can take free delivery away', () => {
    expect(noticeOf('fee-lost')).toMatchObject({
      needsYes: true,
      title: 'You pay more now',
      text: 'An item got cheaper, so your cart is below ₹199 and delivery is not free any more.',
      yesText: 'OK, continue with this',
      rows: [
        {
          title: 'Delivery fee',
          text: 'Free from ₹199, you have ₹197',
          before: 'Free',
          now: '₹15'
        },
        { key: 'paneer', higher: false }
      ]
    });
  });

  it('a fee of the place that changed is named', () => {
    expect(noticeOf('fee-up')).toMatchObject({
      title: 'The delivery fee went up',
      text: 'Since your last visit to the cart.',
      yesText: 'OK, use the new fee',
      rows: [{ text: 'For orders from ₹99 to ₹198.99', before: '₹15', now: '₹20' }]
    });
    expect(
      noticeOf({ items: usual, seenFees: FEES, fees: { ...FEES, handling_paise: 300 } })
    ).toMatchObject({ needsYes: false, title: 'The handling fee went down' });
    expect(
      noticeOf({
        items: { bread: 1 },
        seenFees: FEES,
        fees: {
          ...FEES,
          handling_paise: 700,
          small_cart: { below_paise: 9_900, fee_paise: 2_500 }
        }
      })
    ).toMatchObject({ title: '2 fees went up', yesText: 'OK, use the new fees' });
  });

  it('never says "you pay more" when the amount is lower', () => {
    const notice = noticeOf({
      items: usual,
      now: { atta: 200 },
      seenFees: FEES,
      fees: { ...FEES, handling_paise: 700 }
    })!;
    expect(notice.needsYes).toBe(true);
    expect(notice.title).toBe('Prices and fees changed');
  });
});

describe('what the customer has seen', () => {
  it('has the same stamp for the same prices only', () => {
    const stamp = (source: MockCartName) => {
      const { cart, quote } = quotedCart(source);
      return stampOf(seenPrices(cart, quote));
    };
    expect(stamp('up')).toBe(stamp('up'));
    expect(stamp('up')).not.toBe(stamp('up-more'));
    expect(stamp('small')).not.toBe(stamp('fee-up'));
  });

  it('keeps the last price of what nobody sells now', () => {
    const { cart, quote } = quotedCart('sold-out');
    expect(Object.keys(seenPrices(cart, quote).prices)).toEqual(['atta', 'milk']);
  });

  it('is saved without a question when nothing went up, or the item is new', () => {
    const toSave = (source: MockCartName) => {
      const { cart, quote } = quotedCart(source);
      return quoteView(cart, quote).toSave;
    };
    expect([toSave('usual'), toSave('down'), toSave('up')]).toEqual([false, true, false]);
    const { cart, quote } = quotedCart('usual');
    const lines = cart.lines.map((line) => ({ ...line, seenPricePaise: null }));
    expect(quoteView({ ...cart, lines }, quote).toSave).toBe(true);
  });
});
