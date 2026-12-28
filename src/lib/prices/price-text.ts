// Words around a price (KAN-448, wireframe PRC-W4.1). The numbers and dates come from the backend.
import { rupees } from '@/lib/shop/money';
import type { LowestPrice, OfferPrice } from './types';

const day = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'long'
});

/** The days that were compared. The end is the moment today's price began, so it is not one of them. */
const daysText = ({ from, until }: LowestPrice) =>
  `${day.format(new Date(from))} to ${day.format(new Date(Date.parse(until) - 1))}`;

/** Cheaper than the MRP: only then the MRP is struck and the lowest price stands next to it. */
export const isBelowMrp = ({ price_paise, mrp_paise }: OfferPrice): boolean =>
  mrp_paise !== null && mrp_paise > price_paise;

/** The line on the product page, without its amount. */
export function lowestText({ kind, from }: LowestPrice): string {
  if (kind === 'last_30_days') return 'Lowest price in the last 30 days';
  if (kind === 'before_this_price') return 'Lowest price in the 30 days before';
  return `Lowest price since it is on sale here, ${day.format(new Date(from))}`;
}

const WHY: Record<LowestPrice['kind'], string> = {
  last_30_days: 'The lowest price of this size from this seller in the last 30 days',
  before_this_price:
    "The lowest price of this size from this seller in the 30 days before today's price started",
  since_first_price:
    "The lowest price of this size from this seller since it is on sale here, until today's price started"
};

/** "About this price": what each number means. */
export function aboutPrice(price: OfferPrice, unitText: string | null): [string, string][] {
  const { price_paise: paise, mrp_paise: mrp, off_percent: off, lowest_price: lowest } = price;
  return [
    [rupees(paise), 'You pay this. All taxes are in it.'],
    ...(mrp === null
      ? []
      : [
          [`MRP ${rupees(mrp)}`, 'The highest price allowed, printed on the pack.'] as [
            string,
            string
          ]
        ]),
    ...(off === null
      ? []
      : [[`${off}% off MRP`, 'The difference to the MRP, rounded down.'] as [string, string]]),
    lowest === null
      ? ['New here', 'There is no earlier price to compare with.']
      : [`${rupees(lowest.paise)} lowest price`, `${WHY[lowest.kind]}, ${daysText(lowest)}.`],
    ...(unitText === null ? [] : [[unitText, 'To compare sizes and brands.'] as [string, string]])
  ];
}
