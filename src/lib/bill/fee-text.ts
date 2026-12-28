// The fee table of the place in words, made on our server.
import { rupees } from '@/lib/shop/money';
import type { FeeRow, FeeTable, FeesView } from './types';

/** "Below ₹99", "₹99 to ₹198.99", "From ₹199". The end of a step is one paisa below the next one. */
function range(from: number, next: number | undefined): string {
  if (next === undefined) return from === 0 ? 'Every order' : `From ${rupees(from)}`;
  return from === 0 ? `Below ${rupees(next)}` : `${rupees(from)} to ${rupees(next - 1)}`;
}

function deliverySteps({ delivery_steps: steps, free_from_paise: free }: FeeTable) {
  const paid = steps.filter(({ from_paise: from }) => free === null || from < free);
  return free === null ? paid : [...paid, { from_paise: free, fee_paise: 0 }];
}

export function feesView(fees: FeeTable): FeesView {
  const steps = deliverySteps(fees);
  const { small_cart: small } = fees;
  return {
    delivery: steps.map(({ from_paise: from, fee_paise: feePaise }, n): FeeRow => ({
      itemTotal: range(from, steps[n + 1]?.from_paise),
      feePaise
    })),
    smallCart: small && { belowPaise: small.below_paise, feePaise: small.fee_paise },
    handlingPaise: fees.handling_paise
  };
}

/** Which orders pay the delivery fee of this one: "For orders from ₹99 to ₹198.99". */
export function deliveryStepText(fees: FeeTable, itemTotalPaise: number): string {
  const steps = deliverySteps(fees);
  const n = steps.findLastIndex(({ from_paise: from }) => from <= itemTotalPaise);
  if (n < 0) return 'For each order';
  const text = range(steps[n]!.from_paise, steps[n + 1]?.from_paise);
  if (text === 'Every order') return 'For each order';
  return text.startsWith('₹') ? `For orders from ${text}` : `For orders ${text.toLowerCase()}`;
}
