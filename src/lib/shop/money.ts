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

/** "₹43.80 per kg", or null when it would only repeat the price. */
export function unitPriceText({ unit_price }: Pick<Offer, 'unit_price'>): string | null {
  return unit_price && `${rupees(unit_price.paise)} per ${unit_price.per}`;
}

/** "5000-9999" -> "₹50 to ₹99", "0-4999" -> "Under ₹50", "10000-" -> "₹100 and more". */
export function priceStepText(step: string): string {
  const [from = '0', to = ''] = step.split('-');
  if (to === '') return `${rupees(Number(from))} and more`;
  // The end is included, so it is one paisa below the next step.
  if (Number(from) === 0) return `Under ${rupees(Number(to) + 1)}`;
  return `${rupees(Number(from))} to ${rupees(Math.floor(Number(to) / 100) * 100)}`;
}
