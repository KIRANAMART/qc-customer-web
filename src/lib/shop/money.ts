import type { OfferPrice } from '@/lib/prices/types';
import type { Offer } from './types';

const whole = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

/** 21900 -> "₹219", 4380 -> "₹43.80". Money is whole paise everywhere. */
export function rupees(paise: number): string {
  return `₹${paise % 100 === 0 ? whole.format(paise / 100) : exact.format(paise / 100)}`;
}

/** Always with paise, for the bill: 21900 -> "₹219.00". */
export const rupeesAndPaise = (paise: number): string => `₹${exact.format(paise / 100)}`;

/**
 * "₹43.80 per kg", or null when it would only repeat the price. The catalog can be a minute older than
 * the price: then its price per kg is of the old one and is left out too.
 */
export function unitPriceText(
  { unit_price: unit }: Pick<Offer, 'unit_price'>,
  price: Pick<OfferPrice, 'price_paise'> | null
): string | null {
  if (!unit || unit.of_paise !== price?.price_paise) return null;
  return `${rupees(unit.paise)} per ${unit.per}`;
}

/** "5000-9999" -> "₹50 to ₹99", "0-4999" -> "Under ₹50", "10000-" -> "₹100 and more". */
export function priceStepText(step: string): string {
  const [from = '0', to = ''] = step.split('-');
  if (to === '') return `${rupees(Number(from))} and more`;
  // The end is included, so it is one paisa below the next step.
  if (Number(from) === 0) return `Under ${rupees(Number(to) + 1)}`;
  return `${rupees(Number(from))} to ${rupees(Math.floor(Number(to) / 100) * 100)}`;
}
