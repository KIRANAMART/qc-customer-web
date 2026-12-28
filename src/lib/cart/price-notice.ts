// The words of the "prices changed" notice (PRC-W4.3), made on our server from the changes of the quote.
import { deliveryStepText } from '@/lib/bill/fee-text';
import type { PriceChange, Quote } from '@/lib/bill/types';
import { rupees } from '@/lib/shop/money';
import type { Cart, PriceNotice, PriceNoticeRow } from './types';

const FEE_NAME = {
  delivery_fee: 'Delivery fee',
  small_cart_fee: 'Small cart fee',
  handling_fee: 'Handling fee'
} as const;

const higher = (change: PriceChange) => change.now_paise > change.before_paise;
const amount = (change: PriceChange, paise: number) =>
  paise === 0 && change.kind === 'delivery_fee' ? 'Free' : rupees(paise);

/** Delivery was free, and only a cheaper cart took that away. */
const lostFreeDelivery = ({ kind, before_paise: before }: PriceChange, { bill }: Quote) =>
  kind === 'delivery_fee' && before === 0 && (bill.free_delivery_missing_paise ?? 0) > 0;

function feeText(change: PriceChange, quote: Quote): string {
  const { bill, fees } = quote;
  if (change.kind === 'delivery_fee') {
    return lostFreeDelivery(change, quote)
      ? `Free from ${rupees(fees.free_from_paise ?? 0)}, you have ${rupees(bill.item_total_paise)}`
      : deliveryStepText(fees, bill.item_total_paise);
  }
  if (change.kind === 'small_cart_fee' && fees.small_cart) {
    return `For orders below ${rupees(fees.small_cart.below_paise)}`;
  }
  return 'For each order';
}

function rowOf(change: PriceChange, cart: Cart, quote: Quote): PriceNoticeRow | null {
  const amounts = {
    before: amount(change, change.before_paise),
    now: amount(change, change.now_paise),
    differencePaise: Math.abs(change.now_paise - change.before_paise),
    higher: higher(change)
  };
  if (change.kind !== 'item') {
    const title = FEE_NAME[change.kind];
    return {
      ...amounts,
      key: change.kind,
      title,
      text: feeText(change, quote),
      removeLineId: null
    };
  }
  const line = cart.lines.find(
    ({ packSizeId, listingId }) =>
      packSizeId === change.pack_size_id && listingId === change.listing_id
  );
  if (!line) return null;
  return {
    ...amounts,
    key: line.id,
    title: `${line.name}, ${line.size}`,
    text: `${line.quantity} in your cart${line.quantity > 1 ? ', price for one' : ''}`,
    removeLineId: amounts.higher ? line.id : null
  };
}

type Words = Pick<PriceNotice, 'title' | 'text' | 'yesText' | 'doneText'>;

const PRICE = { yesText: 'OK, use the new price', doneText: 'The new price is used.' };
const PRICES = { yesText: 'OK, use the new prices', doneText: 'The new prices are used.' };
const FEE = { yesText: 'OK, use the new fee', doneText: 'The new fee is used.' };
const FEES = { yesText: 'OK, use the new fees', doneText: 'The new fees are used.' };

function direction(changes: PriceChange[]): string {
  if (changes.every(higher)) return 'went up';
  return changes.some(higher) ? 'changed' : 'went down';
}

function words(changes: PriceChange[], quote: Quote): Words {
  const items = changes.filter(({ kind }) => kind === 'item');
  const fees = changes.filter(({ kind }) => kind !== 'item');
  const count = changes.length;
  if (fees.length === 0) {
    return {
      title: `${count} ${count === 1 ? 'price' : 'prices'} ${direction(changes)}`,
      text: changes.some(higher)
        ? `Since you put ${count === 1 ? 'it' : 'them'} in the cart.`
        : 'You pay less now.',
      ...(count === 1 ? PRICE : PRICES)
    };
  }
  const lastVisit = 'Since your last visit to the cart.';
  if (items.length === 0) {
    const [fee] = fees;
    return fees.length === 1 && fee && fee.kind !== 'item'
      ? {
          title: `The ${FEE_NAME[fee.kind].toLowerCase()} ${direction(fees)}`,
          text: lastVisit,
          ...FEE
        }
      : { title: `${fees.length} fees ${direction(fees)}`, text: lastVisit, ...FEES };
  }
  if (fees.some(higher) && !items.some(higher)) {
    const lost = fees.some((fee) => lostFreeDelivery(fee, quote));
    const what = items.length === 1 ? 'An item' : 'Items';
    return {
      title: 'You pay more now',
      text: lost
        ? `${what} got cheaper, so your cart is below ${rupees(quote.fees.free_from_paise ?? 0)} and delivery is not free any more.`
        : `${what} got cheaper, but the fees are higher.`,
      yesText: 'OK, continue with this',
      doneText: PRICES.doneText
    };
  }
  return { title: `${count} prices ${direction(changes)}`, text: lastVisit, ...PRICES };
}

export function priceNotice(cart: Cart, quote: Quote): PriceNotice | null {
  const { changes, bill } = quote;
  if (!changes || changes.items.length === 0) return null;
  const text = words(changes.items, quote);
  const paysMore = bill.to_pay_paise > changes.to_pay_before_paise;
  return {
    needsYes: changes.needs_yes,
    ...text,
    // A fee can go up a little while prices go down more.
    title: text.title === 'You pay more now' && !paysMore ? 'Prices and fees changed' : text.title,
    rows: changes.items.flatMap((change) => rowOf(change, cart, quote) ?? []),
    toPayBeforePaise: changes.to_pay_before_paise,
    toPayPaise: bill.to_pay_paise
  };
}
